import assert from "node:assert/strict";
import { spawn } from "node:child_process";
import { mkdir } from "node:fs/promises";
import { before, after, test } from "node:test";
import { chromium } from "playwright";

let server;
let browser;
let url;

before(async () => {
  server = spawn("python3", [
    "-u",
    "-m",
    "http.server",
    "0",
    "--bind",
    "127.0.0.1",
  ]);
  url = await new Promise((resolve, reject) => {
    server.once("error", reject);
    server.once("exit", (code) =>
      reject(new Error("Servidor encerrou: " + code)),
    );
    server.stdout.once("data", (data) => {
      const port = /port (\d+)/.exec(data.toString())?.[1];
      if (port) resolve("http://127.0.0.1:" + port);
      else reject(new Error(data.toString()));
    });
  });
  browser = await chromium.launch({
    executablePath: process.env.CHROMIUM_PATH || undefined,
  });
  await mkdir("artifacts", { recursive: true });
});

after(async () => {
  await browser?.close();
  server?.kill();
});

async function abrir(t, opcoes = {}) {
  const { save, manual, ...view } = opcoes;
  const page = await browser.newPage(view);
  const errors = [];
  page.on("pageerror", (error) => errors.push(error.message));
  page.on("response", (res) => {
    if (res.status() >= 400) errors.push(res.status() + " " + res.url());
  });
  t.after(async () => {
    await page.close();
    assert.deepEqual(errors, []);
  });
  if (save)
    await page.addInitScript((dados) => {
      if (!localStorage.getItem("orvhal-cripta"))
        localStorage.setItem("orvhal-cripta", JSON.stringify(dados));
    }, save);
  if (manual)
    await page.addInitScript(() => {
      let proximo;
      let tempo = 100;
      window.requestAnimationFrame = (cb) => {
        proximo = cb;
        return 1;
      };
      window.avancarFrames = (n) => {
        for (let i = 0; i < n; i++) proximo((tempo += 30));
      };
      let rng = 42;
      Math.random = () =>
        (rng = (Math.imul(rng, 1664525) + 1013904223) >>> 0) / 2 ** 32;
    });
  await page.goto(url);
  return page;
}

const ficha = (page) =>
  page.evaluate(() => JSON.parse(localStorage.getItem("orvhal-cripta")));
const frames = (page, n) => page.evaluate((n) => window.avancarFrames(n), n);
const botao = (page, name) => page.getByRole("button", { name, exact: true });

test("criação, Veyr, menus e persistência em desktop", async (t) => {
  const page = await abrir(t, { viewport: { width: 1440, height: 1000 } });
  await page.getByRole("textbox", { name: "Nome do caçador" }).fill("Selene");
  await botao(page, "Longo").click();
  await botao(page, "Começar aventura").click();
  await page.locator("#painel").waitFor({ state: "hidden" });
  assert.equal((await ficha(page)).criado, 1);
  await page.waitForTimeout(3100);
  await page.screenshot({ path: "artifacts/01-veyr.png" });
  await botao(page, "Status").click();
  await page.getByRole("button", { name: /^Guerreiro:/ }).click();
  assert.equal((await ficha(page)).classe, "guerreiro");
  await botao(page, "✕").click();
  await page
    .locator("#topo")
    .getByRole("button", { name: "Grupo", exact: true })
    .click();
  await botao(page, "Convidar Rovan").click();
  assert.equal(await botao(page, "Remover Rovan").count(), 1);
  await page.reload();
  await botao(page, "Status").click();
  assert.equal((await ficha(page)).nome, "Selene");
  assert.equal(
    await page.getByRole("button", { name: /^Guerreiro:/ }).isDisabled(),
    true,
  );
});

