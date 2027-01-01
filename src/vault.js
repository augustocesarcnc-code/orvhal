import { modoOficial, fichaOficial, açãoOficial } from "./aventura-oficial.js";
import { campanha, contaAtiva, moverNoBau } from "./campaign-account.js";
import { slotAtivo } from "./slots.js";
import { s, migrar, salvar } from "./save.js";
import { MATERIAIS, quantidade } from "./materiais.js";
import { nomeComForja, raridade } from "./items.js";
import { icone } from "./equipment.js";
import { el, bt } from "./dom.js";
import { runtime } from "./runtime.js";

const pilhas = { pocoes: "Poção de vitalidade", ...MATERIAIS };
const categorias = {
  todas: "Todas",
  arma: "Armas",
  armadura: "Armaduras",
  raro: "Raros",
  materiais: "Materiais e gemas",
  consumiveis: "Consumíveis",
};
const normal = (s) =>
  s
    .normalize("NFD")
    .replace(/\p{Diacritic}/gu, "")
    .toLowerCase();
let aba = "deposit",
  categoria = "todas",
  termo = "";

let baúOficial = "shared";
function cofreOficial(pai) {
  const escolha = el("select","",el("label","Baú ",pai));
  for(const [id,nome] of [["shared","Compartilhado"],["personal","Pessoal"]])
    el("option",nome,escolha).value = id;
  escolha.value = baúOficial;
  const lista = el("div","",pai);
  lista.className = "bau-lista";
  const listar = () => {
    lista.replaceChildren();
    const banco = baúOficial === "shared" ? campanha().certifiedVault : fichaOficial().reserva ?? [];
    for(const [itens,command,title] of [[s.bag,"deposit","Da mochila"],[banco,"withdraw","Do baú"]]) {
      el("h3",title,lista);
      for(const item of itens) {
        const dado = {slot:"arma",t:Math.min(item.tier,4),...item};
        const linha = el("article","",lista);
        linha.append(icone(dado));
        el("strong",nomeComForja(dado),linha);
        bt(command==="deposit" ? "Guardar" : "Retirar",
          ()=>void açãoOficial(command,{item:item.id,vault:baúOficial}),linha,
          command==="deposit" && Object.values(s.eq).includes(item.id));
      }
    }
    if (baúOficial !== "shared") return;
    for(const [key,rotulo] of Object.entries({pocao:"Poção de cura",...MATERIAIS})) {
      const saldo = fichaOficial().materiais?.[key] ?? 0;
      const estocado = campanha().certifiedMaterials?.[key] ?? 0;
      if (!saldo && !estocado) continue;
      const linha = el("article","",lista);
      el("strong",`${rotulo} · mochila ${saldo} · baú ${estocado}`,linha);
      bt("Guardar 1",()=>void açãoOficial("bankMaterial",{material:key}),linha,!saldo);
      bt("Retirar 1",()=>void açãoOficial("takeMaterial",{material:key}),linha,!estocado);
    }
  };
  escolha.onchange = () => { baúOficial=escolha.value; listar(); };
  listar();
}

export function telaBau(pai) {
  if (modoOficial()) return cofreOficial(pai);
  if (!contaAtiva()) {
    el(
      "p",
      "Entre na conta para usar o baú compartilhado entre seus caçadores.",
      pai,
    );
    return;
  }
  el(
    "p",
    "Compartilhado com os três personagens da conta. Desequipe a peça antes de guardar. Poções, materiais e gemas são empilhados.",
    pai,
  );
  const filtros = el("div", "", pai);
  filtros.className = "bau-filtros";
  const alternar = el("select", "", el("label", "Operação ", filtros));
  el("option", "Guardar no baú", alternar).value = "deposit";
  el("option", "Retirar do baú", alternar).value = "withdraw";
  alternar.value = aba;
  const grupo = el("select", "", el("label", "Categoria ", filtros));
  for (const [id, texto] of Object.entries(categorias))
    el("option", texto, grupo).value = id;
  grupo.value = categoria;
  const busca = el("input", "", el("label", "Buscar item ", filtros));
  busca.type = "search";
  busca.value = termo;
  const aviso = el("p", "", pai);
  aviso.setAttribute("role", "status");
  const lista = el("div", "", pai);
  lista.className = "bau-lista";

  function listar() {
    lista.replaceChildren();
    const guardar = aba === "deposit";
    const banco = campanha().vault;
    const equipamento = guardar ? s.bag : banco.items;
    const encontra = (nome) => normal(nome).includes(normal(termo.trim()));
    const mostrar = (nome, tipo, chave, qtd, dado) => {
      const linha = el("article", "", lista);
      if (dado) linha.append(icone(dado));
      el("strong", nome, linha);
      if (dado)
        el("small", raridade(dado)[0], linha).style.color = raridade(dado)[1];
      const numero =
        tipo === "stack"
          ? el("input", "", el("label", `Quantidade de ${nome} `, linha))
          : null;
      if (numero)
        Object.assign(numero, {
          type: "number",
          min: "1",
          max: String(qtd),
          value: "1",
          required: true,
        });
      const equipado = dado && guardar && Object.values(s.eq).includes(dado.id);
      bt(
        equipado ? "Equipado" : guardar ? "Guardar" : "Retirar",
        async () => {
          if (runtime.bauOcupado || (numero && !numero.reportValidity()))
            return;
          runtime.bauOcupado = true;
          pai.inert = true;
          try {
            salvar();
            const personagem = await moverNoBau(slotAtivo(), {
              direction: aba,
              kind: tipo,
              key: chave,
              quantity: Number(numero?.value ?? 1),
            });
            const bolsa = migrar(personagem);
            for (const campo of ["bag", "eq", "materiais", "gemas", "pocoes"])
              s[campo] = bolsa[campo];
            salvar();
            aviso.textContent = guardar ? "Item guardado." : "Item retirado.";
            listar();
          } catch (e) {
            aviso.textContent = e.message;
          } finally {
            runtime.bauOcupado = false;
            pai.inert = false;
          }
        },
        linha,
        Boolean(equipado),
      );
    };
    for (const dado of equipamento) {
      const nome = nomeComForja(dado);
      if (
        encontra(nome) &&
        (categoria === "todas" ||
          (categoria === "arma" && dado.slot === "arma") ||
          (categoria === "armadura" && dado.slot !== "arma") ||
          (categoria === "raro" && (dado.raridade ?? dado.t) >= 2))
      )
        mostrar(nome, "item", dado.id, 1, dado);
    }
    for (const [chave, nome] of Object.entries(pilhas)) {
      const qtd = guardar
        ? chave === "pocoes"
          ? s.pocoes
          : quantidade(chave)
        : (banco.stacks[chave] ?? 0);
      const id = chave === "pocoes" ? "consumiveis" : "materiais";
      if (qtd && encontra(nome) && (categoria === "todas" || categoria === id))
        mostrar(`${nome} · ${qtd}`, "stack", chave, qtd);
    }
    if (!lista.childElementCount)
      el("p", "Nenhum item nesta categoria.", lista);
  }
  alternar.onchange = () => {
    aba = alternar.value;
    listar();
  };
  grupo.onchange = () => {
    categoria = grupo.value;
    listar();
  };
  busca.oninput = () => {
    termo = busca.value;
    listar();
  };
  listar();
}
