import assert from "node:assert/strict";
import { once } from "node:events";
import { spawn } from "node:child_process";
import { mkdtemp, readFile, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import test from "node:test";
import { chromium } from "playwright";

test("cadastro, verificação, logout, recuperação e login com a nova senha", async (t) => {
  const dir = await mkdtemp(join(tmpdir(), "orvhal-conta-"));
  const roteiro = String.raw`
import json, sys
from pathlib import Path
from server.orvhal import serve
temp = Path(sys.argv[1])
def email(to,purpose,link):
    with (temp / "mail-test.jsonl").open("a") as f:
        f.write(json.dumps([to,purpose,link])+"\n")
with serve(".",temp/"accounts.db","127.0.0.1",0,"https://orvhal.test",False,email) as app:
    app.app.origin = f"http://127.0.0.1:{app.server_port}"
    print(app.server_port,flush=True)
    app.serve_forever()
`;
  const proc = spawn("python3", ["-c", roteiro, dir], {
    stdio: ["ignore", "pipe", "inherit"],
  });
  t.after(async () => {
    if (proc.exitCode === null) {
      proc.kill();
      await once(proc, "exit");
    }
    await rm(dir, { recursive: true, force: true });
  });
  const [chunk] = await once(proc.stdout, "data");
  const url = "http://127.0.0.1:" + chunk.toString().trim();
  const browser = await chromium.launch({
    executablePath: process.env.CHROMIUM_PATH || undefined,
  });
  t.after(() => browser.close());
  const page = await browser.newPage();
  const erros = [];
  page.on("pageerror", (e) => erros.push(e.message));
  const endereco = "teste@example.test";
  const senha = "Veyr-noite-482-azul";
  const nova = "Cristal-dourado-653";
  const botao = (name) => page.getByRole("button", { name, exact: true });
  const email = () => page.getByLabel("E-mail", { exact: true });
  const assertTexto = async (texto) => {
    await page.getByText(texto, { exact: true }).waitFor();
  };
  async function link(tipo) {
    const linhas = (await readFile(join(dir, "mail-test.jsonl"), "utf8"))
      .trim()
      .split("\n")
      .map(JSON.parse);
    return linhas.find((linha) => linha[1] === tipo)[2];
  }
  await page.goto(url);
  assert.equal(await email().isVisible(), true);
  assert.equal(
    await page.getByLabel("Senha", { exact: true }).isVisible(),
    true,
  );
  await botao("Esqueci a senha").waitFor();
  await botao("Cadastre-se").click();
  await email().fill(endereco);
  await page.getByLabel("Senha", { exact: true }).fill(senha);
  await botao("Criar conta").click();
  await assertTexto(endereco);
  assert.equal(
    (await page.context().cookies()).find((c) => c.name === "orvhal_session")
      .httpOnly,
    true,
  );
  assert.equal(
    await page.evaluate(() =>
      JSON.stringify(localStorage).includes("Veyr-noite"),
    ),
    false,
  );
  assert.equal(
    (await readFile(join(dir, "accounts.db"))).includes(Buffer.from(senha)),
    false,
  );
  await page.goto(await link("verify"));
  await assertTexto("E-mail verificado.");
  await page.reload();
  await botao("Sair da conta").click();
  await assertTexto("Sessão encerrada.");
  await email().fill(endereco);
  await page.getByLabel("Senha", { exact: true }).fill("senha errada");
  await botao("Entrar na conta").click();
  await assertTexto("E-mail ou senha inválidos.");
  await botao("Esqueci a senha").click();
  await email().fill(endereco);
  await botao("Enviar link").click();
  await assertTexto("Se o endereço estiver cadastrado, você receberá um link.");
  const reset = await link("reset");
  await page.goto(reset);
  await page.getByLabel("Nova senha").fill(nova);
  await botao("Redefinir senha").click();
  await assertTexto("Senha redefinida.");
  await page.goto(reset);
  await page.getByLabel("Nova senha").fill("Outra-senha-2026");
  await botao("Redefinir senha").click();
  await assertTexto("Link inválido ou expirado.");
  await botao("Voltar ao login").click();
  await email().fill(endereco);
  await page.getByLabel("Senha", { exact: true }).fill(senha);
  await botao("Entrar na conta").click();
  await assertTexto("E-mail ou senha inválidos.");
  await email().fill(endereco);
  await page.getByLabel("Senha", { exact: true }).fill(nova);
  await botao("Entrar na conta").click();
  await assertTexto("E-mail verificado.");
  assert.deepEqual(erros, []);
});
