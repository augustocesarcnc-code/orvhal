import assert from "node:assert/strict";
import { spawn } from "node:child_process";
import { mkdir, mkdtemp, rm } from "node:fs/promises";
import { once } from "node:events";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { before, after, test } from "node:test";
import { chromium } from "playwright";

let server;
let browser;
let url;
let dadosTemporarios;

before(async () => {
  dadosTemporarios = await mkdtemp(join(tmpdir(), "orvhal-jogo-"));
  server = spawn(
    "python3",
    [
      "server/orvhal.py",
      "--port",
      "0",
      "--local-http",
      "--database",
      join(dadosTemporarios, "contas.sqlite3"),
    ],
    { stdio: ["ignore", "pipe", "ignore"] },
  );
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
  if (server && server.exitCode === null) {
    server.kill();
    await once(server, "exit");
  }
  if (dadosTemporarios)
    await rm(dadosTemporarios, { recursive: true, force: true });
});

async function entrar(page) {
  await page.click("#abertura [data-entrar]");
  await page.click(".personagens button");
  await page.waitForSelector("#abertura", { state: "detached" });
}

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
  await entrar(page);
  return page;
}

const ficha = (page) =>
  page.evaluate(() => JSON.parse(localStorage.getItem("orvhal-cripta")));
const frames = (page, n) => page.evaluate((n) => window.avancarFrames(n), n);
const botao = (page, name) => page.getByRole("button", { name, exact: true });

