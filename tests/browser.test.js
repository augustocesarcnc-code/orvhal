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
  await entrar(page);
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
  assert.equal((await ficha(page)).ouro, 135);
  await page.keyboard.press("Escape");
  await abrirJanela("Mercado");
  await botao(page, "Alquimista").click();
  await dialogo.getByRole("button", { name: /Poção de cura.*20 ouro/ }).click();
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
  assert.equal(x.ouro, 90);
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
      { tipo: "ouro" },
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
    await botao(page, "E · " + nome).waitFor({ timeout: 6500 });
    await page.keyboard.press("e");
  };
  const fechar = () => page.keyboard.press("Escape");
  await caminhar(290, 316);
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
  await page.waitForTimeout(1150);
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
      { x: runtime.h.x + 53, y: runtime.h.y, tipo: "ouro", v: 12, t: 1 },
    );
    document.activeElement.blur();
  });
  const item = botao(page, "Espada celestial +0 ×1");
  const ouro = botao(page, "Ouro ×12");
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
