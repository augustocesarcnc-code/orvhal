"""HTTP entry point for the Orvhal preview and its account database."""
import argparse
import hashlib
import hmac
import json
import os
import re
import secrets
import smtplib
import sqlite3
import ssl
import time
from contextlib import contextmanager
from email.message import EmailMessage
from http.cookies import SimpleCookie
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
from urllib.parse import parse_qs, quote, urlsplit

if __package__:
    from .guilds import board as guild_board
    from .campaign import SCHEMA as CAMPAIGN_SCHEMA, mutate as mutate_campaign, snapshot as campaign_snapshot, mutate_world
else:
    from guilds import board as guild_board
    from campaign import SCHEMA as CAMPAIGN_SCHEMA, mutate as mutate_campaign, snapshot as campaign_snapshot, mutate_world

DAY = 86400
COOKIE = "orvhal_session"
SCHEMA = """
CREATE TABLE IF NOT EXISTS accounts (
  id INTEGER PRIMARY KEY, email TEXT NOT NULL UNIQUE, password TEXT NOT NULL,
  verified INTEGER NOT NULL DEFAULT 0
);
CREATE TABLE IF NOT EXISTS sessions (
  token TEXT PRIMARY KEY, account INTEGER NOT NULL REFERENCES accounts ON DELETE CASCADE,
  expires INTEGER NOT NULL
);
CREATE TABLE IF NOT EXISTS links (
  token TEXT PRIMARY KEY, account INTEGER NOT NULL REFERENCES accounts ON DELETE CASCADE,
  purpose TEXT NOT NULL, expires INTEGER NOT NULL
);
CREATE TABLE IF NOT EXISTS limits (
  action TEXT NOT NULL, subject TEXT NOT NULL, bucket INTEGER NOT NULL, count INTEGER NOT NULL,
  PRIMARY KEY(action, subject, bucket)
);
"""


def digest(token):
    return hashlib.sha256(token.encode()).hexdigest()


def password_hash(password, salt=None):
    salt = salt or secrets.token_bytes(16)
    key = hashlib.scrypt(password.encode(), salt=salt, n=32768, r=8, p=3, maxmem=64 * 1024 * 1024)
    return salt.hex() + ":" + key.hex()


def matches(password, record):
    return hmac.compare_digest(password_hash(password, bytes.fromhex(record.split(":")[0])), record)