test("criação, Veyr, menus e persistência em desktop", async (t) => {
  const page = await abrir(t, { viewport: { width: 1440, height: 1000 } });
  await page.getByRole("textbox", { name: "Nome do caçador" }).fill("Selene");
  assert.equal(await botao(page, "Começar aventura").isDisabled(), true);
  await page.getByLabel("Classe inicial").selectOption("guerreiro");
  await botao(page, "Longo").click();
  assert.equal(
    await page.getByLabel("Classe inicial").inputValue(),
    "guerreiro",
  );
  await botao(page, "Começar aventura").click();
  await page.locator("#painel").waitFor({ state: "hidden" });
  assert.equal((await ficha(page)).criado, 1);
  await page.waitForTimeout(3100);
  await page.screenshot({ path: "artifacts/01-veyr.png" });
  await botao(page, "Status").click();
  assert.equal((await ficha(page)).classe, "guerreiro");
  await botao(page, "✕").click();
  await page
    .locator("#topo")
    .getByRole("button", { name: "Grupo", exact: true })
    .click();
  await botao(page, "Convidar Rovan").click();
  assert.equal(await botao(page, "Remover Rovan").count(), 1);
  await page.reload();
  await entrar(page);
  await botao(page, "Status").click();
  assert.equal((await ficha(page)).nome, "Selene");
  assert.equal(await page.getByLabel("Classe inicial").count(), 0);
  assert.deepEqual(await page.locator(".atributos button").allTextContents(), [
    "Força 0 +1",
    "Agilidade 0 +1",
    "Vitalidade 0 +1",
    "Energia 0 +1",
  ]);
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
  await botao(page, "Mais operações").click();
  await botao(page, "Forja").click();
  await page.getByRole("button", { name: /Melhorar Botas de aço/ }).click();
  const estado = await ficha(page);
  assert.equal(estado.versao, 2);
  assert.equal(estado.bag[0].up, 1);
  assert.equal(estado.cristaisMana, 170);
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
  assert.match(await page.evaluate(async () => (await import("/src/runtime.js")).runtime.aviso), /Fenda fechada/);
  await page.reload();
  await entrar(page);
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
  assert.equal((await ficha(page)).cristaisMana, 135);
  await page.keyboard.press("Escape");
  await abrirJanela("Mercado");
  await botao(page, "Alquimista").click();
  await dialogo.getByRole("button", { name: /Poção de cura.*20 Cristais de Mana/ }).click();
  await botao(page, "Comprar por 20").click();
  await botao(page, "Confirmar compra").click();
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

test("Ascensão migra ouro uma vez e preserva a mineração após reabrir o Bosque", async (t) => {
  const page = await abrir(t, {
    manual: true,
    save: { versao: 1, nome: "Nara", criado: 1, classe: "mago", lv: 12, ouro: 280 },
  });
  const abrirBosque = async () => {
    await botao(page, "Expedições").click();
    await botao(page, "Bosque Sombrio").click();
    await botao(page, "Explorar Bosque Sombrio").click();
    await botao(page, "Fugir").waitFor();
    await page.evaluate(async () => {
      const { runtime } = await import("/src/runtime.js");
      Object.assign(runtime.h, { x: 518, y: 468 });
      window.avancarFrames(1);
    });
  };
  await abrirBosque();
  await botao(page, "E · Minerar · Veio de mana").click();
  let save = await ficha(page);
  assert.equal(save.cristaisMana, 289);
  assert.equal(save.materiais.mana, 2);
  assert.equal("ouro" in save, false);
  assert.equal(save.versao, 2);
  await page.reload();
  await entrar(page);
  await abrirBosque();
  assert.equal(await botao(page, "E · Minerar · Veio de mana").count(), 0);
  save = await ficha(page);
  assert.equal(save.cristaisMana, 289);
  assert.equal(save.materiais.mana, 2);
});

test("forja preserva a peça após falhas, garante proteção e persiste +15", async (t) => {
  const page = await abrir(t, {
    manual: true,
    save: {
      nome: "Nara",
      lv: 20,
      ouro: 90000,
      materiais: { fragmento: 100, mana: 100, essencia: 100 },
      gemas: { rubi: 50 },
      bag: [{ id: "ferro", slot: "arma", t: 0, up: 14 }],
      eq: { arma: "ferro" },
    },
  });
  await botao(page, "Forja").waitFor();
  const r = await page.evaluate(async () => {
    const { s, salvar } = await import("/src/save.js");
    const { aprimorar, planoDeForja } = await import("/src/forja.js");
    const item = s.bag[0];
    const chances = [planoDeForja(item).chance];
    const resultados = [];
    for (let i = 0; i < 5 && item.up < 15; i++) {
      resultados.push(aprimorar(item, () => 0.999));
      chances.push(planoDeForja(item).chance);
    }
    salvar();
    return {
      chances,
      resultados,
      up: item.up,
      existe: s.eq.arma === item.id,
      gemas: s.gemas.rubi,
    };
  });
  assert.equal(r.resultados[0], false);
  assert.equal(r.resultados.at(-1), true);
  assert.ok(r.chances[1] > r.chances[0]);
  assert.equal(r.up, 15);
  assert.equal(r.existe, true);
  assert.ok(r.gemas < 50);
  await page.reload();
  await entrar(page);
  await botao(page, "Forja").click();
  await page.getByText("Aprimoramento máximo.").waitFor();
  await botao(page, "Reciclar").click();
  assert.equal(await botao(page, "Reciclar equipamento").isDisabled(), true);
  await page.keyboard.press("Escape");
  await botao(page, "Mochila").click();
  await botao(page, "Materiais").click();
  await page.getByText("Rubi", { exact: true }).waitFor();
});

test("Associação detecta, recruta, convoca NPCs e paga a conclusão da incursão", async (t) => {
  const page = await abrir(t, {
    manual: true,
    save: {
      nome: "Nara",
      lv: 22,
      forca: 48,
      vigor: 35,
      agil: 12,
      classe: "guerreiro",
    },
  });
  await botao(page, "Fendas").click();
  const avancar = (dt) =>
    page.evaluate(
      async (dt) => (await import("/src/incursoes.js")).atualizarIncursao(dt),
      dt,
    );
  await avancar(3.1);
  await avancar(5.1);
  await botao(page, "Solicitar participação").click();
  await avancar(5.1);
  await page.getByText("Kael · Tanque · NPC", { exact: true }).waitFor();
  await page.getByText("Élia · Curandeiro · NPC", { exact: true }).waitFor();
  await botao(page, "Aceitar convocação").click();
  await botao(page, "Fugir").waitFor();
  await page.getByRole("button", { name: /Auto off/ }).click();
  let terminou;
  for (let i = 0; i < 300; i++) {
    terminou = await page.evaluate(async () => {
      const { runtime } = await import("/src/runtime.js");
      window.avancarFrames(12);
      return !runtime.ativo;
    });
    if (terminou) break;
  }
  assert.equal(terminou, true);
  const x = await ficha(page);
  assert.equal(x.incursao.fase, "concluida");
  assert.equal(x.incursaoVitorias, 1);
  assert.equal(x.tot.f, 1);
  assert.equal(x.materiais.essencia, 1);
  assert.equal(x.treinamento.proficiencia.guerreiro, 1);
});

test("ruptura abre uma defesa real em Veyr e paga contenção uma vez", async (t) => {
  const page = await abrir(t, {
    manual: true,
    save: { nome: "Nara", lv: 22, forca: 60, vigor: 30 },
  });
  await botao(page, "Fendas").click();
  await page.evaluate(async () => {
    const { atualizarIncursao } = await import("/src/incursoes.js");
    for (const dt of [4, 6, 151, 23]) atualizarIncursao(dt);
  });
  await botao(page, "Responder à ruptura em Veyr").click();
  await botao(page, "Fugir").waitFor();
  await page.evaluate(async () => {
    const { runtime } = await import("/src/runtime.js");
    const { ferir } = await import("/src/combat.js");
    window.avancarFrames(28);
    if (runtime.ms.length !== 4) throw Error("Invasores não apareceram");
    for (const o of runtime.ms) ferir(o, o.vida);
    window.avancarFrames(1);
  });
  await botao(page, "Fendas").waitFor();
  const x = await ficha(page);
  assert.equal(x.rupturasContidas, 1);
  assert.equal(x.cristaisMana, 90);
  assert.equal(x.materiais.essencia, 2);
});

test("Salão de Treinamento mede DPS e não gera XP de combate", async (t) => {
  const page = await abrir(t, {
    manual: true,
    save: { nome: "Nara", lv: 8, xp: 75, classe: "arqueiro" },
  });
  await botao(page, "Fendas").waitFor();
  await page.evaluate(async () => {
    const { runtime } = await import("/src/runtime.js");
    Object.assign(runtime.h, { x: 845, y: 730 });
    window.avancarFrames(1);
  });
  await botao(page, "E · Salão de Treinamento").click();
  await botao(page, "Entrar no Salão de Treinamento").click();
  await botao(page, "Fugir").waitFor();
  await page.evaluate(async () => {
    const { runtime } = await import("/src/runtime.js");
    const { ferir } = await import("/src/combat.js");
    for (let i = 0; i < 8; i++) ferir(runtime.ms[0], 30);
    runtime.treino.restante = 0.04;
    window.avancarFrames(2);
  });
  const x = await ficha(page);
  assert.equal(x.xp, 75);
  assert.equal(x.treinamento.historico.at(-1).dps, 8);
  assert.equal(x.treinamento.historico.at(-1).golpes, 8);
});

test("as dez Fendas carregam arte e piso navegável no ponto inicial", async (t) => {
  const page = await abrir(t, { manual: true, save: { nome: "Nara", lv: 30 } });
  await botao(page, "Fendas").waitFor();
  const mapas = await page.evaluate(async () => {
    const { runtime } = await import("/src/runtime.js");
    const { entrar, fim } = await import("/src/dungeons.js");
    const { pisoLivre } = await import("/src/ambientes.js");
    const mapas = [];
    for (let i = 0; i < 10; i++) {
      await entrar(i);
      if (!runtime.ativo || !pisoLivre(runtime.h.x, runtime.h.y))
        throw Error("Entrada inválida " + i);
      mapas.push(runtime.arteCampo);
      window.avancarFrames(1);
      fim("Fim da inspeção");
    }
    return mapas;
  });
  assert.equal(new Set(mapas).size, 10);
});

test("o atlas abre as seis regiões de campo quando o rank permite", async (t) => {
  const page = await abrir(t, {
    manual: true,
    save: {
      nome: "Nara",
      lv: 70,
      forca: 18,
      vigor: 14,
      bag: [{ id: "prova", slot: "arma", t: 4, up: 10 }],
      tot: {
        k: 9200,
        f: 245,
        por: { 0: 25, 1: 25, 2: 25, 3: 25, 4: 25, 5: 25 },
      },
    },
  });
  const nav = page.locator("#topo");
  const mapas = [];
  for (const nome of [
    "Bosque Sombrio",
    "Ruínas de Nhal",
    "Vale dos Ecos",
    "Montanhas de Vhar",
    "Terras Corrompidas",
    "Abismo Perdido",
  ]) {
    await nav.getByRole("button", { name: "Expedições", exact: true }).click();
    await botao(page, nome).click();
    await botao(page, "Explorar " + nome).click();
    await botao(page, "Fugir").waitFor();
    mapas.push(
      await page.evaluate(async () => {
        const { runtime } = await import("/src/runtime.js");
        const { pisoLivre } = await import("/src/ambientes.js");
        if (!pisoLivre(runtime.h.x, runtime.h.y))
          throw Error("Região sem ponto inicial navegável");
        return runtime.arteCampo;
      }),
    );
    await botao(page, "Fugir").click();
  }
  assert.equal(new Set(mapas).size, 6);
});

test("três personagens têm progresso separado e a exclusão pede confirmação", async (t) => {
  const page = await abrir(t, {
    save: { versao: 1, criado: 1, nome: "Augusto", lv: 9 },
  });
  await page.reload();
  await page.click("#abertura [data-entrar]");
  assert.match(await page.textContent(".personagens"), /Augusto · Nv 9/);
  await page.click(".personagens div:nth-of-type(2) button");
  await page.waitForSelector("#abertura", { state: "detached" });
  await page.waitForSelector("text=Começar aventura");
  await page.reload();
  await page.click("#abertura [data-entrar]");
  const excluir = ".personagens div:nth-of-type(1) .excluir";
  await page.click(excluir);
  assert.notEqual(
    await page.evaluate(() => localStorage.getItem("orvhal-cripta")),
    null,
  );
  await page.click(excluir);
  assert.equal(
    await page.evaluate(() => localStorage.getItem("orvhal-cripta")),
    null,
  );
});

test("Esc abre opções sem pausar e a edição no fim da barra persiste", async (t) => {
  const page = await abrir(t, {
    manual: true,
    save: { versao: 1, criado: 1, nome: "Teste", lv: 30 },
  });
  await page.keyboard.press("Escape");
  const painel = page.getByRole("dialog");
  await painel.getByRole("heading", { name: "Menu do jogo" }).waitFor();
  await page.evaluate(async () => {
    const { runtime } = await import("/src/runtime.js");
    runtime.rec[0] = 3;
    window.avancarFrames(6);
    if (runtime.rec[0] >= 3) throw new Error("Esc parou a simulação");
  });
  await botao(page, "Áudio e vídeo").click();
  await painel.getByRole("heading", { name: "Áudio", exact: true }).waitFor();
  await painel.getByRole("heading", { name: "Vídeo", exact: true }).waitFor();
  const volume = painel.getByRole("slider", { name: "Música" });
  await volume.fill("0.1");
  assert.equal((await ficha(page)).cfg.mus, 0.1);
  await page.keyboard.press("Escape");
  await painel.waitFor({ state: "hidden" });
  const editar = page.locator(".dock button").last();
  assert.equal(
    await editar.getAttribute("aria-label"),
    "Editar barra de habilidades",
  );
  await editar.click();
  await botao(page, "Mover Avanço para baixo").click();
  assert.deepEqual((await ficha(page)).barra, [1, 0, 2, 3, 4, 5, 6]);
  await page.keyboard.press("Escape");
  await page.locator("#painel").waitFor({ state: "hidden" });
  await page.keyboard.press("Escape");
  await botao(page, "Trocar personagem").click();
  const personagens = page.locator(".personagens");
  await personagens.getByRole("button", { name: /Teste · Nv 30/ }).click();
  await page.locator("#abertura").waitFor({ state: "detached" });
  assert.deepEqual((await ficha(page)).barra, [1, 0, 2, 3, 4, 5, 6]);
});

test("cada tipo de drop é desenhado sem erros", async (t) => {
  const page = await abrir(t, {
    save: { versao: 1, criado: 1, nome: "Teste", lv: 30 },
  });
  await page.evaluate(async () => {
    const { desenharDrop } = await import("/src/drops.js");
    for (const d of [
      { tipo: "cristaisMana" },
      { tipo: "pocao" },
      { tipo: "joia", v: "rubi" },
      { tipo: "material", v: "mana" },
      { tipo: "item", v: { slot: "arma", t: 2 } },
      { tipo: "item", v: { slot: "capa", t: 3 } },
    ])
      desenharDrop({ x: 50, y: 50, ...d }, 0);
  });
});

test("Associação física conecta licença, avaliação, contratos, inteligência e operações", async (t) => {
  const page = await abrir(t, {
    viewport: { width: 1440, height: 1000 },
    save: {
      nome: "Naya",
      criado: 1,
      classe: "mago",
      rankOficial: 0,
      lv: 6,
      ouro: 450,
      tot: { k: 60, f: 3, por: { 0: 3 } },
    },
  });
  const caminhar = (x, y) =>
    page.evaluate(
      async ([x, y]) => {
        const { runtime } = await import("/src/runtime.js");
        runtime.alvo = { x, y };
      },
      [x, y],
    );
  const usar = async (nome) => {
    await botao(page, "E · " + nome).waitFor({ timeout: 16000 });
    await page.keyboard.press("e");
  };
  const fechar = () => page.keyboard.press("Escape");
  await caminhar(355, 304);
  await usar("Entrar na Associação");
  await page.getByText("Associação dos Caçadores", { exact: true }).waitFor();
  await page.screenshot({ path: "artifacts/associacao-interior.png" });
  await caminhar(600, 333);
  await usar("Avaliação de energia");
  await botao(page, "Medir energia").click();
  await page.getByText(/Última medição:.*Rank D/).waitFor();
  assert.equal((await ficha(page)).rankOficial, 1);
  await fechar();
  await caminhar(600, 205);
  await page.waitForFunction(async () => {
    const { runtime } = await import("/src/runtime.js");
    return (
      runtime.h.y <= 312 &&
      runtime.h.y >= 307 &&
      Math.abs(runtime.h.x - 600) < 4
    );
  });
  await caminhar(420, 305);
  await page.waitForFunction(async () => {
    const { runtime } = await import("/src/runtime.js");
    return Math.hypot(runtime.h.x - 420, runtime.h.y - 305) <= 6;
  });
  await caminhar(342, 308);
  await usar("Recepção e registro");
  await botao(page, "Emitir licença de caçador").click();
  assert.match((await ficha(page)).registroCacador, /^VEYR-/);
  await page.screenshot({ path: "artifacts/associacao-licenca.png" });
  await fechar();
  await caminhar(354, 563);
  await usar("Registro de contratos");
  await botao(page, "Aceitar contrato").first().click();
  await page.evaluate(async () => {
    const { s } = await import("/src/save.js");
    s.tot.k += 10;
  });
  await fechar();
  await usar("Registro de contratos");
  await botao(page, "Receber recompensa").click();
  assert.equal((await ficha(page)).meritoAssociacao, 5);
  await fechar();
  await caminhar(357, 420);
  await usar("Arquivo e inteligência");
  await botao(page, "Entregar · Resíduo do selo da Cripta").click();
  assert.deepEqual((await ficha(page)).descobertas, ["cripta"]);
  await fechar();
  await caminhar(812, 536);
  await usar("Comando de operações");
  await page.screenshot({ path: "artifacts/associacao-operacoes.png" });
  await botao(page, "Despachar equipe").click();
  await page.evaluate(async () => {
    const { s } = await import("/src/save.js");
    s.exp.fim = Date.now() - 1;
    s.exp.plano.resultado = "Concluída";
  });
  await fechar();
  await usar("Comando de operações");
  await botao(page, "Arquivar relatório e receber recompensas").click();
  assert.equal((await ficha(page)).operacoesConcluidas, 1);
  assert.equal((await ficha(page)).relatorios[0].resultado, "Concluída");
  await fechar();
  await caminhar(820, 248);
  await usar("Departamento de guildas");
  assert.equal(await botao(page, "Fundar guilda").isDisabled(), true);
  await page.evaluate(async () => {
    const { s } = await import("/src/save.js");
    s.rankOficial = 5;
  });
  await fechar();
  await usar("Departamento de guildas");
  await page.getByLabel("Nome da guilda").fill("Vigília de Naya");
  await botao(page, "Fundar guilda").click();
  await botao(page, "Convidar Élia · Curandeiro · NPC").click();
  assert.equal((await ficha(page)).guildaFundada.membros["Élia"], "Recruta");
  await fechar();
  await page.locator("#topo [data-operacao=grupo]").click();
  for (const nome of ["Kael", "Maelis", "Rovan", "Élia"])
    await botao(page, "Convidar " + nome).click();
  assert.equal(
    await page.evaluate(
      async () => (await import("/src/party.js")).aliados.length,
    ),
    4,
  );
  await page.reload();
  await entrar(page);
  const data = await ficha(page);
  assert.equal(data.rankOficial, 5);
  assert.equal(data.guildaFundada.nome, "Vigília de Naya");
  assert.equal(data.operacoesConcluidas, 1);
});

test("TAB exibe e recolhe saque em +0 nos dois modos e preserva peça +15", async (t) => {
  const page = await abrir(t, {
    save: {
      nome: "Hana",
      tutorial: 5,
      criado: 1,
      classe: "mago",
      bag: [{ id: "legado", slot: "arma", t: 1, up: 15 }],
    },
  });
  await botao(page, "Fendas").click();
  await botao(page, "E · Cripta").click();
  await botao(page, "Fugir").waitFor();
  await page.evaluate(async () => {
    const { runtime } = await import("/src/runtime.js");
    const { gerarEquipamento } = await import("/src/items.js");
    runtime.drops.push(
      {
        x: runtime.h.x + 55,
        y: runtime.h.y,
        tipo: "item",
        v: gerarEquipamento("arma", 4),
        t: 1,
      },
      { x: runtime.h.x + 53, y: runtime.h.y, tipo: "cristaisMana", v: 12, t: 1 },
    );
    document.activeElement.blur();
  });
  const item = botao(page, "Espada celestial +0 ×1");
  const ouro = botao(page, "Cristais de Mana ×12");
  await page.keyboard.down("Tab");
  await item.waitFor();
  await ouro.waitFor();
  const [a, b] = await Promise.all([item.boundingBox(), ouro.boundingBox()]);
  assert.ok(a.y + a.height <= b.y || b.y + b.height <= a.y);
  await page.screenshot({ path: "artifacts/associacao-saque.png" });
  await item.click();
  await page.keyboard.up("Tab");
  await ouro.waitFor({ state: "hidden" });
  const data = await ficha(page);
  assert.equal(data.bag.find((i) => i.id === "legado").up, 15);
  assert.equal(data.bag.find((i) => i.t === 4).up, 0);
  await page.keyboard.press("Escape");
  await botao(page, "Áudio e vídeo").click();
  await page.getByLabel("Rótulos de saque (Tab)").selectOption("alternar");
  await page.keyboard.press("Escape");
  await page.evaluate(() => document.activeElement.blur());
  await page.keyboard.press("Tab");
  await ouro.waitFor();
  await page.keyboard.press("Tab");
  await ouro.waitFor({ state: "hidden" });
});

test("0.4 abre a campanha com o registro, manifesta o Sistema e conclui as duas margens", async (t) => {
  const page = await abrir(t, {
    manual: true,
    viewport: { width: 1440, height: 950 },
    save: {
      nome: "Líria",
      criado: 1,
      classe: "mago",
      tutorial: 5,
      lv: 8,
      forca: 20,
    },
  });
  await botao(page, "Campanha").click();
  await page.getByText("I · O registro de Veyr", { exact: true }).waitFor();
  assert.equal(
    await page
      .locator("#topo")
      .getByRole("button", { name: "Sistema", exact: true })
      .count(),
    0,
  );
  await page.keyboard.press("Escape");
  await page.evaluate(async () => {
    const { runtime } = await import("/src/runtime.js");
    const { NPCS } = await import("/src/npcs.js");
    const maelis = NPCS.find((n) => n.n === "Maelis");
    Object.assign(runtime.h, { x: maelis.x + 10, y: maelis.y + 12 });
    window.avancarFrames(1);
  });
  await botao(page, "E · Entrar na Associação").click();
  await page.waitForFunction(
    async () =>
      (await import("/src/runtime.js")).runtime.local === "associacao",
  );
  const mover = (x, y) =>
    page.evaluate(
      async ([x, y]) => {
        const { runtime } = await import("/src/runtime.js");
        Object.assign(runtime.h, { x, y });
        window.avancarFrames(1);
      },
      [x, y],
    );
  await mover(342, 316);
  await botao(page, "E · Recepção e registro").click();
  await botao(page, "Emitir licença de caçador").click();
  assert.equal((await ficha(page)).sistema.capitulo, 1);
  await page.keyboard.press("Escape");
  await mover(600, 651);
  await botao(page, "E · Voltar a Veyr").click();
  await page.waitForFunction(
    async () => (await import("/src/runtime.js")).runtime.local === "cidade",
  );
  await botao(page, "Fendas").click();
  await botao(page, "E · Cripta").click();
  await botao(page, "Fugir").waitFor();

  async function derrotarGuardiao() {
    await page.evaluate(async () => {
      const { runtime } = await import("/src/runtime.js");
      const { criatura } = await import("/src/dungeons.js");
      const { ferir } = await import("/src/combat.js");
      const { saidaAtual } = await import("/src/roteiro.js");
      window.avancarFrames(1);
      const guardiao = criatura(600, 440, 30, 1, true);
      guardiao.nasce = 0;
      runtime.onda = 4;
      runtime.h.vida = 12;
      runtime.ms = [guardiao];
      ferir(guardiao, 200);
      window.avancarFrames(1);
      window.avancarFrames(520);
      Object.assign(runtime.h, saidaAtual());
      window.avancarFrames(1);
    });
  }

  // Capture the actual first manifestation with the expedition still active.
  await page.evaluate(async () => {
    const { runtime } = await import("/src/runtime.js");
    const { criatura } = await import("/src/dungeons.js");
    const { ferir } = await import("/src/combat.js");
    const guardiao = criatura(600, 440, 5, 0, true);
    guardiao.nasce = 0;
    runtime.ms = [guardiao];
    runtime.onda = 4;
    runtime.h.vida = 12;
    ferir(guardiao, 20);
    window.avancarFrames(1);
  });
  await page
    .locator("#notificacao")
    .getByText(/segunda inscrição/)
    .waitFor();
  await page.screenshot({
    path: "artifacts/04-manifestacao.png",
    animations: "disabled",
  });
  assert.equal((await ficha(page)).sistema.capitulo, 2);
  assert.ok((await ficha(page)).sistema.titulos.includes("limiar"));
  await page.evaluate(async () => {
    const { runtime } = await import("/src/runtime.js");
    const { saidaAtual } = await import("/src/roteiro.js");
    window.avancarFrames(520);
    Object.assign(runtime.h, saidaAtual());
    window.avancarFrames(1);
  });
  await botao(page, "E · Atravessar portal de saída").click();
  assert.equal((await ficha(page)).sistema.chaves.dupla, 1);
  await frames(page, 2);
  await page
    .locator("#topo")
    .getByRole("button", { name: "Sistema", exact: true })
    .click();
  await page.getByText("IV · Duas margens", { exact: true }).waitFor();
  await page.screenshot({
    path: "artifacts/04-campanha.png",
    animations: "disabled",
  });
  await botao(page, "Arquivo dimensional").click();
  await botao(page, "Equipar · Sobrevivente do Limiar · +3 defesa").click();
  assert.equal((await ficha(page)).sistema.titulo, "limiar");
  await botao(page, "Provas").click();
  await botao(page, "Abrir Fenda dupla").click();
  await botao(page, "Fugir").waitFor();
  await derrotarGuardiao();
  await botao(page, "E · Atravessar para a segunda margem").click();
  await page.waitForFunction(
    async () =>
      (await import("/src/runtime.js")).runtime.provaAtiva?.etapa === 2,
  );
  await page.waitForFunction(() => {
    window.avancarFrames(1);
    return document.getElementById("hud-objetivo").textContent.includes("Margem 2/2");
  });
  await page.screenshot({
    path: "artifacts/04-segunda-margem.png",
    animations: "disabled",
  });
  await derrotarGuardiao();
  await botao(page, "E · Atravessar portal de saída").click();
  const salvo = await ficha(page);
  assert.equal(salvo.sistema.capitulo, 4);
  assert.equal(salvo.tot.f, 1);
  assert.equal(salvo.rankOficial, 0);
  assert.equal(salvo.sistema.prova, null);
  assert.ok(salvo.sistema.titulos.includes("testemunha"));
  await page.reload();
  await entrar(page);
  assert.equal((await ficha(page)).sistema.capitulo, 4);
});

test("0.4 pratica uma habilidade, compra uma chave e aplica a penalidade uma vez", async (t) => {
  const page = await abrir(t, {
    manual: true,
    save: {
      nome: "Vale",
      criado: 1,
      classe: "guerreiro",
      lv: 8,
      ouro: 80,
      tutorial: 5,
      sistema: {
        manifesto: true,
        capitulo: 3,
        ecos: 15,
        sigilos: 12,
        usos: [0, 9],
      },
    },
  });
  await botao(page, "Fendas").click();
  await botao(page, "E · Cripta").click();
  await botao(page, "Fugir").waitFor();
  await page.evaluate(async () => {
    const { runtime } = await import("/src/runtime.js");
    const { criatura } = await import("/src/dungeons.js");
    const alvo = criatura(runtime.h.x + 20, runtime.h.y - 24, 90, 1);
    alvo.nasce = 0;
    runtime.ms = [alvo];
  });
  await page.keyboard.press("x");
  await page.getByRole("button", { name: /Pulso do Intervalo/ }).waitFor();
  assert.equal((await ficha(page)).sistema.usos[1], 10);
  await botao(page, "Fugir").click();
  await page
    .locator("#topo")
    .getByRole("button", { name: "Sistema", exact: true })
    .click();
  await botao(page, "Arquivo dimensional").click();
  await botao(page, "Chave de Vigília · 5 Créditos do Sistema").click();
  await botao(page, "Provas").click();
  await botao(page, "Iniciar Vigília").click();
  await botao(page, "Fugir").waitFor();
  await frames(page, 2);
  await page.getByText(/Sobreviva por 45 s/).waitFor();
  assert.equal((await ficha(page)).sistema.chaves.vigilia, 0);
  await botao(page, "Fugir").click();
  const dados = await ficha(page);
  assert.equal(dados.sistema.sigilos, 5);
  assert.equal(dados.cristaisMana, 80);
  assert.equal(dados.sistema.prova, null);
  await page.reload();
  await entrar(page);
  assert.equal((await ficha(page)).sistema.sigilos, 5);
});

test("0.4 remunera a Vigília e conclui a mudança de classe pelo portal", async (t) => {
  const page = await abrir(t, {
    manual: true,
    save: {
      nome: "Iris",
      classe: "guerreiro",
      lv: 9,
      tutorial: 5,
      rankOficial: 1,
      bag: [{ id: "espada", slot: "arma", t: 2, up: 9, armaTipo: "maça" }],
      eq: { arma: "espada" },
      sistema: {
        manifesto: true,
        capitulo: 3,
        ecos: 15,
        chaves: { vigilia: 1 },
      },
    },
  });
  async function abrirProvas() {
    await page.locator("#topo [data-operacao=sistema]").click();
    await botao(page, "Provas").click();
  }

  await abrirProvas();
  await botao(page, "Iniciar Vigília").click();
  await botao(page, "Fugir").waitFor();
  await frames(page, 2);
  await page.evaluate(async () => {
    const { runtime } = await import("/src/runtime.js");
    const { saidaAtual } = await import("/src/roteiro.js");
    if (!runtime.ms.length) throw new Error("A Vigília não chamou inimigos");
    runtime.provaAtiva.restante = 0.01;
    runtime.ms = [];
    Object.assign(runtime.h, saidaAtual());
    window.avancarFrames(2);
  });
  await botao(page, "E · Atravessar portal de saída").click();
  const vigilia = await ficha(page);
  assert.equal(vigilia.sistema.chaves.vigilia, 0);
  assert.ok(vigilia.sistema.titulos.includes("vigilia"));
  assert.ok(vigilia.sistema.ecos > 15);
  await abrirProvas();
  await page.getByLabel("Classe desejada").selectOption("mago");
  await botao(page, "Aceitar prova de classe").click();
  await botao(page, "Fugir").waitFor();
  await page.evaluate(async () => {
    const { runtime } = await import("/src/runtime.js");
    const { saidaAtual } = await import("/src/roteiro.js");
    runtime.onda = 4;
    Object.assign(runtime.h, saidaAtual());
    window.avancarFrames(2);
  });
  await botao(page, "E · Atravessar portal de saída").click();
  const salvo = await ficha(page);
  assert.equal(salvo.classe, "mago");
  assert.deepEqual(salvo.sistema.ramos, ["mago"]);
  assert.equal(salvo.eq.arma, undefined);
  assert.equal(salvo.bag[0].up, 9);
  assert.equal(salvo.rankOficial, 1);
});

test("saída da Cripta abre após o guardião e recolhe o saque restante ao atravessar", async (t) => {
  const page = await abrir(t, {
    manual: true,
    save: { nome: "Rui", lv: 6, ouro: 30 },
  });
  await botao(page, "Fendas").click();
  await botao(page, "E · Cripta").click();
  await botao(page, "Fugir").waitFor();
  await page.evaluate(async () => {
    const { runtime } = await import("/src/runtime.js");
    const { saidaAtual } = await import("/src/roteiro.js");
    runtime.onda = 4;
    runtime.drops = [{ x: 600, y: 600, tipo: "cristaisMana", v: 12, t: 0 }];
    Object.assign(runtime.h, saidaAtual());
    window.avancarFrames(2);
  });
  await botao(page, "E · Atravessar portal de saída").click();
  assert.equal((await ficha(page)).cristaisMana, 42);
  assert.equal((await ficha(page)).tot.f, 1);
});

test("0.4.1 manifesta uma ameaça em combate, arquiva e resgata a recompensa uma vez", async (t) => {
  const page = await abrir(t, {
    manual: true,
    save: {
      nome: "Iris",
      classe: "mago",
      lv: 18,
      rankOficial: 0,
      tutorial: 5,
      bag: [{ id: "ferro", slot: "arma", t: 0, up: 7 }],
      sistema: { manifesto: true, capitulo: 3, ecos: 15, sigilos: 4 },
    },
  });
  await page.evaluate(async () => {
    const { entrar, criatura } = await import("/src/dungeons.js");
    const { runtime } = await import("/src/runtime.js");
    await entrar(1);
    const chefe = criatura(runtime.h.x + 32, runtime.h.y - 30, 120, 8, true);
    chefe.nasce = 0;
    runtime.ms = [chefe];
    runtime.onda = 4;
    window.avancarFrames(2);
  });
  const painel = page.locator("#notificacao");
  await painel.getByText("Protocolo de Contenção ativado.").waitFor();
  assert.equal(
    await painel.locator(".sistema-toast").getAttribute("data-cor"),
    "vermelho",
  );
  const antes = await page.evaluate(
    async () => (await import("/src/runtime.js")).runtime.h.y,
  );
  await page.keyboard.down("w");
  await frames(page, 7);
  await page.keyboard.up("w");
  assert.ok(
    (await page.evaluate(
      async () => (await import("/src/runtime.js")).runtime.h.y,
    )) < antes,
  );
  await painel.getByRole("button", { name: "Ver missão" }).click();
  await page.getByText(/Prazo restante:/).waitFor();
  await frames(page, 1);
  assert.equal(await painel.isVisible(), false);
  await page.keyboard.press("Escape");
  await page.evaluate(async () => {
    const { runtime } = await import("/src/runtime.js");
    const { ferir } = await import("/src/combat.js");
    ferir(runtime.ms[0], 1000);
    window.avancarFrames(3);
  });
  assert.equal((await ficha(page)).sistema.ocorrencia.fase, "pronta");
  await page.locator("#topo [data-operacao=sistema]").click();
  await botao(page, "Recompensas").click();
  await botao(page, "Resgatar 4 ecos e 2 Créditos do Sistema").click();
  const salvo = await ficha(page);
  assert.equal(salvo.sistema.ocorrencia.fase, "recebida");
  assert.equal(salvo.sistema.sigilos, 11);
  assert.equal(await botao(page, "Resgatar 4 ecos e 2 Créditos do Sistema").count(), 0);
  assert.ok(salvo.sistema.historico.some((n) => n.categoria === "chefe"));
  assert.ok(
    salvo.sistema.historico.some(
      (n) => n.categoria === "emergencia" && !n.lida,
    ),
  );
  await botao(page, "Histórico").click();
  assert.ok((await ficha(page)).sistema.historico.every((n) => n.lida));
  await page.reload();
  await entrar(page);
  assert.equal((await ficha(page)).sistema.ocorrencia.fase, "recebida");
  assert.equal((await ficha(page)).bag[0].up, 7);
});

test("0.4.1 agrupa eventos, persiste o histórico e respeita o modo silencioso", async (t) => {
  const page = await abrir(t, {
    manual: true,
    save: {
      nome: "Vale",
      classe: "mago",
      lv: 6,
      tutorial: 5,
      sistema: { manifesto: true, capitulo: 3 },
    },
  });
  await botao(page, "Ajustes").click();
  await page.getByLabel("Manifestações do Sistema").selectOption("silenciosas");
  await page.getByLabel("Voz do Sistema").fill("0.2");
  await page.keyboard.press("Escape");
  await page.evaluate(async () => {
    const { notificar } = await import("/src/sistema.js");
    for (let i = 0; i < 3; i++)
      notificar("atributo", "Pontos de teste agrupados.");
    notificar("emergencia", "Uma emergência de teste.", {
      nivel: "importante",
    });
    window.avancarFrames(2);
  });
  assert.equal(await page.locator("#notificacao .sistema-toast:visible").count(), 0);
  const salvo = await ficha(page);
  assert.equal(salvo.cfg.somSistema, 0.2);
  assert.equal(salvo.cfg.notificacoes, "silenciosas");
  assert.equal(
    salvo.sistema.historico.find((n) => n.categoria === "atributo").quantidade,
    3,
  );
  assert.ok(await page.locator("[data-mensagens-sistema]").isVisible());
  await page.locator("#topo [data-operacao=sistema]").click();
  await botao(page, "Histórico").click();
  await page.getByText("Pontos de teste agrupados. · ×3").waitFor();
  await page.reload();
  await entrar(page);
  assert.ok((await ficha(page)).sistema.historico.every((n) => n.lida));
});

test("0.4.2 compra um arco de modelo próprio em +0 e aplica dano só após a chegada da flecha", async (t) => {
  const page = await abrir(t, {
    manual: true,
    save: { nome: "Vigia", classe: "arqueiro", lv: 6, ouro: 100, tutorial: 5 },
  });
  const topo = page.locator("#topo");
  await topo.getByRole("button", { name: "Mercado", exact: true }).click();
  const janela = page.locator("#painel");
  await janela
    .getByRole("searchbox", { name: "Buscar no catálogo" })
    .fill("Arco de Freixo Curvo");
  await janela.getByRole("button", { name: /^Arco de Freixo Curvo/ }).click();
  await janela.getByRole("button", { name: /^Comprar/ }).click();
  await botao(page, "Confirmar compra").click();
  await page.keyboard.press("Escape");
  await topo.getByRole("button", { name: "Mochila", exact: true }).click();
  await janela.getByTitle("Arco de Freixo Curvo").click();
  await botao(page, "Equipar").click();
  const i = (await ficha(page)).bag.find((p) => p.modelo === "freixo");
  assert.equal(i.armaTipo, "arco");
  assert.equal(i.up, 0);
  await page.keyboard.press("Escape");
  await botao(page, "Fendas").click();
  await botao(page, "E · Cripta").click();
  await botao(page, "Fugir").waitFor();
  const tempos = await page.evaluate(async () => {
    const { runtime } = await import("/src/runtime.js");
    const { criatura } = await import("/src/dungeons.js");
    const { atacar } = await import("/src/combat.js");
    Object.assign(runtime.h, { x: 600, y: 650, ang: -Math.PI / 2 });
    const alvo = criatura(600, 522, 100, 1);
    alvo.nasce = 0;
    alvo.gelo = 30;
    runtime.ms = [alvo];
    atacar();
    window.avancarFrames(8);
    const antes = alvo.vida;
    window.avancarFrames(4);
    const emVoo = alvo.vida;
    const projetil = runtime.h.projeteis?.[0]?.tipo;
    window.avancarFrames(12);
    return [antes, emVoo, projetil, alvo.vida];
  });
  assert.deepEqual(tempos.slice(0, 3), [100, 100, "flecha"]);
  assert.ok(tempos[3] < 100);
});

test("um personagem antigo sem classe completa a criação e distribui energia", async (t) => {
  const page = await abrir(t, {
    manual: true,
    save: { nome: "Líria", criado: 1, lv: 7, pts: 2, vigor: 3, ouro: 80 },
  });
  await page.keyboard.press("Escape");
  await botao(page, "Completar criação do personagem").click();
  await page.getByLabel("Classe inicial").selectOption("mago");
  await botao(page, "Confirmar classe").click();

  await botao(page, "Status").click();
  await botao(page, "Energia 0 +1").click();
  await botao(page, "Vitalidade 3 +1").click();
  await page.getByRole("heading", { name: "0 pontos disponíveis" }).waitFor();
  assert.equal(await botao(page, "Energia 1 +1").isDisabled(), true);
  const progresso = await ficha(page);
  assert.equal(progresso.classe, "mago");
  assert.equal(progresso.cristaisMana, 80);
  assert.equal(progresso.vigor, 4);
  assert.equal(progresso.energia, 1);
  await page.reload();
  await entrar(page);
  assert.equal((await ficha(page)).energia, 1);
  await botao(page, "Fendas").click();
  await botao(page, "E · Cripta").click();
  await botao(page, "Fugir").waitFor();
  await page.keyboard.press("x");
  const recarga = await page.evaluate(
    async () => (await import("/src/runtime.js")).runtime.rec[1],
  );
  assert.equal(recarga, 7.92);
});

test("Status e habilidades refletem a arma, a energia gasta e a recarga do Mago", async (t) => {
  const page = await abrir(t, {
    manual: true,
    save: {
      nome: "Líria",
      classe: "mago",
      criado: 1,
      lv: 12,
      energia: 10,
      bag: [
        {
          id: "foco",
          slot: "arma",
          t: 1,
          up: 0,
          modelo: "prisma",
          armaTipo: "cajado",
        },
      ],
      eq: { arma: "foco" },
    },
  });
  await botao(page, "Status").click();
  const status = page.locator("#painel");
  await status.getByText("160 / 160", { exact: true }).waitFor();
  await status
    .getByText("Energia: +15% de dano arcano", { exact: true })
    .waitFor();
  await status.getByText("Velocidade de ataque", { exact: true }).waitFor();
  assert.equal(await status.getByLabel("Classe inicial").count(), 0);
  await page.keyboard.press("Escape");
  await botao(page, "Poderes").click();
  const onda = status.getByRole("button", { name: /^Onda/ });
  assert.match(await onda.innerText(), /16 EN.*7,2 s.*105 de dano base/s);
  await page.keyboard.press("Escape");
  await botao(page, "Fendas").click();
  await botao(page, "E · Cripta").click();
  await botao(page, "Fugir").waitFor();
  const resultado = await page.evaluate(async () => {
    const { runtime } = await import("/src/runtime.js");
    const { habilidade } = await import("/src/skills.js");
    habilidade(1);
    const paga = [runtime.h.energia, runtime.rec[1]];
    window.avancarFrames(20);
    const regenerou = runtime.h.energia > paga[0];
    runtime.h.energia = 11;
    habilidade(0, true);
    return {
      paga,
      regenerou,
      insuficiente: [runtime.h.energia, runtime.rec[0], runtime.h.golpe <= 0],
    };
  });
  assert.deepEqual(resultado.paga, [144, 7.2]);
  assert.equal(resultado.regenerou, true);
  assert.deepEqual(resultado.insuficiente, [11, 0, true]);
});

test("recarga, reserva e cadência partem das regras das seis classes", async (t) => {
  const page = await abrir(t, {
    manual: true,
    save: { nome: "Íria", classe: "guerreiro", lv: 1 },
  });
  const resultados = await page.evaluate(async () => {
    const { s } = await import("/src/save.js");
    const { ataque, defesa, vidaMax, energiaMax, bonusArco } =
      await import("/src/player.js");
    const { golpesPorSegundo, danoBasico } = await import("/src/combat.js");
    const iniciais = {};
    for (const classe of [
      "guerreiro",
      "assassino",
      "guardiao",
      "mago",
      "arqueiro",
      "clerigo",
    ]) {
      s.classe = classe;
      iniciais[classe] = [ataque(), vidaMax(), energiaMax()];
    }
    s.classe = "arqueiro";
    const base = golpesPorSegundo();
    s.agil = 20;
    return {
      iniciais,
      ritmo: golpesPorSegundo() / base,
      dano: danoBasico(),
      arco: bonusArco(),
      defesa: defesa(),
    };
  });
  assert.deepEqual(resultados.iniciais, {
    guerreiro: [14, 100, 75],
    assassino: [13, 100, 70],
    guardiao: [12, 130, 80],
    mago: [10, 100, 110],
    arqueiro: [13, 100, 75],
    clerigo: [10, 110, 95],
  });
  assert.ok(Math.abs(resultados.ritmo - 1.2) < 1e-10);
  assert.equal(resultados.arco, 0.24);
  assert.ok(Math.abs(resultados.dano - 16.12) < 1e-10);
  assert.equal(resultados.defesa, 0);
});

test("armas e escudo acompanham os quadros LPC ao andar e correr", async (t) => {
  const page = await abrir(t, {
    manual: true,
    save: {
      nome: "Íria",
      classe: "guerreiro",
      criado: 1,
      bag: [{ id: "lamina", slot: "arma", t: 0, up: 0, armaTipo: "espada" }],
      eq: { arma: "lamina" },
    },
  });
  const encaixes = await page.evaluate(async () => {
    const { folhaArsenal } = await import("/src/arsenal-art.js");
    return [
      "@espada",
      "@prisma",
      "@arco",
      "@silvestre",
      "@adaga:esq",
      "@escudo",
    ].map((camada) => {
      const apoio = camada === "@adaga:esq" || camada === "@escudo";
      const folha = folhaArsenal(camada, "walk");
      const imagem = folha.getContext("2d");
      const t = folha.height / 4;
      const res = Number(folha.dataset.resolucao ?? 1);
      const margem = (t - 64 * res) / 2;
      // de perfil para a esquerda, a mão direita é a do lado de trás
      const punhos = !apoio
        ? [
            [30, 46],
            [23, 47],
          ]
        : [
            [35, 48],
            [45, 49],
          ];
      return [1, 5].every((coluna, i) => {
        const [x, y] = punhos[i];
        return (
          imagem.getImageData(coluna * t + margem + x * res, t + margem + y * res, 1, 1)
            .data[3] > 200
        );
      });
    });
  });
  assert.ok(encaixes.every(Boolean), JSON.stringify(encaixes));
  const recortes = await page.evaluate(async () => {
    const { folhaArsenal } = await import("/src/arsenal-art.js");
    return [["@raizes", "walk"], ["@voz", "slash"], ["@caldeira", "estocada"], ["@halita", "disparo"]].filter(([arma, pose]) => {
      const imagem = folhaArsenal(arma, pose);
      const { width, height } = imagem;
      const t = height / 4;
      const { data } = imagem.getContext("2d").getImageData(0, 0, width, height);
      for (let y = 0; y < height; y++) {
        for (let x = 0; x < width; x++) {
          if ((x % t === 0 || x % t === t - 1 || y % t === 0 || y % t === t - 1) &&
              data[4 * (y * width + x) + 3] > 100)
            return true;
        }
      }
      return false;
    });
  });
  assert.deepEqual(recortes, []);

  await page.evaluate(async () => {
    const { ctx } = await import("/src/canvas.js");
    const { folhaArsenal } = await import("/src/arsenal-art.js");
    const espada = folhaArsenal("@espada", "walk");
    const desenhar = ctx.drawImage;
    ctx.drawImage = function (imagem, ...args) {
      if (imagem === espada) window.quadroEspada = args[0] / (espada.height / 4);
      return desenhar.call(this, imagem, ...args);
    };
  });
  await page.keyboard.down("a");
  await frames(page, 8);
  const andando = await page.evaluate(() => window.quadroEspada);
  await page.keyboard.up("a");
  await frames(page, 1);
  assert.equal(await page.evaluate(() => window.quadroEspada), 0);
  await page.keyboard.down("Shift");
  await page.keyboard.down("a");
  await frames(page, 8);
  const correndo = await page.evaluate(() => window.quadroEspada);
  await page.keyboard.up("a");
  await page.keyboard.up("Shift");
  assert.deepEqual([andando, correndo], [3, 5]);
});

test("costas e diagonais traseiras encobrem armas e escudos com o corpo", async (t) => {
  const page = await abrir(t, {
    manual: true,
    save: { nome: "Íria", classe: "arqueiro", criado: 1 },
  });
  const vistas = await page.evaluate(async () => {
    const { ctx } = await import("/src/canvas.js");
    const { boneco } = await import("/src/animation.js");
    ctx.save();
    ctx.resetTransform();
    const render = (ang, equipamento, fundo) => {
      ctx.fillStyle = fundo;
      ctx.fillRect(0, 0, 100, 100);
      boneco({ x: 50, y: 68, ang, anda: 0.3 }, [
        "corpo", "calca", "camisa", "cabeca", "cab0", ...equipamento,
      ]);
      return ctx.getImageData(0, 0, 100, 100).data;
    };
    // Dois fundos revelam a cobertura dos sprites mesmo no canvas opaco do jogo.
    const duasCores = (ang, equipamento) =>
      ["#000", "#fff"].map((fundo) => render(ang, equipamento, fundo));
    const resultados = [-3, -2, -1, 2].map((direcao) => {
      const ang = (direcao * Math.PI) / 4;
      const [corpo, corpoClaro] = duasCores(ang, []);
      return ["@silvestre", "@espada", "@escudo"].map((peca) => {
        const [equipado, equipadoClaro] = duasCores(ang, [peca]);
        let sobreCorpo = 0;
        let foraCorpo = 0;
        for (let i = 0; i < corpo.length; i += 4) {
          const opacidadeCorpo = 255 - corpoClaro[i] + corpo[i];
          const opacidadeEquipado = 255 - equipadoClaro[i] + equipado[i];
          if (opacidadeCorpo === 0 && opacidadeEquipado === 255) foraCorpo++;
          if (
            opacidadeCorpo === 255 &&
            (corpo[i] !== equipado[i] ||
              corpo[i + 1] !== equipado[i + 1] ||
              corpo[i + 2] !== equipado[i + 2])
          ) sobreCorpo++;
        }
        return { sobreCorpo, foraCorpo };
      });
    });
    ctx.restore();
    return resultados;
  });
  for (const vista of vistas.slice(0, 3)) {
    for (const { sobreCorpo, foraCorpo } of vista) {
      assert.equal(sobreCorpo, 0);
      assert.ok(foraCorpo > 0);
    }
  }
  for (const { sobreCorpo } of vistas[3]) assert.ok(sobreCorpo > 0);
});

test("Fenda dupla anima entrada e fechamento sem bloquear comandos", async (t) => {
  const page = await abrir(t, {
    manual: true,
    save: { nome: "Íria", classe: "mago", criado: 1, lv: 20 },
  });
  const passagem = await page.evaluate(async () => {
    const { runtime } = await import("/src/runtime.js");
    const { entrar, fim } = await import("/src/dungeons.js");
    const { naturezaPortal } = await import("/src/portal-art.js");
    await entrar(0, "dupla");
    window.avancarFrames(3);
    const ativa = runtime.passagemVisual;
    const antes = runtime.h.x;
    runtime.teclas.d = true;
    window.avancarFrames(5);
    delete runtime.teclas.d;
    const moveu = runtime.h.x > antes;
    window.avancarFrames(35);
    const concluiu = runtime.passagemVisual === null;
    fim("Fim da prova de passagem");
    const fechando = runtime.passagemVisual;
    window.avancarFrames(40);
    return {
      abriu: Boolean(ativa?.entrando && ativa.inicio),
      moveu,
      concluiu,
      fechamento: [fechando.entrando, fechando.tipo],
      terminou: runtime.passagemVisual === null,
      distintos: naturezaPortal(0, "dupla").borda !== naturezaPortal(0).borda,
    };
  });
  assert.deepEqual(passagem, {
    abriu: true,
    moveu: true,
    concluiu: true,
    fechamento: [false, "dupla"],
    terminou: true,
    distintos: true,
  });
});

test("o meteoro tem voo antes do impacto e a suprema reaproveita o relógio de contato", async (t) => {
  const page = await abrir(t, {
    manual: true,
    save: { nome: "Aren", classe: "mago", criado: 1, lv: 20, energia: 20 },
  });
  const etapas = await page.evaluate(async () => {
    const { runtime } = await import("/src/runtime.js");
    const { entrar, criatura } = await import("/src/dungeons.js");
    const { habilidade, suprema } = await import("/src/skills.js");
    await entrar(0);
    const alvo = criatura(630, 699, 1800, 0);
    alvo.nasce = 0;
    alvo.gelo = 90;
    runtime.ms = [alvo];
    habilidade(5);
    const preparo = alvo.vida === 1800;
    window.avancarFrames(12);
    const voo = runtime.h.projeteis[0]?.tipo;
    const vidaEmVoo = alvo.vida;
    window.avancarFrames(22);
    const impacto = runtime.h.arteCombate.some((a) => a.tipo === "meteoro");
    const vidaAposQueda = alvo.vida;
    suprema();
    const abertura = runtime.h.cinemaCombate?.tipo;
    const antesDaDescarga = alvo.vida;
    window.avancarFrames(14);
    const descarga = runtime.h.arteCombate.some((a) => a.tipo === "supMago");
    return {
      preparo,
      voo,
      vidaEmVoo,
      impacto,
      vidaAposQueda,
      abertura,
      antesDaDescarga,
      descarga,
      acabou: alvo.vida,
    };
  });
  assert.equal(etapas.preparo, true);
  assert.equal(etapas.voo, "meteoro");
  assert.equal(etapas.vidaEmVoo, 1800);
  assert.equal(etapas.impacto, true);
  assert.ok(etapas.vidaAposQueda < etapas.vidaEmVoo);
  assert.equal(etapas.abertura, "supMago");
  assert.equal(etapas.antesDaDescarga, etapas.vidaAposQueda);
  assert.equal(etapas.descarga, true);
  assert.ok(etapas.acabou < etapas.antesDaDescarga);
});

test("convocações levam às duas ilhas e a raid conquista caverna e Primordial", async (t) => {
  const page = await abrir(t, {
    manual: true,
    viewport: { width: 1280, height: 920 },
    save: {
      nome: "Lira",
      classe: "mago",
      criado: 1,
      rankOficial: 4,
      lv: 30,
      guilda: "vigias",
      forca: 900,
      energia: 30,
    },
  });
  const aguardarLugar = (nome) =>
    page.waitForFunction(
      (nome) => {
        window.avancarFrames(1);
        return (
          document.querySelector("#hud-objetivo strong")?.textContent === nome
        );
      },
      nome,
      { polling: 70 },
    );
  const ir = (x, y) =>
    page.evaluate(
      async ([x, y]) => {
        const { runtime } = await import("/src/runtime.js");
        Object.assign(runtime.h, { x, y });
        window.avancarFrames(2);
      },
      [x, y],
    );
  const capturar = async (nome) => {
    await frames(page, 30);
    await page.evaluate(async () => {
      const { runtime } = await import("/src/runtime.js");
      if (!runtime.ativo) runtime.faixa.t = 0;
      window.avancarFrames(1);
    });
    await page.screenshot({ path: `artifacts/05-${nome}.png` });
  };
  await ir(275, 290);
  await page.evaluate(async () => {
    const { NPCS } = await import("/src/npcs.js");
    const { runtime } = await import("/src/runtime.js");
    const pessoa = NPCS.find((n) => n.p === "associacao");
    Object.assign(runtime.h, { x: pessoa.x, y: pessoa.y });
    window.avancarFrames(2);
  });
  await page.keyboard.press("e");
  await aguardarLugar("Associação dos Caçadores");
  await ir(758, 374);
  await page.keyboard.press("e");
  await aguardarLugar("Salão da Presidência");
  await capturar("presidencia");
  await ir(601, 326);
  await page.keyboard.press("e");
  await botao(page, "Emitir convocação para Ilha de Nharok").click();
  assert.ok(
    await botao(page, "Emitir convocação para Ilha de Vortharys").isDisabled(),
  );
  await page.keyboard.press("Escape");

  async function rota(cidade) {
    await botao(page, "Expedições").click();
    await botao(page, "Rotas do continente").click();
    await botao(page, `Viajar para ${cidade}`).click();
    await aguardarLugar(cidade);
    await capturar(cidade.toLowerCase());
  }
  for (const cidade of ["Kaelthor", "Aetheris", "Valdrak"]) await rota(cidade);
  async function sairDoPorto(destino, formacao) {
    await ir(828, 297);
    await page.keyboard.press("e");
    await page.getByLabel("Destino").selectOption(destino);
    await page.getByLabel("Formação").selectOption(formacao);
    assert.ok(await botao(page, "Confirmar embarque").isDisabled());
    await page.getByLabel("Li e aceito o risco desta expedição").check();
    await botao(page, "Confirmar embarque").click();
  }
  async function vencer(id, formacao) {
    const mundo = await page.evaluate(
      async (id) => (await import("/src/primordiais-mapas.js")).ILHAS[id],
      id,
    );
    await sairDoPorto(id, formacao);
    await aguardarLugar(mundo.nome);
    await capturar(id);
    if (formacao === "raid") {
      assert.deepEqual(
        await page.evaluate(async () => {
          const { aliados } = await import("/src/party.js");
          return [aliados.length, new Set(aliados.map((a) => a.esquadra)).size];
        }),
        [6, 2],
      );
    }
    async function vencerEncontro(x, y) {
      await ir(x, y);
      for (let i = 0; i < 2; i++) {
        await page.evaluate(async () => {
          const { runtime } = await import("/src/runtime.js");
          runtime.rec[1] = 0;
        });
        await page.keyboard.press("x");
        await frames(page, 19);
      }
    }
    for (const [, x, y] of mundo.zonas.slice(0, 2)) await vencerEncontro(x, y);
    await ir(...mundo.zonas[2].slice(1, 3));
    await page.keyboard.press("e");
    await aguardarLugar(mundo.zonas[2][0]);
    await capturar("caverna-" + id);
    await vencerEncontro(600, 370);
    await ir(...mundo.segredo.slice(1, 3));
    await page.keyboard.press("e");
    const seraSaida = page.getByRole("button", { name: /Voltar à superfície/ });
    await ir(600, 709);
    await seraSaida.click();
    await aguardarLugar(mundo.nome);
    const [, x, y] = mundo.zonas[3];
    await page.evaluate(async () => {
      const { s } = await import("/src/save.js");
      s.forca = 24;
    });
    await ir(x, y + 83);
    await frames(page, 75);
    await capturar("chefe-" + id);
    const chefe = await page.evaluate(
      async () =>
        (await import("/src/runtime.js")).runtime.ms.find((m) => m.chefe)?.nome,
    );
    assert.equal(chefe, mundo.chefe[0]);
    await page.evaluate(async () => {
      const { s } = await import("/src/save.js");
      s.forca = 900;
    });
    await vencerEncontro(x, y + 27);
    assert.equal((await ficha(page)).primordiais.vitorias[id], 1);
    assert.equal((await ficha(page)).primordiais.segredos[id], true);
    await ir(600, 722);
    await page.keyboard.press("e");
    await aguardarLugar("Valdrak");
  }
  await vencer("nharok", "raid");
  // Volta por Veyr para entregar o relatório e receber a segunda ordem.
  await botao(page, "Expedições").click();
  await botao(page, "Rotas do continente").click();
  await botao(page, "Voltar a Veyr").click();
  await aguardarLugar("Veyr");
  await page.evaluate(async () => {
    const { NPCS } = await import("/src/npcs.js");
    const { runtime } = await import("/src/runtime.js");
    const pessoa = NPCS.find((n) => n.p === "associacao");
    Object.assign(runtime.h, { x: pessoa.x, y: pessoa.y });
    window.avancarFrames(1);
  });
  await page.keyboard.press("e");
  await aguardarLugar("Associação dos Caçadores");
  await ir(758, 374);
  await page.keyboard.press("e");
  await aguardarLugar("Salão da Presidência");
  await ir(601, 326);
  await page.keyboard.press("e");
  await botao(page, "Emitir convocação para Ilha de Vortharys").click();
  await page.keyboard.press("Escape");
  await rota("Valdrak");
  await vencer("vortharys", "solo");

  await sairDoPorto("vortharys", "solo");
  await aguardarLugar("Ilha de Vortharys");
  await ir(620, 637);
  await page.evaluate(async () => {
    const { s, salvar } = await import("/src/save.js");
    s.xp = 0;
    s.lv = 30;
    salvar();
  });
  const antes = await ficha(page);
  await page.evaluate(async () => {
    const { runtime } = await import("/src/runtime.js");
    runtime.h.vida = 0;
    window.avancarFrames(2);
  });
  await aguardarLugar("Valdrak");
  const depois = await ficha(page);
  assert.equal(depois.primordiais.historico.length, 1);
  assert.equal(depois.lv, antes.lv - 1);
  assert.equal(depois.rankOficial, antes.rankOficial);
  assert.equal(depois.primordiais.ativa, undefined);
  await frames(page, 60);
  assert.equal((await ficha(page)).primordiais.historico.length, 1);
  await sairDoPorto("vortharys", "solo");
  await aguardarLugar("Ilha de Vortharys");
  await ir(620, 637);
  await page.evaluate(async () => {
    const { runtime } = await import("/src/runtime.js");
    const { s } = await import("/src/save.js");
    s.xp = 0;
    runtime.h.vida = 0;
    window.avancarFrames(2);
  });
  await aguardarLugar("Valdrak");
  const rebaixado = await ficha(page);
  assert.equal(rebaixado.primordiais.historico.length, 2);
  assert.equal(rebaixado.rankOficial, antes.rankOficial - 1);
});

test("dois personagens da mesma conta guardam e retiram equipamento no jogo", async (t) => {
  const page = await browser.newPage({
    viewport: { width: 1120, height: 870 },
  });
  const erros = [];
  page.on("pageerror", (e) => erros.push(e.message));
  t.after(async () => {
    await page.close();
    assert.deepEqual(erros, []);
  });
  const registro = await page.request.post(url + "/api/register", {
    data: { email: "teste-bau@example.test", password: "Passe-Do-Norte-3567" },
  });
  assert.equal(registro.status(), 201);
  await page.addInitScript(() => {
    const base = {
      versao: 1,
      criado: 1,
      lv: 12,
      classe: "guerreiro",
      bag: [],
      eq: {},
      pocoes: 6,
    };
    localStorage.setItem(
      "orvhal-cripta",
      JSON.stringify({
        ...base,
        nome: "Ressa",
        bag: [
          {
            id: "item-ressa",
            slot: "arma",
            t: 1,
            up: 15,
            raridade: 2,
            modelo: "estandarte",
            g: [],
          },
        ],
      }),
    );
    localStorage.setItem(
      "orvhal-cripta-2",
      JSON.stringify({ ...base, nome: "Nilo" }),
    );
  });
  await page.goto(url);
  await botao(page, "Escolher personagem").click();
  await page
    .getByRole("button", { name: "Copiar personagem local para a conta" })
    .first()
    .click();
  await page.getByRole("button", { name: /^Ressa ·/ }).waitFor();
  await page
    .getByRole("button", { name: "Copiar personagem local para a conta" })
    .first()
    .click();
  await page.getByRole("button", { name: /^Nilo ·/ }).waitFor();
  await page.getByRole("button", { name: /^Ressa ·/ }).click();
  await page.waitForSelector("#abertura", { state: "detached" });
  await botao(page, "Mochila").click();
  await botao(page, "Baú compartilhado").click();
  await page.getByLabel("Buscar item").fill("estandarte");
  const linha = page.locator(".bau-lista article");
  await linha.getByRole("button", { name: "Guardar", exact: true }).click();
  await page.getByText("Item guardado.", { exact: true }).waitFor();
  await page.keyboard.press("Escape");
  await botao(page, "Ajustes").click();
  await botao(page, "Voltar à seleção de personagens").click();
  await page.getByRole("button", { name: /^Nilo ·/ }).click();
  await page.waitForSelector("#abertura", { state: "detached" });
  await botao(page, "Mochila").click();
  await botao(page, "Baú compartilhado").click();
  await page.getByLabel("Operação").selectOption("withdraw");
  await page.getByLabel("Categoria").selectOption("raro");
  await linha.getByRole("button", { name: "Retirar", exact: true }).waitFor();
  await page.screenshot({ path: "artifacts/05-bau.png" });
  await linha.getByRole("button", { name: "Retirar", exact: true }).click();
  await page.getByText("Item retirado.", { exact: true }).waitFor();
  const dados = await (await page.request.get(url + "/api/campaign")).json();
  assert.equal(dados.characters[0].bag.length, 0);
  assert.equal(dados.characters[1].bag[0].up, 15);
  assert.deepEqual(dados.vault.items, []);
});

test("aviso importante toma o rodapé no celular sem ocultar avisos da Associação no modo silencioso", async (t) => {
  const page = await abrir(t, {
    manual: true,
    viewport: { width: 390, height: 844 },
    isMobile: true,
    hasTouch: true,
    save: { nome: "Vale", classe: "mago", lv: 6, sistema: { manifesto: true, capitulo: 3 } },
  });
  await page.evaluate(async () => {
    const { s } = await import("/src/save.js");
    const { avisar, notificar } = await import("/src/sistema.js");
    s.cfg.notificacoes = "essenciais";
    notificar("atributo", "Progresso rotineiro.");
    avisar("mundo", "Aviso de Valdrak.");
    window.avancarFrames(1);
    notificar("emergencia", "Ameaça em Nharok.", { nivel: "importante" });
    window.avancarFrames(1);
  });
  const faixa = page.locator("#notificacao");
  await faixa.getByText("Ameaça em Nharok.").waitFor();
  assert.equal(await faixa.locator(".toast").count(), 1);
  assert.ok(await faixa.evaluate((e) => {
    const r = e.getBoundingClientRect();
    const jogo = document.querySelector("#jogo").getBoundingClientRect();
    const barra = document.querySelector("#barra").getBoundingClientRect();
    return r.left >= jogo.left && r.right <= jogo.right && barra.top - r.bottom >= 0 && barra.top - r.bottom <= 16;
  }));
  await page.evaluate(async () => {
    const { s } = await import("/src/save.js");
    s.cfg.notificacoes = "silenciosas";
    window.avancarFrames(1);
  });
  await faixa.getByText("Aviso de Valdrak.").waitFor();
  assert.equal(await faixa.getByText("Progresso rotineiro.").count(), 0);
  assert.ok(await faixa.evaluate(e=>Math.abs(document.querySelector("#barra").getBoundingClientRect().top-e.getBoundingClientRect().bottom)<=16));
});

test("galeria veste as 36 coleções e mostra as peças do mesmo arsenal do jogo", async () => {
  const page = await browser.newPage({ viewport: { width: 390, height: 840 } });
  try {
    const erros = [];
    page.on("pageerror", (erro) => erros.push(erro.message));
    await page.goto(url + "/src/galeria.html");
    await page.locator('#colecoes[aria-busy="false"]').waitFor();
    assert.equal(await page.locator("article").count(), 36);
    assert.equal(await page.locator("article canvas").count(), 72);
    assert.equal(await page.evaluate(() => document.documentElement.scrollWidth), 390);
    await page.getByRole("link", { name: "Inspecionar conjunto" }).last().click();
    await page.waitForFunction(() => document.querySelector("#estado").textContent.includes("Repouso"));
    assert.equal(await page.locator("#classe").inputValue(), "clerigo");
    assert.equal(await page.locator("#colecao").inputValue(), "clerigo-contraface");
    assert.equal(await page.locator("#arma").inputValue(), "arma-clerigo-contraface");
    await page.selectOption("#direcao", "5");
    await page.selectOption("#acao", "corrida");
    await page.waitForFunction(() => document.querySelector("#estado").textContent.includes("Corrida"));
    assert.deepEqual(erros, []);
  } finally {
    await page.close();
  }
});

test("arsenal novo e legado respeitam empunhadura, sobreposição e aquisição", async (t) => {
  const page = await abrir(t, {
    manual: true,
    save: { nome: "Íria", classe: "guerreiro", criado: 1, lv: 30, rankOficial: 4, ouro: 90 },
  });
  await page.locator("#topo").getByRole("button", { name: "Mercado", exact: true }).click();
  const dialogo = page.getByRole("dialog");
  await dialogo.getByRole("searchbox").fill("Talhada do Desfiladeiro");
  await dialogo.getByRole("button", { name: /Talhada do Desfiladeiro.*45 Cristais de Mana/ }).click();
  await botao(page, "Comprar por 45").click();
  await botao(page, "Confirmar compra").click();
  assert.ok((await ficha(page)).bag.some((i) => i.modelo === "arma-guerreiro-1"));
  await page.keyboard.press("Escape");
  const auditoria = await page.evaluate(async () => {
    const { COLECOES, selecionarSaqueArsenal } = await import("/src/arsenal-expansao.js");
    const { ARMAS } = await import("/src/catalogs.js");
    const { PECAS } = await import("/src/arsenal.js");
    const { folhaArsenal, maoDoPasso, ordemDasMaos } = await import("/src/arsenal-art.js");
    const { GOLPES } = await import("/src/combat-motion.js");
    const { camadas, bonusConjunto } = await import("/src/equipment.js");
    const { gerarEquipamento, podeEquipar, requisitos } = await import("/src/items.js");
    const { s, salvar } = await import("/src/save.js");
    const erros = [];
    const { ARMAS_LEGADAS, ARCOS_LEGADOS, VESTES_LEGADAS, MEMBROS_LEGADOS } = await import("/src/arsenal-legado.js");
    const { PILOTOS_LPC } = await import("/src/arsenal-refino.js");
    const manuais = { ...ARMAS_LEGADAS, ...ARCOS_LEGADOS, ...VESTES_LEGADAS, ...MEMBROS_LEGADOS };
    const origens = new Set();
    for (const kits of Object.values(COLECOES)) {
      if (kits.length !== 6) erros.push("progressão");
      for (const kit of kits) {
        if (!ARMAS[kit.tipo].classes.includes(kit.classe)) erros.push(kit.arma);
        if (!kit.contraface && kit.id !== PILOTOS_LPC[kit.classe].id &&
            !kit.modelos.every(modelo => Object.hasOwn(manuais, modelo)))
          erros.push([kit.nome, "peça sem desenho individual"]);
        if (kit.modelos.length !== 7 || kit.modelos.some((m) => PECAS[m]?.t !== kit.t))
          erros.push(kit.nome);
        if (kit.t > 1 && kit.modelos.some((m) => PECAS[m].preco))
          erros.push("saque à venda");
        if (kit.t < 2 && kit.modelos.some((m) => !PECAS[m].preco))
          erros.push("comércio indisponível");
        origens.add(kit.origem);
        const camada = "@" + kit.modelos.at(-1);
        const pose = GOLPES[kit.tipo].pose;
        for (const movimento of ["walk", pose]) {
          const atlas = folhaArsenal(camada, movimento);
          const passo = atlas.width / (atlas.height / 4);
          const l = atlas.height / 4, res = Number(atlas.dataset.resolucao ?? 1);
          const m = (l - 64 * res) / 2;
          const x = atlas.getContext("2d");
          const { data } = x.getImageData(0, 0, atlas.width, atlas.height);
          for (let lin = 0; lin < 4; lin++)
            for (let col = 0; col < passo; col++) {
              if (movimento === "walk") {
                const [a,b] = maoDoPasso(lin,col,false);
                const px = Math.round(col*l+m+a*res), py = Math.round(lin*l+m+b*res);
                if (!data[(py*atlas.width+px)*4+3]) erros.push([camada, "cabo", lin, col]);
              }
              const ladoComTinta = (b) =>
                data[4*((lin*l)*atlas.width+col*l+b)+3] ||
                data[4*((lin*l+l-1)*atlas.width+col*l+b)+3] ||
                data[4*((lin*l+b)*atlas.width+col*l)+3] ||
                data[4*((lin*l+b)*atlas.width+col*l+l-1)+3];
              if (Array.from({length:l},(_,b) => b).some(ladoComTinta))
                erros.push([camada, movimento, "recorte", lin, col]);
            }
        }
      }
    }
    const classe = s.classe = "guerreiro";
    const kit = COLECOES[classe][4];
    for (const modelo of kit.modelos) {
      const { slot, t } = PECAS[modelo];
      const item = gerarEquipamento(slot, t, null, modelo);
      s.bag.push(item);
      s.eq[slot] = item.id;
    }
    const completa = bonusConjunto("ataque");
    const ordem = ordemDasMaos(camadas(), 0, true);
    const arma = s.bag.at(-1);
    const antes = podeEquipar(arma);
    s.rankOficial = 3;
    const nivelBaixo = podeEquipar(arma);
    s.rankOficial = 4;
    const outraClasse = podeEquipar(arma, "mago");
    delete s.eq.capa;
    const incompleta = bonusConjunto("ataque");
    salvar();
    const rolagem = (valor) => {
      const valores = [valor, 0.99999];
      return () => valores.shift();
    };
    return {
      erros, completa, incompleta, antes, nivelBaixo, outraClasse,
      requisitos: requisitos(arma), origens: origens.size,
      armaAtrás: ordem.indexOf("@" + arma.modelo) < ordem.indexOf("corpo"),
      saques: [
        selecionarSaqueArsenal(classe, 1, null, rolagem(0)),
        selecionarSaqueArsenal(classe, 2, null, rolagem(0.23)),
        selecionarSaqueArsenal(classe, 5, null, rolagem(0.11)),
        selecionarSaqueArsenal(classe, 5, null, rolagem(0.15)),
        selecionarSaqueArsenal(classe, 1, "nharok", rolagem(0.34)),
        selecionarSaqueArsenal(classe, 4, "vortharys", rolagem(0.07)),
        selecionarSaqueArsenal(classe, 4, "vortharys", rolagem(0.08)),
      ],
    };
  });
  assert.deepEqual(auditoria, {
    erros: [], completa: 5, incompleta: 0, antes: true, nivelBaixo: false, outraClasse: false,
    requisitos: [29, 4], origens: 6, armaAtrás: true,
    saques: [null, "arma-guerreiro-3", "arma-guerreiro-4", "arma-guerreiro-3", "arma-guerreiro-4", "arma-guerreiro-5", null],
  });
  await page.reload();
  await entrar(page);
  assert.ok((await ficha(page)).bag.some((i) => i.modelo === "arma-guerreiro-5"));
});

test("a abertura protege o personagem legado enquanto os sprites carregam", async () => {
  const page = await browser.newPage();
  try {
    const erros = [];
    page.on("pageerror", (erro) => erros.push(erro.message));
    await page.addInitScript(() => {
      if (!localStorage.getItem("orvhal-cripta"))
        localStorage.setItem("orvhal-cripta", JSON.stringify({ nome: "Íria", criado: 1 }));
    });
    let liberar;
    const espera = new Promise((resolve) => { liberar = resolve; });
    await page.route("**/assets/sprites/corpo_walk.png", async (rota) => {
      await espera;
      await rota.continue();
    });
    await page.goto(url);
    await page.locator("#abertura [data-entrar]").click();
    await Promise.all([
      page.waitForRequest("**/assets/sprites/corpo_walk.png"),
      page.locator(".personagens button").first().click(),
    ]);
    try {
      await page.keyboard.press("Escape");
      assert.equal(await page.locator("#abertura").isVisible(), true);
    } finally {
      liberar();
    }
    await page.waitForSelector("#abertura", { state: "detached" });
    await page.keyboard.press("Escape");
    assert.equal(await botao(page, "Completar criação do personagem").isVisible(), true);
    assert.deepEqual(erros, []);
  } finally {
    await page.close();
  }
});

test("a amostra LPC compara seis classes sem alterar as coleções do jogo", async () => {
  const page = await browser.newPage({ viewport: { width: 390, height: 840 } });
  const erros = [];
  page.on("pageerror", (erro) => erros.push(erro.message));
  try {
    await page.goto(url + "/src/refino.html");
    await page.locator('#comparacao[aria-busy="false"]').waitFor();
    assert.equal(await page.locator("#classes button").count(), 6);
    assert.equal(await page.evaluate(() => document.documentElement.scrollWidth), 390);
    for (const classe of ["guerreiro", "assassino", "guardiao", "mago", "arqueiro", "clerigo"]) {
      await page.locator(`[data-classe="${classe}"]`).click();
      await page.selectOption("#acao", "ataque");
      await page.selectOption("#direcao", "5");
      assert.equal(await page.locator("#quadro").getAttribute("max"), "25");
      await page.locator("#quadro").evaluate((controle) => {
        controle.value = 14;
        controle.dispatchEvent(new Event("input"));
      });
      assert.equal(await page.locator("#quadro-atual").textContent(), "15 / 26");
    }
    const verificação = await page.evaluate(async () => {
      const { PILOTOS_LPC, refinarCamada } = await import("/src/arsenal-refino.js");
      const { COLECOES } = await import("/src/arsenal-expansao.js");
      const { maoDoPasso, folhaArsenal } = await import("/src/arsenal-art.js");
      const { GOLPES } = await import("/src/combat-motion.js");
      const checagens = [];
      for (const [classe, p] of Object.entries(PILOTOS_LPC)) {
        const kit = COLECOES[classe].find((c) => c.id === p.id);
        for (const modelo of kit.modelos) {
          const normal = folhaArsenal("@" + modelo, "walk");
          const camada = refinarCamada("@" + modelo);
          const refinado = folhaArsenal(camada, "walk");
          if (normal.dataset.resolucao !== "1" || refinado.dataset.resolucao !== "2")
            checagens.push([modelo, "resolução"]);
        }
        const modelo = kit.modelos.at(-1);
        const variantes = kit.tipo === "adaga" ? ["", ":esq"] : [""];
        for (const mão of variantes) {
          const camada = refinarCamada("@" + modelo + mão);
          for (const pose of ["walk", GOLPES[kit.tipo].pose]) {
            const folha = folhaArsenal(camada, pose);
            const t = folha.height / 4, centro = (t - 128) / 2;
            const { data } = folha.getContext("2d").getImageData(0,0,folha.width,folha.height);
            const alfa = (x,y) => data[4*(folha.width*y+x)+3];
            for (let lin = 0; lin < 4; lin++) {
              for (let col = 0; col < folha.width/t; col++) {
                const x = col*t, y = lin*t;
                if (pose === "walk") {
                  const [a,b] = maoDoPasso(lin,col,Boolean(mão));
                  if (!alfa(x+centro+Math.round(a*2),y+centro+Math.round(b*2)))
                    checagens.push([modelo,mão,lin,col,"empunhadura"]);
                }
                for (let i = 0; i < t; i++) {
                  if (alfa(x+i,y) || alfa(x+i,y+t-1) || alfa(x,y+i) || alfa(x+t-1,y+i)) {
                    checagens.push([modelo,mão,pose,lin,col,"recorte"]);
                    break;
                  }
                }
              }
            }
          }
        }
      }
      return { checagens, coleções: Object.values(COLECOES).flat().length };
    });
    assert.deepEqual(verificação, { checagens: [], coleções: 36 });
    assert.deepEqual(erros, []);
  } finally {
    await page.close();
  }
});

test("HUD ocupa a janela, mantém a geometria da câmera e salva preferências", async (t) => {
  const page = await abrir(t, {
    manual: true,
    viewport: { width: 1366, height: 768 },
    save: { nome: "Selene", criado: 1, classe: "guerreiro", lv: 12, tutorial: 5 },
  });
  for (const [width, height] of [[1366,768], [1920,1080], [2560,1440], [1024,768], [3440,1440]]) {
    await page.setViewportSize({ width, height });
    await page.waitForFunction(async () => {
      const { VW, VH } = await import("/src/maps.js");
      return Math.abs(VW / VH - innerWidth / innerHeight) < 0.002;
    });
    const estado = await page.evaluate(async () => {
      const { VW, VH, W, H, cam } = await import("/src/maps.js");
      const { runtime } = await import("/src/runtime.js");
      const caixa = (id) => document.getElementById(id).getBoundingClientRect();
      const c = document.querySelector("#c"), r = caixa("c");
      const medida = cam();
      const topo = caixa("topo"), perfil = caixa("hud-personagem"), mapa = caixa("hud-objetivo");
      const inferior = caixa("barra"), mini = caixa("minimapa");
      const clickX = r.width * 0.42, clickY = r.height * 0.4;
      c.setPointerCapture = () => {};
      c.dispatchEvent(new PointerEvent("pointerdown", {
        isPrimary: true, button: 0, clientX: clickX, clientY: clickY,
      }));
      const alvo = runtime.alvo;
      runtime.alvo = null;
      return {
        cheio: r.x === 0 && r.y === 0 && r.width === innerWidth && r.height === innerHeight,
        mapaVisivel: medida.x >= 0 && medida.y >= 0 && VW / medida.zoom <= W + 0.001 && VH / medida.zoom <= H + 0.001,
        rasterProporcional: Math.abs(c.width / c.height - VW / VH) < 0.003,
        semColisão: perfil.right < topo.left && topo.right < mapa.left && inferior.right < mini.left,
        alvoCorreto: Math.abs(alvo.x - medida.x - VW * 0.42 / medida.zoom) < 1
          && Math.abs(alvo.y - medida.y - VH * 0.4 / medida.zoom) < 1,
      };
    });
    assert.ok(Object.values(estado).every(Boolean), JSON.stringify(estado));
  }
  await page.locator("#topo [aria-controls=operacoes-extras]").click();
  assert.equal(await page.locator("#operacoes-extras").isHidden(), true);
  await page.getByRole("button", {name:"Minimizar chat"}).click();
  assert.equal(await page.locator("#chat .msgs").isHidden(), true);
  await page.keyboard.press("F8");
  assert.equal(await page.locator("#barra").isHidden(), true);
  assert.equal(await page.locator("#c").isVisible(), true);
  await page.locator("#mostrar-hud").click();
  await page.getByRole("button", {name:"Ajustes",exact:true}).click();
  await page.getByRole("slider", {name:"Escala do HUD"}).fill("1.1");
  await page.getByRole("slider", {name:"Opacidade dos painéis"}).fill("0.65");
  await page.getByLabel("Tamanho dos elementos").selectOption("compacto");
  await page.getByRole("button", { name: "Tela cheia · F10", exact: true }).click();
  await page.waitForFunction(() => Boolean(document.fullscreenElement));
  await page.evaluate(() => document.exitFullscreen());
  await page.keyboard.press("Escape");
  await page.reload();
  await entrar(page);
  const { cfg } = await ficha(page);
  assert.equal(cfg.hudEscala, 1.1);
  assert.equal(cfg.hudOpacidade, 0.65);
  assert.equal(cfg.hudTamanho, "compacto");
  assert.equal(cfg.chatMinimizado, true);
  assert.equal(await page.locator("#orvhal").getAttribute("data-tamanho-hud"), "compacto");
  assert.equal(await page.locator("#chat .msgs").isHidden(), true);
});

test("Fenda Vermelha retoma após recarga e entrega a runa e os troféus em +0 uma vez", async (t) => {
  const page = await abrir(t, {
    manual: true,
    save: {
      versao: 2, nome: "Lira", criado: 1, classe: "mago", lv: 20, rankOficial: 2,
      cristaisMana: 50, materiais: { retorno: 2 },
      sistema: { manifesto: true, capitulo: 3, sigilos: 30 },
    },
  });
  await botao(page, "Fendas").click();
  await botao(page, "Entrar na Fenda Vermelha").click();
  await botao(page, "Retirada selada").waitFor();
  assert.equal(await botao(page, "Retirada selada").isDisabled(), true);
  await page.keyboard.press("Escape");
  assert.equal(await botao(page, "Usar Pedra de Retorno").isDisabled(), true);
  await page.reload();
  await entrar(page);
  await botao(page, "Retirada selada").waitFor();
  const estado = await page.evaluate(async () => {
    const { s } = await import("/src/save.js");
    const { runtime } = await import("/src/runtime.js");
    const { fim, concluirFenda, chamar } = await import("/src/dungeons.js");
    const { atualizarChefes } = await import("/src/bosses.js");
    const { aprenderEgide, usarEgide } = await import("/src/reliquias.js");
    concluirFenda();
    fim("Tentativa de fuga");
    const travada = runtime.ativo && s.fendaRubra;
    runtime.onda = 3;
    chamar();
    const chefe = runtime.ms[0];
    chefe.nasce = 0;
    chefe.vida = chefe.max * .48;
    atualizarChefes(.1);
    chefe.vida = 0;
    runtime.ms = [chefe];
    window.avancarFrames(2);
    runtime.saidaCripta = true;
    const sortear = Math.random;
    try {
      Math.random = () => 0;
      concluirFenda();
      concluirFenda();
    } finally {
      Math.random = sortear;
    }
    const prêmio = [s.cristaisMana, s.materiais.runa, s.materiais.retorno, s.rotasRubras];
    const troféus = s.bag.filter(item => ["vinco-rubro", "elmo-cicatriz", "peito-cicatriz"].includes(item.modelo))
      .map(item => [item.modelo, item.up]);
    const { folhaArsenal } = await import("/src/arsenal-art.js");
    for (const [modelo] of troféus) folhaArsenal("@" + modelo, "walk");
    const aprendeu = aprenderEgide();
    runtime.ativo = true;
    const egide = usarEgide() && !usarEgide() && runtime.barreira >= 2.8;
    return { travada, fase: chefe.faseRubra, prêmio, troféus, aprendeu, egide, selada: s.fendaRubra };
  });
  assert.deepEqual(estado, {
    travada: true, fase: true, prêmio: [180, 1, 2, 1], aprendeu: true, egide: true, selada: false,
    troféus: [["vinco-rubro", 0], ["elmo-cicatriz", 0], ["peito-cicatriz", 0]],
  });
});

test("Maelis ocupa o ponto de Élia e Auren registra um único Segundo Despertar", async (t) => {
  const page = await abrir(t, {
    save: {
      versao: 2, nome: "Íria", criado: 1, classe: "guerreiro", lv: 21,
      rankOficial: 2, cristaisMana: 30, rotasRubras: 1,
      sistema: { manifesto: true, capitulo: 4 },
    },
  });
  const posição = await page.evaluate(async () => {
    const { NPCS } = await import("/src/npcs.js");
    const { runtime } = await import("/src/runtime.js");
    const maelis = NPCS.find(n => n.n === "Maelis");
    Object.assign(runtime.h, { x: maelis.x, y: maelis.y + 18 });
    return [maelis.x, maelis.y, NPCS.some(n => n.n === "Élia")];
  });
  assert.deepEqual(posição, [350, 282, false]);
  await botao(page, "E · Entrar na Associação").click();
  await page.waitForFunction(async () => (await import("/src/runtime.js")).runtime.local === "associacao");
  await page.evaluate(async () => {
    const { runtime } = await import("/src/runtime.js");
    Object.assign(runtime.h, { x: 600, y: 336 });
  });
  await botao(page, "E · Avaliação de energia").click();
  await botao(page, "Medir energia").click();
  await page.getByText(/Segundo Despertar confirmado/).waitFor();
  const primeira = await ficha(page);
  assert.ok(primeira.segundoDespertar);
  await botao(page, "Medir energia").click();
  await botao(page, "Medir energia").waitFor();
  await page.waitForFunction(() => JSON.parse(localStorage.getItem("orvhal-cripta")).avaliacoes.length === 2);
  const segunda = await ficha(page);
  assert.equal(segunda.segundoDespertar, primeira.segundoDespertar);
  assert.equal(segunda.avaliacoes[0].energia, primeira.avaliacoes[0].energia);
  assert.equal(segunda.rankOficial, 2);
});

test("A prova de evolução e a compensação reutilizam o saldo e o portal do Sistema", async (t) => {
  const page = await abrir(t, {
    manual: true,
    save: {
      versao: 2, nome: "Íria", criado: 1, classe: "guardiao", lv: 20, rankOficial: 2,
      cristaisMana: 20, segundoDespertar: 1000, rotasRubras: 1,
      sistema: { manifesto: true, capitulo: 4, sigilos: 30 },
    },
  });
  const prova = await page.evaluate(async () => {
    const { s } = await import("/src/save.js");
    const { runtime } = await import("/src/runtime.js");
    const { iniciarProva, resolverProva } = await import("/src/system-trials.js");
    const { desenvolverVestigio, invocarVestigio } = await import("/src/reliquias.js");
    const { defesa } = await import("/src/player.js");
    const { fim } = await import("/src/dungeons.js");
    const base = defesa();
    const entrou = await iniciarProva("evolucao");
    const vínculo = desenvolverVestigio() && invocarVestigio() && !invocarVestigio();
    resolverProva(true);
    const ganho = defesa() - base;
    fim("Prova encerrada");
    const repetiu = await iniciarProva("evolucao");
    s.sistema.chaves.vigilia = 1;
    s.sistema.ecos = 20;
    const vigilia = await iniciarProva("vigilia");
    fim("Vigília encerrada");
    const registrada = s.sistema.penalidade;
    const entrouCamara = await iniciarProva("penalidade");
    resolverProva(true);
    fim("Câmara encerrada");
    return { entrou, vínculo, ganho, repetiu, vigilia, registrada, entrouCamara,
      penalidade: s.sistema.penalidade, créditos: s.sistema.sigilos };
  });
  assert.deepEqual(prova, {
    entrou: true, vínculo: true, ganho: 4, repetiu: false, vigilia: true,
    registrada: true, entrouCamara: true, penalidade: false, créditos: 20,
  });
});

test("o Exército extrai uma essência, preserva o Vestígio da Etapa 2 e salva nome e grau", async (t) => {
  const page = await abrir(t, {
    manual: true,
    save: {
      versao: 2, nome: "Saori", criado: 1, classe: "mago", lv: 25, rankOficial: 2,
      forca: 38, energia: 45, vigor: 30, segundoDespertar: 1000, rotasRubras: 1,
      sistema: { manifesto: true, capitulo: 4, sigilos: 30, vestigioGrau: 2 },
    },
  });
  await page.evaluate(async () => {
    const { entrar, criatura } = await import("/src/dungeons.js");
    const { runtime } = await import("/src/runtime.js");
    await entrar(2, "vermelha");
    const sentinela = criatura(600, 574, 85, 14, false, ["orc", "#ef9383"]);
    Object.assign(sentinela, { vida: 0, essencia: "brasa" });
    runtime.ms = [sentinela];
    window.avancarFrames(2);
    Math.random = () => 0;
    (await import("/src/system-panel.js")).abrirSecaoSistema("Exército");
  });
  await page.getByRole("button", { name: /Extrair Sentinela de Brasa/ }).click();
  const sentinela = page.locator(".ecos-grade section").filter({ hasText: "Sentinela de Brasa" });
  await sentinela.getByRole("textbox").fill("Farpa");
  await sentinela.getByRole("button", { name: "Salvar nome" }).click();
  const farpa = page.locator(".ecos-grade section").filter({ has: page.getByRole("heading", { name: "Farpa" }) });
  await farpa.getByRole("button", { name: "Evoluir · 4 Créditos" }).click();
  await farpa.getByRole("button", { name: "Convocar" }).click();
  const convocadas = await page.evaluate(async () => {
    const { runtime } = await import("/src/runtime.js");
    const { invocarEntidade } = await import("/src/reliquias.js");
    return [invocarEntidade("varkel"), invocarEntidade("brasa"), runtime.invocacoes.map(a => [a.n, a.grau])];
  });
  assert.deepEqual(convocadas, [true, false, [["Farpa", 1], ["Vestígio de Varkel", 2]]]);
  await farpa.getByRole("button", { name: "Dispensar" }).click();
  assert.equal(await farpa.getByRole("button", { name: "Convocar" }).isDisabled(), true);
  await page.reload();
  await entrar(page);
  const x = await ficha(page);
  assert.deepEqual(x.sistema.entidades.brasa, { nome: "Farpa", grau: 1 });
  assert.equal(x.sistema.vestigioGrau, 2);
  assert.equal(x.sistema.sigilos, 26);
});

test("Contraface exige especialização, aplica três fases e concede o prêmio de profundidade uma vez", async (t) => {
  const page = await abrir(t, {
    manual: true,
    save: {
      versao: 2, nome: "Saori", criado: 1, classe: "guerreiro", lv: 25, rankOficial: 2,
      forca: 32, vigor: 25, segundoDespertar: 1000, rotasRubras: 1,
      sistema: { manifesto: true, capitulo: 4, sigilos: 30, evolucoes: ["guerreiro"],
        usos: [0,30,0,0,0,0,0] },
    },
  });
  await page.evaluate(async () => (await import("/src/system-panel.js")).abrirSecaoSistema("Habilidades"));
  for (const custo of [3, 6, 9]) await botao(page, `Desbloquear · ${custo} Créditos`).click();
  assert.equal(await page.getByText("Aprendido", { exact: true }).count(), 3);
  await botao(page, "Provas").click();
  await botao(page, "Abrir Câmara da Contraface").click();
  await page.waitForFunction(async () => (await import("/src/runtime.js")).runtime.provaAtiva?.tipo === "individual");
  const estado = await page.evaluate(async () => {
    const { s } = await import("/src/save.js");
    const { runtime } = await import("/src/runtime.js");
    const { atualizarChefes } = await import("/src/bosses.js");
    const { concluirFenda } = await import("/src/dungeons.js");
    const { invocarEntidade } = await import("/src/reliquias.js");
    const chefe = runtime.ms[0];
    concluirFenda();
    const travada = runtime.ativo;
    const fases = [];
    for (const fracao of [1, .55, .22]) {
      chefe.nasce = 0;
      chefe.vida = chefe.max * fracao;
      atualizarChefes(.01);
      atualizarChefes(1);
      fases.push([chefe.faseContraface ?? 0, chefe.areas?.length ?? 0]);
    }
    const bloqueiaInvocacao = !invocarEntidade("varkel");
    chefe.vida = 0;
    window.avancarFrames(1);
    const portal = runtime.saidaCripta;
    concluirFenda();
    concluirFenda();
    return { travada, fases, bloqueiaInvocacao, portal, nivel: s.sistema.camaraNivel,
      runa: s.materiais.runa, creditos: s.sistema.sigilos, talento: s.sistema.talentos.guerreiro };
  });
  assert.deepEqual(estado.fases.map(fase => fase[0]), [0, 1, 2]);
  assert.equal(estado.fases[1][1] > 0 && estado.fases[2][1] > 0, true);
  assert.deepEqual({ ...estado, fases: undefined }, {
    travada: true, fases: undefined, bloqueiaInvocacao: true, portal: true,
    nivel: 1, runa: 1, creditos: 15, talento: 3,
  });
});

test("a convocação privada da guilda abre o cárcere e premia a testemunha uma única vez", async (t) => {
  const page = await abrir(t, {
    manual: true,
    save: {
      versao: 2, nome: "Saori", criado: 1, classe: "guerreiro", lv: 25, rankOficial: 2,
      cristaisMana: 0, segundoDespertar: 1000, rotasRubras: 1,
      bag: [
        { id: "ferro", slot: "arma", t: 0, up: 0, tipo: "espada" },
        { id: "couraça", slot: "peito", t: 0, up: 0 },
        { id: "perneiras", slot: "pernas", t: 0, up: 0 },
      ],
      eq: { arma: "ferro", peito: "couraça", pernas: "perneiras" },
      sistema: { manifesto: true, capitulo: 4, sigilos: 10, evolucoes: ["guerreiro"],
        marcas: { testemunha: true } },
    },
  });
  await page.evaluate(async () => (await import("/src/system-panel.js")).abrirSecaoSistema("Provas"));
  await botao(page, "Seguir a assinatura").click();
  await page.waitForFunction(async () => (await import("/src/runtime.js")).runtime.provaAtiva?.testemunha);
  await frames(page, 36);
  await page.screenshot({ path: "artifacts/ascensao5-carcere.png", animations: "disabled" });
  const resultado = await page.evaluate(async () => {
    const { s } = await import("/src/save.js");
    const { runtime } = await import("/src/runtime.js");
    const { concluirFenda } = await import("/src/dungeons.js");
    const [chefe, ...escolta] = runtime.ms;
    chefe.vida = 0;
    window.avancarFrames(1);
    const passagemSelada = !runtime.saidaCripta;
    for (const inimigo of escolta) inimigo.vida = 0;
    window.avancarFrames(1);
    concluirFenda();
    concluirFenda();
    const { podeOuvirTestemunha } = await import("/src/system-trials.js");
    return { chefe: chefe.nome, guardas: escolta.length, passagemSelada,
      concluída: s.sistema.marcas.testemunhaLiberta, podeOuvir: podeOuvirTestemunha(),
      créditos: s.sistema.sigilos, runas: s.materiais.runa, profundidade: s.sistema.camaraNivel };
  });
  assert.deepEqual(resultado, { chefe: "Carcereiro das Vozes", guardas: 2, passagemSelada: true,
    concluída: true, podeOuvir: false, créditos: 16, runas: 1, profundidade: 0 });
  assert.equal((await ficha(page)).sistema.marcas.testemunhaLiberta, true);
});

test("ruptura de rank C mobiliza reforço de guilda e paga só após o Arauto cair", async (t) => {
  const page = await abrir(t, {
    manual: true,
    save: {
      versao: 2, nome: "Iara", criado: 1, classe: "clerigo", lv: 25, rankOficial: 2,
      cristaisMana: 30, guilda: "vigias",
    },
  });
  await page.evaluate(async () => {
    const { s } = await import("/src/save.js");
    s.incursao = { id: 123, abriu: Date.now(), indice: 2, fase: "ruptura", fila: false, cacadores: [], rup: true };
  });
  await botao(page, "Fendas").click();
  await botao(page, "Responder à ruptura em Veyr").click();
  await botao(page, "Fugir").waitFor();
  const resultado = await page.evaluate(async () => {
    const { s } = await import("/src/save.js");
    const { runtime } = await import("/src/runtime.js");
    const { aliados } = await import("/src/party.js");
    const { concluirRuptura } = await import("/src/incursoes.js");
    const reforco = aliados.some(a => a === runtime.invasao.recruta);
    for (const m of runtime.ms) m.vida = 0;
    window.avancarFrames(1);
    const arauto = runtime.ms.find(m => m.nome === "Arauto da Brecha");
    const saldoIntermediario = s.cristaisMana;
    for (const m of runtime.ms) m.vida = 0;
    window.avancarFrames(1);
    concluirRuptura();
    return {
      reforco, arauto: Boolean(arauto), saldoIntermediario, saldo: s.cristaisMana,
      retirouReforco: aliados.length === 0, contidas: s.rupturasContidas,
    };
  });
  assert.deepEqual(resultado, {
    reforco: true, arauto: true, saldoIntermediario: 30, saldo: 130, retirouReforco: true, contidas: 1,
  });
});

test("incursão acima do rank aplica reforço e perda de XP somente em derrota", async (t) => {
  const page = await abrir(t, { manual: true, save: {
    versao: 2, nome: "Eva", criado: 1, lv: 10, xp: 250, classe: "guerreiro", rankOficial: 0,
  } });
  await botao(page, "Fendas").click();
  await botao(page, "Desafiar Rank D · incursão de risco").click();
  await botao(page, "Fugir").waitFor();
  const teste = await page.evaluate(async () => {
    const { runtime } = await import("/src/runtime.js");
    const { s } = await import("/src/save.js");
    const { chamar, fim, entrar } = await import("/src/dungeons.js");
    chamar();
    const comRisco = runtime.ms[0].max;
    fim("Retirada");
    const xpRetirada = s.xp;
    await entrar(1);
    runtime.h.vida = 0;
    window.avancarFrames(1);
    const xpDerrota = s.xp;
    s.rankOficial = 1;
    await entrar(1);
    chamar();
    return { comRisco, comum: runtime.ms[0].max, xpRetirada, xpDerrota };
  });
  assert.equal(teste.xpRetirada, 250);
  assert.equal(teste.xpDerrota, 226);
  assert.ok(teste.comRisco > teste.comum);
});

test("Astério abre duas fases, prepara um enxame e pode deixar uma essência persistente", async (t) => {
  const page = await abrir(t, { manual: true, save: {
    versao: 2, nome: "Eva", criado: 1, lv: 26, classe: "guerreiro", rankOficial: 5, segundoDespertar: 1000,
    sistema: { manifesto: true, capitulo: 4, sigilos: 35 },
  } });
  const teste = await page.evaluate(async () => {
    const { runtime } = await import("/src/runtime.js");
    const { s } = await import("/src/save.js");
    const { entrar, chamar } = await import("/src/dungeons.js");
    const { atualizarChefes } = await import("/src/bosses.js");
    const { extrairEssencia, evoluirEntidade, invocarEntidade } = await import("/src/reliquias.js");
    await entrar(5);
    runtime.onda = 3;
    chamar();
    const chefe = runtime.ms[0];
    chefe.nasce = 0;
    atualizarChefes(.1);
    chefe.vida = chefe.max * .59;
    atualizarChefes(.2);
    const reforços = runtime.ms.length - 1;
    const intermediaria = chefe.faseGuardião;
    chefe.vida = chefe.max * .26;
    atualizarChefes(1);
    const padrão = chefe.areas.length;
    chefe.vida = 0;
    window.avancarFrames(1);
    const achou = extrairEssencia("asterio", () => 0);
    const subiu = [1,2,3].every(() => evoluirEntidade("asterio"));
    const chamou = invocarEntidade("asterio");
    return {
      intermediaria, final: chefe.faseGuardião, reforços, padrão, achou, subiu, chamou,
      grau: s.sistema.entidades.asterio.grau,
      comandante: runtime.invocacoes[0].comandante,
    };
  });
  assert.deepEqual(teste, {
    intermediaria: 1, final: 2, reforços: 2, padrão: 4,
    achou: true, subiu: true, chamou: true, grau: 3, comandante: true,
  });
});

test("as seis sedes têm arte própria e caminho jogável até todos os postos", async (t) => {
  const page = await abrir(t, {
    viewport: { width: 1440, height: 960 },
    save: { nome: "Iara", versao: 2, classe: "guardiao", criado: 1, lv: 35, rankOficial: 4,
      cristaisMana: 50, tot: { f: 26 }, tutorial: 5,
      bag: [
        { id: "guarda", slot: "peito", modelo: "peito-guardiao-2", t: 2, up: 0 },
        { id: "ferro", slot: "arma", tipo: "espada", t: 0, up: 0 },
        { id: "pernas", slot: "pernas", t: 0, up: 0 },
      ], eq: { peito: "guarda", arma: "ferro", pernas: "pernas" } },
  });
  await page.evaluate(async () => {
    const { runtime } = await import("/src/runtime.js");
    Object.assign(runtime.h, { x:350, y:299 });
  });
  await botao(page,"E · Entrar na Associação").click();
  await page.waitForFunction(async ()=>(await import("/src/runtime.js")).runtime.local==="associacao");
  await page.evaluate(async () => {
    const { runtime } = await import("/src/runtime.js");
    Object.assign(runtime.h, { x:820, y:248 });
  });
  await botao(page,"E · Departamento de guildas").click();
  const sedes = [
    ["laminas","Pátio do Juramento"],["vigias","Arquivo das Trilhas"],["forja","Bastião dos Rebites"],
    ["meridiano","Observatório do Meridiano"],["veu","Claustro das Rotas Cegas"],["concordia","Câmara das Sete Mesas"],
  ];
  for (const [id,nome] of sedes) {
    await botao(page,"Visitar "+nome).click();
    await page.waitForFunction(async chave => {
      const { runtime } = await import("/src/runtime.js");
      return runtime.local === "sede" && runtime.arteCampo === "sede-"+chave;
    },id);
    const inspeção = await page.evaluate(async () => {
      const { runtime } = await import("/src/runtime.js");
      const { arteAmbienteAtual, pisoLivre } = await import("/src/ambientes.js");
      const { npcsDaArea } = await import("/src/npcs.js");
      const orig = [Math.round(runtime.h.x / 10)*10, Math.round(runtime.h.y / 10)*10];
      const vistos = new Set([orig.join(",")]);
      const pontos = [orig];
      for (let i=0;i<pontos.length;i++) {
        const [x,y] = pontos[i];
        for (const [dx,dy] of [[10,0],[-10,0],[0,10],[0,-10]]) {
          const novo = [x+dx,y+dy];
          const chave = novo.join(",");
          if (!vistos.has(chave) && pisoLivre(...novo)) {
            vistos.add(chave);
            pontos.push(novo);
          }
        }
      }
      const inacessíveis = npcsDaArea().filter(n=>!pisoLivre(n.x,n.y) ||
        !pontos.some(([x,y])=>Math.hypot(x-n.x,y-n.y)<34)).map(n=>n.n);
      const semRota = npcsDaArea().filter(n=>n.rota?.some(p=>!pisoLivre(...p))).map(n=>n.n);
      Object.assign(runtime.h,{x:600,y:479});
      return { art:arteAmbienteAtual()?.src?.split("/").at(-1), inacessíveis, semRota };
    });
    assert.deepEqual(inspeção, {art:"sede-"+id+".webp", inacessíveis:[], semRota:[]});
    await page.screenshot({path:`artifacts/ascensao51-${id}.png`,animations:"disabled"});
    await page.evaluate(async () => {
      const { runtime }=await import("/src/runtime.js");
      const { posiçãoEntrada }=await import("/src/sedes-guildas.js");
      const [x,y]=posiçãoEntrada(runtime.sedeGuilda);
      Object.assign(runtime.h,{x,y:y-14});
    });
    await botao(page,"E · Voltar à Associação").click();
    await page.waitForFunction(async ()=>(await import("/src/runtime.js")).runtime.local==="associacao");
    await botao(page,"E · Departamento de guildas").click();
  }
});

test("Auren certifica uma vitória de conta e retoma a rodada ao recarregar", async (t) => {
  const page = await browser.newPage();
  t.after(()=>page.close());
  const resposta = await page.request.post(url+"/api/register",
    {data:{email:"registro51@example.test",password:"Incursao-Limiar-5483"}});
  assert.equal(resposta.status(),201);
  await page.goto(url);
  await entrar(page);
  await page.getByLabel("Nome").fill("Liora");
  await page.getByLabel("Classe inicial").selectOption("guerreiro");
  await botao(page,"Começar aventura").click();
  await page.locator("#painel").waitFor({state:"hidden"});
  await page.evaluate(async()=> (await import("/src/interface.js")).abrir("avaliacao"));
  await botao(page,"Registrar caçador com Auren").click();
  await page.getByText("Provas de Auren por turnos",{exact:true}).click();
  await botao(page,"Incursão certificada E").click();
  await botao(page,"Usar técnica · 8 mana").click();
  const painel = page.locator(".registro-certificado");
  await painel.getByText(/mana 20\/28/).waitFor();
  await page.reload();
  await entrar(page);
  await page.evaluate(async()=> (await import("/src/interface.js")).abrir("avaliacao"));
  await painel.getByText(/mana 20\/28/).waitFor();
  await botao(page,"Usar técnica · 8 mana").click();
  await painel.getByText(/mana 12\/28/).waitFor();
  await botao(page,"Usar técnica · 8 mana").click();
  await painel.getByText(/Sentinela de Sal · vitória/).waitFor();
  const estado = await (await page.request.get(url+"/api/campaign")).json();
  assert.equal(estado.characters[0].registroOficial.cristais,42);
  assert.deepEqual(estado.characters[0].registroOficial.vitorias,[1,0,0,0,0,0,0]);
});

test("Fenda certificada usa o canvas e retoma a mesma instância ao recarregar", async (t) => {
  const page = await browser.newPage({viewport:{width:1440,height:900}});
  t.after(()=>page.close());
  const exceptions = [];
  page.on("pageerror",error=>exceptions.push(error.message));
  const resposta = await page.request.post(url+"/api/register",
    {data:{email:"mundo52@example.test",password:"Caçador-Tempo-5483"}});
  assert.equal(resposta.status(),201);
  await page.goto(url);
  await entrar(page);
  await page.getByLabel("Nome").fill("Dara");
  await page.getByLabel("Classe inicial").selectOption("arqueiro");
  await botao(page,"Começar aventura").click();
  await page.locator("#painel").waitFor({state:"hidden"});
  await page.evaluate(async()=> (await import("/src/interface.js")).abrir("avaliacao"));
  await botao(page,"Registrar caçador com Auren").click();
  await botao(page,"Fenda em tempo real · Rank E").click();
  await page.getByText("Fenda certificada",{exact:true}).waitFor();
  const id = await page.evaluate(async()=> (await import("/src/runtime.js")).runtime.mundo.id);
  await page.keyboard.down("w");
  await page.waitForFunction(async()=> (await import("/src/runtime.js")).runtime.mundo.y < 625);
  await page.keyboard.up("w");
  await botao(page,"Atacar · 1").click();
  await page.waitForFunction(async()=> (await import("/src/runtime.js")).runtime.mundo.event?.damage>0);
  await page.screenshot({path:"artifacts/ascensao52-fenda.png",animations:"disabled"});
  await page.reload();
  await entrar(page);
  await page.getByText("Fenda certificada",{exact:true}).waitFor();
  assert.equal(await page.evaluate(async()=> (await import("/src/runtime.js")).runtime.mundo.id),id);
  await botao(page,"Fugir").click();
  await page.locator(".registro-certificado").getByText(/Sentinela de Sal · retirada/).waitFor();
  const estado = await (await page.request.get(url+"/api/campaign")).json();
  assert.equal(estado.characters[0].registroOficial.cristais,0);
  assert.deepEqual(exceptions,[]);
});

test("Coleção de Veyr vende, equipa e preserva as peças importadas", async (t) => {
  const page = await abrir(t, {
    viewport: { width: 1440, height: 960 },
    save: {
      nome: "Íria", classe: "guerreiro", criado: 1, lv: 30, rankOficial: 4, cristaisMana: 500,
      bag: [{ id: "original", slot: "arma", t: 0, up: 3, armaTipo: "machado", modelo: "arma-guerreiro-1" }],
      eq: { arma: "original" },
    },
  });
  await page.locator("#topo").getByRole("button", { name: "Mercado", exact: true }).click();
  const dialogo = page.getByRole("dialog");
  await dialogo.getByRole("button", { name: "Coleção de Veyr", exact: true }).click();
  assert.equal(await dialogo.locator(".balcao .itens button").count(), 18);
  for (const nome of ["Aurora de Aço", "Couraça · Sentinela de Aço", "Elmo · Sentinela de Aço"]) {
    const produto = dialogo.locator(".balcao .itens button").filter({ hasText: nome });
    await produto.click();
    await botao(page, "Comprar por 90").click();
    await botao(page, "Confirmar compra").click();
  }
  await page.keyboard.press("Escape");
  await botao(page, "Mochila").click();
  for (const nome of ["Aurora de Aço", "Couraça · Sentinela de Aço", "Elmo · Sentinela de Aço"]) {
    await dialogo.getByRole("button", { name: nome, exact: true }).click();
    await botao(page,"Equipar").click();
  }
  const retrato = dialogo.locator("canvas.retrato");
  await retrato.waitFor();
  const auditoria = await page.evaluate(async () => {
    const { PECAS_VEYR, imagemVeyr } = await import("/src/colecao-veyr.js");
    const { folhaArsenal } = await import("/src/arsenal-art.js");
    const { PECAS } = await import("/src/arsenal.js");
    const { camadas } = await import("/src/equipment.js");
    const equipadas = camadas().filter(camada => camada.includes("-veyr-"));
    const tamanhos = [];
    for (const camada of equipadas) {
      const id = camada.slice(1);
      for (const pose of ["walk","slash"]) {
        await imagemVeyr(id,pose).pronta;
        const folha = folhaArsenal(camada,pose);
        tamanhos.push([folha.width,folha.height]);
      }
    }
    return { total:Object.keys(PECAS_VEYR).length, legado:PECAS["arma-guerreiro-1"].nome, tamanhos };
  });
  assert.deepEqual(auditoria,{
    total:108, legado:"Talhada do Desfiladeiro",
    tamanhos:[[576,256],[384,256],[576,256],[384,256],[1296,576],[864,576]],
  });
  await page.screenshot({path:"artifacts/colecao-veyr-equipada.png"});
  await page.reload();
  await entrar(page);
  const salvo = await ficha(page);
  assert.equal(salvo.cristaisMana,230);
  assert.equal(salvo.bag.find(i=>i.id==="original").up,3);
  for(const slot of ["arma","elmo","peito"]) {
    const peça = salvo.bag.find(i=>i.id===salvo.eq[slot]);
    assert.equal(peça.modelo,slot+"-veyr-guerreiro-1");
    assert.equal(peça.up,0);
  }
});

test("Aventura unificada usa a Fenda do menu e retoma a instância autenticada", async (t) => {
  const page = await browser.newPage({viewport:{width:1440,height:900}});
  t.after(()=>page.close());
  const errors = [];
  page.on("pageerror",error=>errors.push(error.message));
  const resposta = await page.request.post(url+"/api/register",
    {data:{email:"aventura53@example.test",password:"Aventura-Registro-5483"}});
  assert.equal(resposta.status(),201);
  await page.goto(url);
  await entrar(page);
  await page.getByLabel("Nome").fill("Dara");
  await page.getByLabel("Classe inicial").selectOption("arqueiro");
  await botao(page,"Começar aventura").click();
  await page.locator("#painel").waitFor({state:"hidden"});
  await page.evaluate(async()=> (await import("/src/interface.js")).abrir("avaliacao"));
  await page.getByText("Migrar para a aventura unificada",{exact:true}).click();
  await botao(page,"Ativar aventura oficial").click();
  await page.getByText("Registro oficial de Auren",{exact:true}).waitFor();
  assert.equal(await page.locator("#tutorial").count(),0);
  await page.keyboard.press("Escape");
  await page.evaluate(async()=> (await import("/src/interface.js")).abrir("portal"));
  await botao(page,"E · Cripta").click();
  const lerMundo = async()=> (await import("/src/runtime.js")).runtime.mundo;
  await page.locator("body.em-combate").waitFor();
  const anterior = await page.evaluate(lerMundo);
  await page.keyboard.down("w");
  try {
    await page.waitForFunction(async y=>(await import("/src/runtime.js")).runtime.mundo.y<y-40,anterior.y);
  } finally {
    await page.keyboard.up("w");
  }
  await botao(page,"Atacar · 1").click();
  await page.evaluate(async()=>{
    const {runtime} = await import("/src/runtime.js");
    const fim = Date.now()+5500;
    while (Date.now()<fim && !runtime.mundo?.impacts?.some(hit=>hit.damage>0))
      await new Promise(resolve=>setTimeout(resolve,30));
    if (!runtime.mundo?.impacts?.some(hit=>hit.damage>0)) throw Error("Flecha oficial não acertou o alvo");
  });
  await page.screenshot({path:"artifacts/ascensao53-cripta.png",animations:"disabled"});
  await page.reload();
  await entrar(page);
  await page.locator("body.em-combate").waitFor();
  assert.equal((await page.evaluate(lerMundo)).id,anterior.id);
  let atraso = 0;
  let requests = 0;
  await page.route("**/api/world",async route=>{
    requests++;
    if (atraso) await new Promise(resolve=>setTimeout(resolve,atraso));
    await route.continue();
  });
  const medir = async () => {
    const sessao = await page.context().newCDPSession(page);
    await sessao.send("Performance.enable");
    const métricas = async () => Object.fromEntries((await sessao.send("Performance.getMetrics")).metrics.map(m=>[m.name,m.value]));
    for (const latencia of [0,80,180]) {
      atraso = latencia;
      const início = requests;
      const antes = await métricas();
      const medida = await page.evaluate(()=>new Promise(resolve=>{
        let inicio, anterior;
        const tempos = [];
        const quadro = (agora)=>{
          inicio ??= agora;
          if (anterior !== undefined) tempos.push(agora-anterior);
          anterior = agora;
          if (agora-inicio<1500) return requestAnimationFrame(quadro);
          tempos.sort((a,b)=>a-b);
          resolve({p50:tempos[Math.floor(tempos.length*.5)],p95:tempos[Math.floor(tempos.length*.95)]});
        };
        requestAnimationFrame(quadro);
      }));
      const depois = await métricas();
      console.log("ascensao53-amostra",JSON.stringify({...medida,atraso:latencia,requests:requests-início,
        tarefaMs:Math.round((depois.TaskDuration-antes.TaskDuration)*1000),heapMiB:Math.round(depois.JSHeapUsedSize/1048576)}));
    }
    atraso = 0;
    await sessao.detach();
  };
  await page.keyboard.down("s");
  try {
    await medir();
  } finally {
    await page.keyboard.up("s");
  }
  const fugir = botao(page,"Fugir");
  if (await fugir.isVisible()) await fugir.click();
  await page.locator("body.em-combate").waitFor({state:"hidden"});
  const estado = await (await page.request.get(url+"/api/campaign")).json();
  assert.equal(estado.characters[0].registroOficial.migration,1);
  assert.equal(estado.characters[0].cristaisMana,0);
  await page.locator("#topo").getByRole("button",{name:"Fendas",exact:true}).click();
  await botao(page,"E · Cripta").click();
  await page.locator("body.em-combate").waitFor();
  await page.keyboard.down("w");
  try {
    await page.waitForFunction(async()=> (await import("/src/runtime.js")).runtime.mundo?.y<590);
  } finally {
    await page.keyboard.up("w");
  }
  const limite = Date.now()+24000;
  let combate = await page.evaluate(lerMundo);
  while (combate?.state==="active" && Date.now()<limite) {
    await page.keyboard.press(combate.cooldowns.onda>0 || combate.mana<16 ? "1" : "3");
    await new Promise(resolve=>setTimeout(resolve,200));
    combate = await page.evaluate(lerMundo);
  }
  assert.equal(combate?.state,"vitória");
  assert.equal(combate.loot.item.up,0);
  await page.keyboard.press("Tab");
  await page.keyboard.press("e");
  await page.locator("body.em-combate").waitFor({state:"hidden"});
  const final = await (await page.request.get(url+"/api/campaign")).json();
  assert.equal(final.characters[0].cristaisMana,42);
  assert.equal(final.characters[0].bag[0].id,combate.loot.item.id);
  await botao(page,"Forja").click();
  const receita = final.characters[0].registroOficial.planosForja[combate.loot.item.id];
  const forjar = page.getByRole("button", { name: new RegExp(`Melhorar .* por ${receita.cristaisMana} Cristais de Mana`) });
  await forjar.waitFor();
  if (receita.cristaisMana <= final.characters[0].cristaisMana) {
    await forjar.click();
    await page.getByText("+1 → +2", { exact: false }).waitFor();
  } else {
    assert.equal(await forjar.isDisabled(),true);
  }
  const aprimorado = await (await page.request.get(url+"/api/campaign")).json();
  const pagou = receita.cristaisMana <= final.characters[0].cristaisMana;
  assert.equal(aprimorado.characters[0].cristaisMana,42-(pagou ? receita.cristaisMana : 0));
  assert.equal(aprimorado.characters[0].bag[0].up,Number(pagou));
  assert.deepEqual(errors,[]);
});

test("Expedição oficial entrega o veio de mana uma vez pelo HUD", async (t) => {
  const page = await browser.newPage({viewport:{width:1366,height:768}});
  t.after(()=>page.close());
  const register = await page.request.post(url+"/api/register", {
    data:{email:"minera53@example.test",password:"Expedicao-Registro-5483"},
  });
  assert.equal(register.status(),201);
  await page.goto(url);
  await entrar(page);
  await page.getByLabel("Nome").fill("Taris");
  await page.getByLabel("Classe inicial").selectOption("arqueiro");
  await botao(page,"Começar aventura").click();
  await page.locator("#painel").waitFor({state:"hidden"});
  await page.evaluate(async()=> (await import("/src/interface.js")).abrir("avaliacao"));
  await page.getByText("Migrar para a aventura unificada",{exact:true}).click();
  await botao(page,"Ativar aventura oficial").click();
  await page.getByText("Registro oficial de Auren",{exact:true}).waitFor();
  await page.keyboard.press("Escape");
  await page.locator("#topo").getByRole("button",{name:"Expedições",exact:true}).click();
  await botao(page,"Bosque Sombrio").click();
  await botao(page,"Explorar Bosque Sombrio").click();
  const snap = async()=> (await page.evaluate(async()=> (await import("/src/runtime.js")).runtime.mundo));
  await page.locator("body.em-combate").waitFor();
  const aguardarEstado = async (condição) => {
    const prazo = Date.now()+12000;
    do {
      const estado = await snap();
      if (estado && condição(estado)) return estado;
      await new Promise(resolve=>setTimeout(resolve,100));
    } while (Date.now()<prazo);
    assert.fail("Estado de expedição não atingido");
  };
  const andar = async (tecla, eixo, limite) => {
    await page.keyboard.down(tecla);
    try {
      await aguardarEstado(estado=>estado[eixo]<=limite);
    } finally {
      await page.keyboard.up(tecla);
    }
  };
  await andar("a","x",530);
  await andar("w","y",505);
  const prazo = Date.now()+24000;
  let luta = await snap();
  while (luta.enemies.some(m=>Math.hypot(m.x-luta.x,m.y-luta.y)<215) && Date.now()<prazo) {
    await page.keyboard.press(!luta.cooldowns.onda && luta.mana>=16 ? "3" : "1");
    await new Promise(resolve=>setTimeout(resolve,160));
    luta = await snap();
  }
  assert.equal(luta.state,"active");
  await page.keyboard.press("e");
  const coleta = await aguardarEstado(estado=>estado.event?.action==="gathered");
  const campanha = await (await page.request.get(url+"/api/campaign")).json();
  assert.equal(coleta.event.name,"Veio de mana");
  assert.equal(campanha.characters[0].materiais.mana,2,JSON.stringify(campanha.characters[0].exploracao));
  assert.equal(campanha.characters[0].cristaisMana,9);
});

test("Grupo oficial sincroniza dois navegadores autenticados e retoma a mesma Fenda", async (t)=>{
  const líder = await browser.newPage({viewport:{width:1440,height:900}});
  const membro = await browser.newPage({viewport:{width:1440,height:900}});
  t.after(()=>Promise.all([líder.close(),membro.close()]));
  const erros = [];
  async function criar(page,nome,classe,email) {
    page.on("pageerror",error=>erros.push(error.message));
    assert.equal((await page.request.post(url+"/api/register",
      {data:{email,password:"Grupo-Veyr-953"}})).status(),201);
    await page.goto(url);
    await entrar(page);
    await page.getByLabel("Nome").fill(nome);
    await page.getByLabel("Classe inicial").selectOption(classe);
    await botao(page,"Começar aventura").click();
    await page.locator("#painel").waitFor({state:"hidden"});
    await page.evaluate(async()=> (await import("/src/interface.js")).abrir("avaliacao"));
    await page.getByText("Migrar para a aventura unificada",{exact:true}).click();
    await botao(page,"Ativar aventura oficial").click();
    await page.getByText("Registro oficial de Auren",{exact:true}).waitFor();
    await page.keyboard.press("Escape");
    await page.locator("#topo").getByRole("button",{name:"Grupo",exact:true}).click();
  }
  await Promise.all([criar(líder,"Talia","guerreiro","talia@example.test"),
                     criar(membro,"Nilo","clerigo","nilo@example.test")]);
  await botao(líder,"Criar grupo oficial").click();
  await botao(líder,"Gerar código de convite").click();
  const convite = líder.getByText(/Convite válido por dez minutos/);
  await convite.waitFor();
  const código = (await convite.innerText()).split(" · ").at(-1);
  await membro.getByLabel("Código de convite").fill(código);
  await botao(membro,"Aceitar convite").click();
  await membro.getByText("2 de 5 caçadores",{exact:true}).waitFor();
  await líder.getByText("2 de 5 caçadores",{exact:true}).waitFor();
  await líder.getByLabel("Entrar em grupo pelo próximo portal").check();
  await líder.keyboard.press("Escape");
  await botao(líder,"Fendas").click();
  await botao(líder,"E · Cripta").click();
  const ler = async()=> (await import("/src/runtime.js")).runtime.mundo;
  await Promise.all([líder.locator("body.em-combate").waitFor(),membro.locator("body.em-combate").waitFor()]);
  const mundo = await líder.evaluate(ler);
  assert.equal((await membro.evaluate(ler)).id,mundo.id);
  const posição = mundo.party[0].x;
  let atraso = 80;
  await membro.route("**/api/world",async rota=>{
    await new Promise(resolver=>setTimeout(resolver,atraso));
    await rota.continue();
  });
  await membro.keyboard.down("d");
  try {
    await líder.waitForFunction(async x=>(await import("/src/runtime.js")).runtime.mundo?.party?.[0]?.x>x+25,posição);
  } finally {
    await membro.keyboard.up("d");
  }
  atraso = 180;
  await membro.reload();
  await entrar(membro);
  await membro.locator("body.em-combate").waitFor();
  assert.equal((await membro.evaluate(ler)).id,mundo.id);
  await botao(líder,"Fugir").click();
  await líder.waitForFunction(async()=> !(await import("/src/runtime.js")).runtime.mundo);
  const resposta = await membro.request.post(url+"/api/world",{data:{action:"resume",slot:0}});
  assert.equal((await resposta.json()).world?.state,"active");
  await botao(membro,"Fugir").click();
  await membro.waitForFunction(async()=> !(await import("/src/runtime.js")).runtime.mundo);
  assert.deepEqual(erros,[]);
});
