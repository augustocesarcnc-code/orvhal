"""Raid coordination over the authoritative party arena."""
import json
from uuid import uuid4

if __package__:
    from . import parties
    from .registry import require
else:
    import parties
    from registry import require

SCHEMA = """
CREATE TABLE IF NOT EXISTS raids (
  leader TEXT PRIMARY KEY REFERENCES parties(id) ON DELETE CASCADE,
  invite TEXT UNIQUE,
  invite_until INTEGER NOT NULL DEFAULT 0
);
CREATE TABLE IF NOT EXISTS raid_groups (
  party TEXT PRIMARY KEY REFERENCES parties(id) ON DELETE CASCADE,
  raid TEXT NOT NULL REFERENCES raids(leader) ON DELETE CASCADE,
  confirmed INTEGER NOT NULL DEFAULT 0
);
CREATE INDEX IF NOT EXISTS raid_groups_by_raid ON raid_groups(raid);
CREATE TABLE IF NOT EXISTS raid_messages (
  id INTEGER PRIMARY KEY,
  raid TEXT NOT NULL REFERENCES raids(leader) ON DELETE CASCADE,
  seat TEXT NOT NULL,
  name TEXT NOT NULL,
  time INTEGER NOT NULL,
  body TEXT NOT NULL
);
CREATE INDEX IF NOT EXISTS raid_messages_by_raid ON raid_messages(raid,id);
"""
ACTIONS = ("raidCreate","raidInvite","raidJoin","raidReady","raidLeave","raidStart","raidChat")
READ_ACTIONS = ("raidMessages",)
# Two full groups are the release envelope covered by the HTTP load test.
GROUPS = 2
CHAT_LIMIT = 30


def groups(conn, raid):
    return conn.execute("""SELECT g.*,p.leader FROM raid_groups g JOIN parties p ON p.id=g.party
                           WHERE g.raid=? ORDER BY CASE WHEN g.party=g.raid THEN 0 ELSE 1 END, g.party""",
                        (raid,)).fetchall()


def lookup(conn, group):
    if group:
        return conn.execute("""SELECT g.*,p.active_until FROM raid_groups g JOIN parties p ON p.id=g.raid
                               WHERE g.party=?""",(group["id"],)).fetchone()


def encounter(conn, group, action, encounter_id=None):
    link = lookup(conn,group)
    if not link:
        return group
    root = conn.execute("SELECT * FROM parties WHERE id=?",(link["raid"],)).fetchone()
    if not root["arena"]:
        return group
    arena = json.loads(root["arena"])
    if arena.get("raid")!=root["id"] or group["seat"] not in arena["players"]:
        return group
    if action=="input" and encounter_id!=arena["id"]:
        return group
    if action=="start" and not root["active_until"]:
        return group
    return {**dict(root),"seat":group["seat"]}


def members(conn, root):
    return conn.execute("""SELECT m.* FROM raid_groups g JOIN party_members m ON m.party=g.party
                           WHERE g.raid=? ORDER BY CASE WHEN m.party=g.raid THEN 0 ELSE 1 END,m.party,m.rowid""",
                        (root,)).fetchall()


def mark_changed(conn, group):
    link = lookup(conn,group)
    if link:
        conn.execute("UPDATE raid_groups SET confirmed=0 WHERE raid=?",(link["raid"],))


def view(conn, group, now):
    link = lookup(conn,group)
    if not link:
        return None
    return {"isLeader":group["id"]==link["raid"] and group["seat"]==group["leader"],
            "confirmed":bool(link["confirmed"]),"active":link["active_until"]>now,
            "groups":[{"id":g["party"],"ready":bool(g["confirmed"]),"leader":g["leader"],
                       "members":[{"id":p["seat"],"name":p["name"]} for p in parties.members(conn,g["party"])]}
                      for g in groups(conn,link["raid"])]}


def messages(conn, raid):
    return [dict(message) for message in reversed(conn.execute(
        "SELECT id,name,body FROM raid_messages WHERE raid=? ORDER BY id DESC LIMIT ?",(raid,CHAT_LIMIT)).fetchall())]