test("equipamento e forja com save legado em tela móvel", async (t) => {
  const page = await abrir(t, {
    viewport: { width: 390, height: 844 },
    isMobile: true,
    hasTouch: true,
    save: {
      nome: "Lira",
      lv: 4,
      ouro: 230,
      eq: { botas: true },
      tem: { botas: true },
    },
  });
  await botao(page, "Forja").click();
  await page.getByRole("button", { name: /Melhorar Botas de aço/ }).click();
  const estado = await ficha(page);
  assert.equal(estado.versao, 1);
  assert.equal(estado.bag[0].up, 1);
  assert.equal(estado.ouro, 170);
  await botao(page, "✕").click();
  await botao(page, "Mochila").click();
  await page.getByTitle("Botas de aço +1").click();
  await botao(page, "Tirar").click();
  assert.equal((await ficha(page)).eq.botas, undefined);
  await botao(page, "Equipar").click();
  assert.equal((await ficha(page)).eq.botas, estado.bag[0].id);
  assert.ok(
    await page.evaluate(
      () => document.documentElement.scrollWidth <= innerWidth,
    ),
  );
  await page.screenshot({
    path: "artifacts/02-mochila-mobile.png",
    fullPage: true,
  });
});

test("teclas digitadas no chat ficam fora da movimentação", async (t) => {
  const page = await abrir(t, { save: { nome: "Iara" }, manual: true });
  await botao(page, "Fendas").waitFor();
  const pos = () =>
    page.evaluate(async () => (await import("/src/runtime.js")).runtime.h.x);
  const inicial = await pos();
  await page.locator("#chat input").focus();
  await page.keyboard.down("d");
  await frames(page, 8);
  assert.equal(await pos(), inicial);
  await page.keyboard.up("d");
  await page.locator("#chat input").blur();
  await page.keyboard.down("d");
  await frames(page, 8);
  await page.keyboard.up("d");
  assert.ok((await pos()) > inicial);
});

test("Cripta E atravessa três ondas, Rei Ossário, saque e retorno a Veyr", async (t) => {
  const page = await abrir(t, {
    manual: true,
    viewport: { width: 1440, height: 1000 },
    save: {
      nome: "Selene",
      lv: 18,
      forca: 36,
      vigor: 30,
      agil: 8,
      classe: "guerreiro",
    },
  });
  await botao(page, "Fendas").click();
  await botao(page, "E · Cripta").click();
  await page.getByRole("button", { name: /Auto off/ }).click();
  let resultado;
  let chefeCapturado = false;
  const ondas = new Set();
  for (let i = 0; i < 275; i++) {
    resultado = await page.evaluate(async () => {
      const { runtime } = await import("/src/runtime.js");
      window.avancarFrames(12);
      return {
        onda: runtime.onda,
        ativa: runtime.ativo,
        chefe: runtime.ms.some((m) => m.chefe),
      };
    });
    ondas.add(resultado.onda);
    if (resultado.chefe && !chefeCapturado) {
      chefeCapturado = true;
      await page.screenshot({ path: "artifacts/03-rei-ossario.png" });
    }
    if (!resultado.ativa) break;
  }
  assert.equal(resultado.ativa, false);
  assert.deepEqual([...ondas], [1, 2, 3, 4]);
  assert.ok(chefeCapturado);
  const estado = await ficha(page);
  assert.equal(estado.tot.k, 19);
  assert.equal(estado.tot.f, 1);
  assert.equal(estado.tot.por[0], 1);
  assert.ok(estado.bag.length > 0);
  assert.ok(Object.values(estado.gemas).some((n) => n > 0));
  assert.match(await page.locator("#ficha").textContent(), /Fenda fechada/);
  await page.reload();
  await botao(page, "Fendas").waitFor();
  assert.equal((await ficha(page)).tot.f, 1);
});

