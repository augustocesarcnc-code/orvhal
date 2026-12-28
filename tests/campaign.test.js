import assert from "node:assert/strict";
import { spawn } from "node:child_process";
import { randomUUID } from "node:crypto";
import { mkdtemp, rm } from "node:fs/promises";
import { once } from "node:events";
import { join } from "node:path";
import { tmpdir } from "node:os";
import { test } from "node:test";

test("baú da conta move pilhas e peças +15 atomicamente e rejeita concorrência", async (t) => {
  const pasta = await mkdtemp(join(tmpdir(), "orvhal-bau-"));
  const servidor = spawn(
    "python3",
    [
      "server/orvhal.py",
      "--local-http",
      "--port",
      "0",
      "--database",
      join(pasta, "db.sqlite3"),
    ],
    {
      stdio: ["ignore", "pipe", "ignore"],
    },
  );
  t.after(async () => {
    if (servidor.exitCode === null) {
      servidor.kill();
      await once(servidor, "exit");
    }
    await rm(pasta, { recursive: true, force: true });
  });
  const porta = await new Promise((resolve, reject) => {
    servidor.once("error", reject);
    servidor.once("exit", () =>
      reject(new Error("Servidor do teste encerrou")),
    );
    servidor.stdout.once("data", (data) =>
      resolve(/port (\d+)/.exec(data.toString())[1]),
    );
  });
  const call = (path, body, cookie = "") =>
    fetch(
      `http://127.0.0.1:${porta}/api/${path}`,
      body !== undefined
        ? {
            method: "POST",
            headers: { "Content-Type": "application/json", Cookie: cookie },
            body: JSON.stringify(body),
          }
        : { headers: { Cookie: cookie } },
    );
  const criar = async (email) => {
    const resposta = await call("register", {
      email,
      password: "Limiar-eVento-0593",
    });
    assert.equal(resposta.status, 201);
    return resposta.headers.get("set-cookie").split(";")[0];
  };
  const conta = await criar("caixa@example.test");
  const outra = await criar("outra@example.test");
  assert.equal((await call("campaign")).status, 401);
  let rev = 0;
  const comando = (action, slot, dados) => ({
    action,
    slot,
    revision: rev,
    operation: randomUUID(),
    ...dados,
  });
  const aplicar = async (body, esperado = 200) => {
    const resposta = await call("campaign", body, conta);
    const dados = await resposta.json();
    assert.equal(resposta.status, esperado, JSON.stringify(dados));
    if (resposta.ok) rev = dados.revision;
    return dados;
  };
  const item = {
    id: "egide-a",
    slot: "escudo",
    t: 4,
    up: 15,
    modelo: "escudo-vortharys",
    g: ["safira"],
  };
  const base = {
    versao: 1,
    criado: 1,
    bag: [],
    eq: {},
    pocoes: 8,
    materiais: { essencia: 12 },
  };
  await aplicar(
    comando("save", 0, {
      character: { ...base, bag: [item], eq: { escudo: item.id } },
    }),
  );
  await aplicar(comando("save", 1, {
    character: { ...base, versao: 2, cristaisMana: -1 },
  }), 422);
  const novoFormato = await aplicar(comando("save", 1, {
    character: { ...base, versao: 2, cristaisMana: 280 },
  }));
  assert.equal(novoFormato.characters[1].cristaisMana, 280);
  const mover = (slot, direction, kind, key, quantity) =>
    comando("transfer", slot, { direction, kind, key, quantity });
  await aplicar(mover(0, "deposit", "item", item.id), 422);
  await aplicar(comando("save", 0, { character: { ...base, bag: [item] } }));
  const deposito = mover(0, "deposit", "item", item.id);
  assert.deepEqual((await aplicar(deposito)).vault.items, [item]);
  const copia = await aplicar(deposito);
  assert.equal(copia.vault.items.length, 1);
  assert.deepEqual(copia.characters[0].bag, []);
  await aplicar(
    comando("save", 1, { character: { ...base, bag: [item] } }),
    422,
  );
  await aplicar(mover(0, "deposit", "stack", "pocoes", 5));
  await aplicar(mover(0, "deposit", "stack", "essencia", 7));
  const a = mover(1, "withdraw", "stack", "pocoes", 4);
  const b = mover(1, "withdraw", "stack", "pocoes", 4);
  const respostas = await Promise.all([
    call("campaign", a, conta),
    call("campaign", b, conta),
  ]);
  assert.deepEqual(respostas.map((r) => r.status).sort(), [200, 409]);
  const estado = await (await call("campaign", undefined, conta)).json();
  rev = estado.revision;
  assert.equal(
    estado.characters[0].pocoes +
      estado.characters[1].pocoes +
      estado.vault.stacks.pocoes,
    16,
  );
  assert.equal(estado.characters[1].pocoes, 12);
  const retirado = await aplicar(mover(1, "withdraw", "item", item.id));
  assert.deepEqual(retirado.characters[1].bag, [item]);
  assert.deepEqual(retirado.vault.items, []);
  assert.equal(retirado.characters[0].materiais.essencia, 5);
  assert.equal(retirado.vault.stacks.essencia, 7);
  const isolado = await (await call("campaign", undefined, outra)).json();
  assert.deepEqual(isolado.vault, { items: [], stacks: {} });
  assert.deepEqual(isolado.characters, [null, null, null]);
});