def lobby(conn, group, data, now, load_character, busy):
    require(group,"Entre em um grupo antes de organizar uma raid.")
    action = data["action"]
    link = lookup(conn,group)
    leader = group["seat"]==group["leader"]
    if action in ("raidChat","raidMessages"):
        require(link,"Entre em uma raid para acessar o canal.")
        root = link["raid"]
        if action=="raidChat":
            body = data.get("message")
            require(isinstance(body,str) and 0<len(body.strip())<=240 and body.strip().isprintable(),
                    "A mensagem precisa ter de 1 a 240 caracteres.")
            last = conn.execute("SELECT MAX(time) FROM raid_messages WHERE raid=? AND seat=?",
                                (root,group["seat"])).fetchone()[0]
            require(last is None or now-last>=1500,"Aguarde antes de enviar outra mensagem.")
            name = next(p["name"] for p in parties.members(conn,group["id"]) if p["seat"]==group["seat"])
            conn.execute("INSERT INTO raid_messages(raid,seat,name,time,body) VALUES (?,?,?,?,?)",
                         (root,group["seat"],name,now,body.strip()))
            conn.execute("""DELETE FROM raid_messages WHERE raid=? AND id NOT IN
                            (SELECT id FROM raid_messages WHERE raid=? ORDER BY id DESC LIMIT ?)""",
                         (root,root,CHAT_LIMIT))
        return {"raidMessages":messages(conn,root)}
    require(leader,"Somente o líder do grupo pode decidir pela formação.")
    if action in ("raidCreate","raidJoin"):
        require(not link and group["active_until"]<=now,"Seu grupo já está comprometido.")
        if action=="raidCreate":
            root = group["id"]
            conn.execute("INSERT INTO raids(leader) VALUES (?)",(root,))
        else:
            code = data.get("code")
            require(isinstance(code,str) and len(code)==12,"Informe o código da raid.")
            target = conn.execute("""SELECT r.leader FROM raids r JOIN parties p ON p.id=r.leader
                                     WHERE r.invite=? AND r.invite_until>? AND p.active_until<=?""",
                                  (code.casefold(),now,now)).fetchone()
            require(target,"Convite expirado ou raid em andamento.")
            root = target["leader"]
            require(len(groups(conn,root))<GROUPS,"A raid já atingiu a capacidade validada de grupos.")
        conn.execute("INSERT INTO raid_groups(party,raid) VALUES (?,?)",(group["id"],root))
        mark_changed(conn,group)
        return {}
    require(link,"Seu grupo ainda não integra uma raid.")
    root = link["raid"]
    general = group["id"]==root
    if action=="raidStart" and link["active_until"]>now and general:
        active_group = encounter(conn,group,"resume")
        arena = json.loads(active_group["arena"])
        require(arena.get("raid")==root,"O líder já está em uma incursão individual de grupo.")
        return {"world":parties.player_view(arena,group["seat"],now)}
    require(link["active_until"]<=now,"Encerre a raid antes de editar a formação.")
    if action=="raidInvite":
        require(general,"O código da raid é emitido pela liderança geral.")
        code = uuid4().hex[:12]
        conn.execute("UPDATE raids SET invite=?,invite_until=? WHERE leader=?",
                     (code,now+parties.INVITE_DURATION,root))
        return {"raidInvite":code}
    if action=="raidReady":
        require(type(data.get("ready")) is bool,"Confirmação inválida.")
        conn.execute("UPDATE raid_groups SET confirmed=? WHERE party=?",(data["ready"],group["id"]))
    if action=="raidLeave":
        if general:
            conn.execute("DELETE FROM raids WHERE leader=?",(root,))
        else:
            conn.execute("DELETE FROM raid_groups WHERE party=?",(group["id"],))
            conn.execute("UPDATE raid_groups SET confirmed=0 WHERE raid=?",(root,))
    if action=="raidStart":
        require(general,"Somente a liderança geral pode embarcar.")
        roster = groups(conn,root)
        require(len(roster)>=2 and all(row["confirmed"] for row in roster),
                "Os líderes de pelo menos dois grupos devem confirmar a formação.")
        rows = members(conn,root)
        require(not any(busy(row["account"],row["slot"]) for row in rows),"Um integrante já está em uma incursão.")
        request = {"type":"maritima","route":data.get("route"),"rank":0}
        arena = parties.launch(rows,request,now,load_character)
        arena["raid"] = root
        for row in rows:
            arena["players"][row["seat"]]["team"] = row["party"]
        parties.save_arena(conn,group,arena)
        conn.execute("UPDATE raids SET invite=NULL WHERE leader=?",(root,))
        conn.execute("UPDATE parties SET invite=NULL WHERE id IN (SELECT party FROM raid_groups WHERE raid=?)",(root,))
        conn.execute("UPDATE raid_groups SET confirmed=0 WHERE raid=?",(root,))
        return {"world":parties.player_view(arena,group["seat"],now)}
    return {}