test("ataque interrompe o inimigo derrotado e Segunda chance intercepta dano fatal", async (t) => {
  const page = await abrir(t, {
    manual: true,
    save: { nome: "Nara", lv: 40, forca: 30 },
  });
  await botao(page, "Fendas").click();
  await botao(page, "E · Cripta").click();
  await botao(page, "Fugir").waitFor();
  const resultado = await page.evaluate(async () => {
    const { runtime } = await import("/src/runtime.js");
    const { atacar } = await import("/src/combat.js");
    const h = runtime.h;
    h.y = 625;
    window.avancarFrames(1);
    const [inimigo, sobrevivente] = runtime.ms;
    h.ang = 0;
    const perto = { x: h.x + 16, y: h.y, nasce: 0, golpe: 0.27 };
    Object.assign(inimigo, perto, { vida: 1, dano: 1000, acertou: false });
    const antes = h.vida;
    atacar();
    // O impacto do jogador e o do inimigo estão previstos para o mesmo frame.
    h.golpe = 0.23;
    window.avancarFrames(2);
    const semRevidar = h.vida === antes && !runtime.ms.includes(inimigo);

    h.vida = 1;
    Object.assign(sobrevivente, perto, {
      vida: 100,
      dano: 100,
      acertou: false,
    });
    window.avancarFrames(1);
    return { semRevidar, reviveu: h.vida > 1 && h.usou === 1 && runtime.ativo };
  });
  assert.deepEqual(resultado, { semRevidar: true, reviveu: true });
});

test("janelas da 0.3 abrem e mantêm ações de mercado, inventário, atributos e habilidades", async (t) => {
  const page = await abrir(t, {
    viewport: { width: 1440, height: 960 },
    save: {
      nome: "Nara",
      lv: 8,
      ouro: 120,
      pts: 3,
      bag: [{ id: "teste", slot: "arma", t: 0 }],
    },
  });
  const abrirJanela = (nome) =>
    page
      .locator("#topo")
      .getByRole("button", { name: nome, exact: true })
      .click();
  const dialogo = page.getByRole("dialog");
  const telas = {
    Mochila: "Inventário",
    Status: "Status",
    Despertar: "Despertar",
    Poderes: "Habilidades",
    Joias: "Joias",
    Missões: "Missões diárias",
    Forja: "Forja",
    Guilda: "Guildas",
    Grupo: "Grupo",
    Fendas: "Fendas",
    Mercado: "Loja da Nessa",
    Expedições: "Expedições",
    Ajustes: "Configurações",
  };
  for (const [nome, titulo] of Object.entries(telas)) {
    await abrirJanela(nome);
    assert.equal(
      await dialogo
        .getByRole("heading", { name: titulo, exact: true })
        .isVisible(),
      true,
    );
    await page.keyboard.press("Escape");
    await dialogo.waitFor({ state: "hidden" });
  }
  await abrirJanela("Mochila");
  await dialogo.getByRole("searchbox").fill("sem resultado");
  assert.equal(
    await dialogo.getByText("Nenhum equipamento encontrado.").isVisible(),
    true,
  );
  await dialogo.getByRole("searchbox").fill("espada");
  await dialogo.getByTitle("Espada de ferro").click();
  await botao(page, "Vender por 15").click();
  await botao(page, "Cancelar").click();
  assert.equal(await dialogo.getByTitle("Espada de ferro").count(), 1);
  await botao(page, "Vender por 15").click();
  await botao(page, "Confirmar venda").click();
  assert.equal((await ficha(page)).ouro, 135);
  await page.keyboard.press("Escape");
  await abrirJanela("Mercado");
  await botao(page, "Poção: 20 de ouro").click();
  assert.equal((await ficha(page)).pocoes, 3);
  await page.keyboard.press("Escape");
  await abrirJanela("Status");
  await botao(page, "Força 0 +1").click();
  assert.equal((await ficha(page)).forca, 1);
  await page.keyboard.press("Escape");
  await abrirJanela("Poderes");
  await dialogo.getByRole("button", { name: /^Avanço/ }).click();
  assert.equal((await ficha(page)).hab[0], 1);
  await page.keyboard.press("Escape");
  await abrirJanela("Fendas");
  await botao(page, "E · Cripta").click();
  await page.getByText("Fenda aberta · Cripta", { exact: true }).waitFor();
});