class Application:
    def __init__(self, database, origin=None, secure=True, mail=None):
        self.database, self.origin, self.secure = Path(database), origin, secure
        self.mail = mail
        self.fake_hash = password_hash(secrets.token_urlsafe(24))
        self.database.parent.mkdir(mode=0o700, parents=True, exist_ok=True)
        self.database.touch(mode=0o600, exist_ok=True)
        with self.db() as conn:
            conn.execute("PRAGMA journal_mode=WAL")
            conn.executescript(SCHEMA + CAMPAIGN_SCHEMA)

    @contextmanager
    def db(self):
        conn = sqlite3.connect(self.database, timeout=8)
        conn.row_factory = sqlite3.Row
        conn.execute("PRAGMA foreign_keys=ON")
        try:
            with conn:
                yield conn
        finally:
            conn.close()

    def allow(self, action, subject, maximum, window=900):
        now = int(time.time())
        key = (action, digest(subject), now // window * window)
        with self.db() as conn:
            conn.execute("DELETE FROM limits WHERE bucket < ?", (now - DAY,))
            count = conn.execute(
                """INSERT INTO limits VALUES (?, ?, ?, 1)
                   ON CONFLICT DO UPDATE SET count=count+1 RETURNING count""", key
            ).fetchone()[0]
        return count <= maximum

    def identify(self, token):
        if not token:
            return None
        with self.db() as conn:
            return conn.execute(
                """SELECT a.* FROM sessions s JOIN accounts a ON s.account=a.id
                   WHERE s.token=? AND s.expires>?""", (digest(token), int(time.time()))
            ).fetchone()

    def email_link(self, account, purpose):
        raw = secrets.token_urlsafe(32)
        now = int(time.time())
        with self.db() as conn:
            conn.execute("DELETE FROM links WHERE account=? AND purpose=?", (account["id"], purpose))
            conn.execute("DELETE FROM links WHERE expires<=?", (now,))
            conn.execute("INSERT INTO links VALUES (?, ?, ?, ?)",
                         (digest(raw), account["id"], purpose, now + (1800 if purpose == "reset" else DAY)))
        try:
            self.mail(account["email"], purpose, f"{self.origin}/#orvhal-{purpose}={quote(raw)}")
        except (OSError, smtplib.SMTPException):
            with self.db() as conn:
                conn.execute("DELETE FROM links WHERE token=?", (digest(raw),))
            return False
        return True

    def consume(self, raw, purpose, password=None):
        with self.db() as conn:
            conn.execute("BEGIN IMMEDIATE")
            row = conn.execute("DELETE FROM links WHERE token=? AND purpose=? AND expires>? RETURNING account",
                               (digest(raw), purpose, int(time.time()))).fetchone()
            if row is None:
                return False
            account = row[0]
            if purpose == "reset":
                conn.execute("UPDATE accounts SET password=? WHERE id=?", (password, account))
                conn.execute("DELETE FROM sessions WHERE account=?", (account,))
            else:
                conn.execute("UPDATE accounts SET verified=1 WHERE id=?", (account,))
        return True


class Request(SimpleHTTPRequestHandler):
    def do_GET(self):
        path = urlsplit(self.path).path
        if path == "/api/guild-board":
            return self.reply(200, guild_board())
        if path == "/api/session":
            account = self.server.app.identify(self.session())
            return self.reply(200, {
                "account": {"id": account["id"], "email": account["email"], "verified": bool(account["verified"])} if account else None,
                "emailAvailable": bool(self.server.app.mail),
            })
        if path == "/api/campaign":
            account = self.server.app.identify(self.session())
            if not account:
                return self.reply(401, {"error": "Entre na sua conta."})
            with self.server.app.db() as conn:
                return self.reply(200, campaign_snapshot(conn, account["id"]))
        if path.startswith("/api/") or not self.public_path(path):
            return self.reply(404, {"error": "Rota inexistente."})
        super().do_GET()

    def do_HEAD(self):
        if not self.public_path(urlsplit(self.path).path):
            return self.reply(404, {})
        super().do_HEAD()

    def public_path(self, path):
        from urllib.parse import unquote
        clean = unquote(path)
        if any(part.startswith(".") for part in clean.split("/") if part) or "\\" in clean:
            return False
        top = clean.strip("/").split("/")[0]
        return top in {"", "index.html", "src", "assets", "legacy", "mundo", "comparativo",
                       "era-dos-cacadores", "orvhal-0.2.0.zip"} or bool(re.fullmatch(r"v0\.\d+(?:\.\d+)?", top))

    def list_directory(self, path):
        self.send_error(404)
        return None

    def session(self):
        cookie = SimpleCookie()
        try:
            cookie.load(self.headers.get("Cookie", ""))
        except ValueError:
            return ""
        return cookie[COOKIE].value if COOKIE in cookie else ""

    def reply(self, code, data, token=None):
        body = json.dumps(data, ensure_ascii=False).encode()
        self.send_response(code)
        self.send_header("Content-Type", "application/json; charset=utf-8")
        self.send_header("Content-Length", str(len(body)))
        self.send_header("Cache-Control", "no-store")
        self.send_header("X-Content-Type-Options", "nosniff")
        if token is not None:
            secure = "; Secure" if self.server.app.secure else ""
            self.send_header("Set-Cookie", f"{COOKIE}={token}; Path=/; HttpOnly; SameSite=Strict; Max-Age={7*DAY if token else 0}{secure}")
        self.end_headers()
        if self.command != "HEAD":
            self.wfile.write(body)

    def do_POST(self):
        app = self.server.app
        path = urlsplit(self.path).path
        origin = self.headers.get("Origin")
        local = f"http://{self.headers.get('Host')}"
        if self.headers.get("Sec-Fetch-Site") == "cross-site" or (origin and origin != (app.origin or local)):
            return self.reply(403, {"error": "Origem não autorizada."})
        try:
            length = int(self.headers.get("Content-Length", "0"))
            if not 0 < length <= (1_000_000 if path == "/api/campaign" else 8192) or self.headers.get_content_type() != "application/json":
                raise ValueError()
            data = json.loads(self.rfile.read(length))
            if not isinstance(data, dict):
                raise ValueError()
        except (ValueError, UnicodeError):
            return self.reply(400, {"error": "Pedido inválido."})
        if path in ("/api/campaign", "/api/world"):
            account = app.identify(self.session())
            if not account:
                return self.reply(401, {"error": "Entre na sua conta."})
            with app.db() as conn:
                apply = mutate_world if path == "/api/world" else mutate_campaign
                status, result = apply(conn, account["id"], data)
            return self.reply(status, result)
        if path == "/api/logout":
            with app.db() as conn:
                conn.execute("DELETE FROM sessions WHERE token=?", (digest(self.session()),))
            return self.reply(200, {}, token="")
        email = data.get("email", "")
        password = data.get("password", "")
        if not isinstance(email, str) or not isinstance(password, str) or len(password) > 128 or len(email) > 254:
            return self.reply(400, {"error": "Dados inválidos."})
        email = email.strip().lower()
        ip = self.client_address[0]
        actions = {"/api/login": (12, 120), "/api/register": (5, 40), "/api/forgot": (4, 40),
                   "/api/reset": (16, 55), "/api/verify": (16, 55), "/api/resend": (5, 40)}
        if path not in actions:
            return self.reply(404, {"error": "Rota inexistente."})
        per_user, per_ip = actions[path]
        subject = email if email else ip
        if not app.allow(path + ":ip", ip, per_ip) or not app.allow(path, subject, per_user):
            return self.reply(429, {"error": "Muitas tentativas. Aguarde 15 minutos."})

        if path in {"/api/reset", "/api/verify"}:
            token = data.get("token")
            if not isinstance(token, str) or not re.fullmatch(r"[A-Za-z0-9_-]{43}", token):
                return self.reply(400, {"error": "Link inválido ou expirado."})
            kind = "reset" if path.endswith("reset") else "verify"
            if kind == "reset" and len(password) < 12:
                return self.reply(400, {"error": "Use pelo menos 12 caracteres na nova senha."})
            if not app.consume(token, kind, password_hash(password) if kind == "reset" else None):
                return self.reply(400, {"error": "Link inválido ou expirado."})
            return self.reply(200, {"message": "Senha redefinida." if kind == "reset" else "E-mail verificado."})

        if path == "/api/resend":
            account = app.identify(self.session())
            if not account:
                return self.reply(401, {"error": "Entre na sua conta."})
            if account["verified"]:
                return self.reply(200, {"message": "Seu e-mail já está verificado."})
            if not app.mail or not app.email_link(account, "verify"):
                return self.reply(503, {"error": "Envio de e-mail indisponível."})
            return self.reply(200, {"message": "Link de verificação enviado."})

        if not re.fullmatch(r"[^@\s]+@[^@\s.]+(?:\.[^@\s.]+)+", email):
            return self.reply(400, {"error": "Informe um e-mail válido."})
        if path == "/api/register":
            if len(password) < 12:
                return self.reply(400, {"error": "Use pelo menos 12 caracteres."})
            hashed = password_hash(password)
            try:
                with app.db() as conn:
                    conn.execute("INSERT INTO accounts(email,password) VALUES (?,?)", (email, hashed))
            except sqlite3.IntegrityError:
                return self.reply(409, {"error": "Não foi possível cadastrar esse e-mail. Tente entrar ou recuperar a senha."})
        with app.db() as conn:
            account = conn.execute("SELECT * FROM accounts WHERE email=?", (email,)).fetchone()
        if path == "/api/forgot":
            if not app.mail:
                return self.reply(503, {"error": "Recuperação indisponível. O servidor ainda não tem envio de e-mail configurado."})
            if account:
                app.email_link(account, "reset")
            return self.reply(200, {"message": "Se o endereço estiver cadastrado, você receberá um link."})
        if not matches(password, account["password"] if account else app.fake_hash) or not account:
            return self.reply(401, {"error": "E-mail ou senha inválidos."})
        token = secrets.token_urlsafe(32)
        now = int(time.time())
        with app.db() as conn:
            conn.execute("DELETE FROM sessions WHERE expires<=? OR token=?", (now, digest(self.session())))
            # Protect against a password reset racing with hash verification.
            current = conn.execute("SELECT password FROM accounts WHERE id=?", (account["id"],)).fetchone()
            if current is None or current["password"] != account["password"]:
                return self.reply(401, {"error": "Entre novamente."})
            conn.execute("INSERT INTO sessions VALUES (?, ?, ?)", (digest(token), account["id"], now + 7 * DAY))
        sent = path == "/api/register" and app.mail and app.email_link(account, "verify")
        return self.reply(201 if path == "/api/register" else 200,
                          {"account": {"id": account["id"], "email": email, "verified": bool(account["verified"])},
                           "emailAvailable": bool(app.mail), "verificationSent": bool(sent)}, token)


def smtp_sender():
    host, sender = os.getenv("ORVHAL_SMTP_HOST"), os.getenv("ORVHAL_SMTP_FROM")
    if not host or not sender:
        return None
    port = int(os.getenv("ORVHAL_SMTP_PORT", "587"))
    user, password = os.getenv("ORVHAL_SMTP_USER"), os.getenv("ORVHAL_SMTP_PASSWORD")

    def send(recipient, purpose, link):
        title = "Verifique seu e-mail" if purpose == "verify" else "Redefina sua senha"
        msg = EmailMessage()
        msg["From"], msg["To"], msg["Subject"] = sender, recipient, f"Orvhal · {title}"
        msg.set_content(f"{title} pelo link de uso único:\n{link}\n\nIgnore se não o solicitou.")
        with smtplib.SMTP(host, port, timeout=8) as smtp:
            smtp.starttls(context=ssl.create_default_context())
            if user:
                smtp.login(user, password or "")
            smtp.send_message(msg)
    return send


def serve(directory, database, bind, port, origin=None, secure=True, mail=None):
    from functools import partial
    static = Path(directory).resolve()
    if Path(database).resolve().is_relative_to(static):
        raise ValueError("O banco deve ficar fora da raiz estática.")
    server = ThreadingHTTPServer((bind, port), partial(Request, directory=str(static)))
    server.app = Application(database, origin, secure, mail)
    return server


if __name__ == "__main__":
    p = argparse.ArgumentParser()
    p.add_argument("--directory", default=".")
    p.add_argument("--database", required=True)
    p.add_argument("--bind", default="127.0.0.1")
    p.add_argument("--port", type=int, default=3000)
    p.add_argument("--origin", default=os.getenv("ORVHAL_PUBLIC_ORIGIN"))
    p.add_argument("--local-http", action="store_true")
    a = p.parse_args()
    mail = smtp_sender()
    if mail and not (a.origin or "").startswith("https://"):
        p.error("ORVHAL_PUBLIC_ORIGIN deve ser HTTPS para habilitar e-mail.")
    if a.local_http and a.bind not in ("127.0.0.1", "::1"):
        p.error("--local-http só permite endereço de loopback.")
    with serve(a.directory, a.database, a.bind, a.port, a.origin, not a.local_http, mail) as server:
        print(f"Orvhal listening on port {server.server_port}", flush=True)
        server.serve_forever()
