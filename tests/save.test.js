import assert from "node:assert/strict";
import test from "node:test";
import { abrirSave, migrar, VERSAO } from "../src/save.js";

test("importa os itens e slots da versão mais antiga sem duplicar peças", () => {
  const estado = migrar({
    nome: "Selene",
    lv: 7,
    ouro: 180,
    tem: { espada: true, armadura: true, botas: true, outro: true },
    eq: { espada: true, botas: true },
  });
  assert.equal(estado.versao, VERSAO);
  assert.equal(estado.criado, 1);
  assert.equal(estado.lv, 7);
  assert.equal(estado.cristaisMana, 180);
  assert.deepEqual(
    estado.bag.map((item) => item.slot),
    ["arma", "peito", "botas"],
  );
  assert.deepEqual(estado.eq, { arma: "legado-espada", botas: "legado-botas" });
  assert.deepEqual(migrar(estado), estado);
});

test("migrar Cristais de Mana é idempotente e um saldo atual zerado prevalece", () => {
  const migrado = migrar({ versao: 1, ouro: 42, materiais: { mana: 9, essencia: 6 } });
  assert.equal(migrado.cristaisMana, 42);
  assert.equal(migrado.materiais.mana, 9);
  assert.equal(migrado.materiais.essencia, 6);
  assert.equal("ouro" in migrado, false);
  assert.deepEqual(migrar(migrado), migrado);
  assert.equal(migrar({ ouro: 100, cristaisMana: 0 }).cristaisMana, 0);
});

test("mantém inventário, melhorias, gems, expedição e configurações válidas", () => {
  const item = { id: "espada", slot: "arma", t: 2, up: 4, g: ["rubi"] };
  const estado = migrar({
    bag: [item],
    eq: { arma: item.id },
    exp: { i: 2, fim: 123456 },
    tot: { k: 60, f: 3, por: { 0: 2 } },
    cfg: { mus: 0, part: 0 },
    hab: { 1: 3 },
  });
  assert.deepEqual(estado.bag, [item]);
  assert.equal(estado.eq.arma, item.id);
  assert.deepEqual(estado.exp, { i: 2, fim: 123456 });
  assert.equal(estado.hab[1], 3);
  assert.equal(estado.cfg.mus, 0);
  assert.equal(estado.cfg.part, 0);
  assert.equal(estado.tot.por[0], 2);
});

test("isola campos inválidos sem descartar progresso íntegro", () => {
  const estado = migrar({
    lv: 12,
    ouro: 0,
    classe: "inexistente",
    cfg: { sfx: 2 },
    bag: [
      null,
      { id: "a", slot: "arma", t: 8 },
      { id: "b", slot: "botas", t: 0, g: ["ruim", "rubi"] },
    ],
    eq: { arma: "b", botas: "b" },
    exp: { i: 100, fim: 0 },
  });
  assert.equal(estado.lv, 12);
  assert.equal(estado.cristaisMana, 0);
  assert.equal(estado.classe, null);
  assert.equal(estado.cfg.sfx, 1);
  assert.equal(estado.exp, null);
  assert.deepEqual(estado.eq, { botas: "b" });
  assert.deepEqual(estado.bag[0].g, ["rubi"]);
});

test("evita sobrescrever um save ilegível ou de versão futura", () => {
  for (const valor of ["{", JSON.stringify({ versao: VERSAO + 1 })]) {
    const save = abrirSave({ getItem: () => valor });
    assert.equal(save.gravavel, false);
    assert.match(save.aviso, /preservado/);
  }
  assert.equal(abrirSave({ getItem: () => null }).gravavel, true);
});

test("isola o estado novo do Sistema do rank, dos itens e dos atributos", () => {
  const dados = migrar({
    nome: "Líria",
    lv: 9,
    rankOficial: 2,
    pts: 6,
    bag: [{ id: "item", slot: "arma", t: 1, up: 15 }],
    sistema: {
      manifesto: true,
      capitulo: 3,
      sigilos: 8,
      ecos: 33,
      usos: [90, -1],
      titulos: ["limiar", "limiar", "inexistente"],
      titulo: "limiar",
      chaves: { dupla: 1, vigilia: -2 },
      prova: { tipo: "vigilia", prazo: 1000 },
    },
  });
  assert.equal(dados.rankOficial, 2);
  assert.equal(dados.lv, 9);
  assert.equal(dados.pts, 6);
  assert.equal(dados.bag[0].up, 15);
  assert.deepEqual(dados.sistema.usos.slice(0, 2), [50, 0]);
  assert.deepEqual(dados.sistema.titulos, ["limiar"]);
  assert.deepEqual(dados.sistema.chaves, { dupla: 1, vigilia: 0 });
  assert.equal(dados.sistema.prova.tipo, "vigilia");
});