test("Veyr conserva a fonte sólida e permite interagir com o Santuário", async (t) => {
  const page = await abrir(t, { manual: true, save: { nome: "Nara" } });
  await botao(page, "Fendas").waitFor();
  const pos = await page.evaluate(async () => {
    const { runtime } = await import("/src/runtime.js");
    const { moverNoPiso, pisoLivre } = await import("/src/ambientes.js");
    const h = runtime.h;
    h.x = 600;
    h.y = 438;
    moverNoPiso(h, 0, 150);
    const bloqueio = h.y;
    moverNoPiso(h, 95, 0);
    moverNoPiso(h, 0, 150);
    const contorno = h.y;
    h.x = 600;
    h.y = 302;
    window.avancarFrames(1);
    return { bloqueio, contorno, fonte: pisoLivre(600, 510) };
  });
  assert.ok(pos.bloqueio >= 438 && pos.bloqueio < 475);
  assert.ok(pos.contorno > 550);
  assert.equal(pos.fonte, false);
  await botao(page, "E · Santuário das Fendas").click();
  await botao(page, "E · Cripta").waitFor();
});

test("Atlas abre o Bosque com névoa, coleta persistente, elite e retorno seguro", async (t) => {
  const page = await abrir(t, {
    manual: true,
    save: { nome: "Nara", lv: 12, forca: 15, vigor: 15 },
  });
  await page
    .locator("#topo")
    .getByRole("button", { name: "Expedições", exact: true })
    .click();
  await botao(page, "Abismo Perdido").click();
  assert.equal(await botao(page, "Requer Rank A").isDisabled(), true);
  await botao(page, "Bosque Sombrio").click();
  await botao(page, "Explorar Bosque Sombrio").click();
  await botao(page, "Fugir").waitFor();
  const mover = async (x, y) =>
    page.evaluate(
      async ({ x, y }) => {
        const { runtime } = await import("/src/runtime.js");
        const { pisoLivre } = await import("/src/ambientes.js");
        if (!pisoLivre(x, y)) throw Error("Ponto de teste fora da malha");
        Object.assign(runtime.h, { x, y });
        window.avancarFrames(1);
        return runtime.exploracao.visitado.reduce((a, b) => a + b, 0);
      },
      { x, y },
    );
  const inicial = await mover(600, 712);
  assert.ok(inicial > 0 && inicial < 600);
  assert.ok((await mover(268, 335)) > inicial);
  await botao(page, "E · Investigar · Marco da Patrulha").click();
  assert.equal((await ficha(page)).exploracao.materiais.resina, 1);
  await mover(903, 403);
  await botao(page, "E · Investigar · Ervas na margem").click();
  await mover(843, 340);
  await botao(page, "E · Abrir baú escondido").click();
  assert.equal(
    (await ficha(page)).bag.some((i) => i.slot === "elmo"),
    true,
  );
  await mover(603, 203);
  await page.evaluate(async () => {
    const { runtime } = await import("/src/runtime.js");
    const { ferir } = await import("/src/combat.js");
    window.avancarFrames(32);
    const elite = runtime.ms.find((m) => m.elite);
    if (!elite) throw Error("Guardião ausente");
    ferir(elite, elite.vida);
    window.avancarFrames(1);
  });
  await mover(603, 165);
  await botao(page, "E · Atravessar a fenda oculta").waitFor();
  await mover(600, 730);
  await botao(page, "E · Retornar em segurança a Veyr").click();
  const save = await ficha(page);
  assert.equal(save.diaria.exp, 1);
  assert.equal(save.tot.f, 0);
  assert.deepEqual(save.exploracao.marcos, ["monumento", "ervas", "bau"]);
  await botao(page, "Fendas").waitFor();
});
