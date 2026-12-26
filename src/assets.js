const SRC = [
  "corpo_walk",
  "cabeca_walk",
  "calca_walk",
  "peito_walk",
  "elmo_walk",
  "botas_walk",
  "esq_walk",
  "caveira_walk",
  "pernas_walk",
  "cabelo_walk",
  "cab0_walk",
  "cab1_walk",
  "cab2_walk",
  "cab3_walk",
  "orc_walk",
  "goblin_walk",
  "wolf_walk",
  "minotaur_walk",
  "troll_walk",
  "vampire_walk",
  "zombie_walk",
  "camisa_walk",
  "corpo_slash",
  "cabeca_slash",
  "calca_slash",
  "peito_slash",
  "elmo_slash",
  "botas_slash",
  "esq_slash",
  "caveira_slash",
  "pernas_slash",
  "cabelo_slash",
  "cab0_slash",
  "cab1_slash",
  "cab2_slash",
  "cab3_slash",
  "orc_slash",
  "goblin_slash",
  "wolf_slash",
  "minotaur_slash",
  "troll_slash",
  "vampire_slash",
  "zombie_slash",
  "camisa_slash",
  "escudo_walk",
  "escudobg_walk",
  "escudo_slash",
  "escudobg_slash",
  "ironfg_walk",
  "ironfg_slash",
  "ironbg_walk",
  "ironbg_slash",
  "steelfg_walk",
  "steelfg_slash",
  "steelbg_walk",
  "steelbg_slash",
  "goldfg_walk",
  "goldfg_slash",
  "goldbg_walk",
  "goldbg_slash",
];
const IMG = {};

const carregamento = SRC.map((k) => {
  const imagem = new Image();
  IMG[k] = imagem;
  return new Promise((resolve, reject) => {
    imagem.addEventListener("load", resolve, { once: true });
    imagem.addEventListener(
      "error",
      () => reject(new Error("Sprite ausente: " + k)),
      { once: true },
    );
    imagem.src = new URL(
      "../assets/sprites/" + k + ".png",
      import.meta.url,
    ).href;
  });
});

const TOM = ["#a8765a", null, "#ffc93c", "#b47cff", "#6fe8ff"];

const spritesProntos = Promise.all(carregamento).then(() => {
  for (const p of [
    "elmo",
    "peito",
    "botas",
    "pernas",
    "esq",
    "caveira",
    "escudo",
    "escudobg",
  ])
    for (const a of ["walk", "slash"]) {
      const o = IMG[p + "_" + a],
        tingir = () =>
          TOM.forEach((cor, n) => {
            const c = document.createElement("canvas");
            c.width = o.width;
            c.height = o.height;
            const x = c.getContext("2d");
            x.drawImage(o, 0, 0);
            if (cor) {
              x.globalCompositeOperation = "multiply";
              x.fillStyle = cor;
              x.fillRect(0, 0, c.width, c.height);
              x.globalCompositeOperation = "destination-in";
              x.drawImage(o, 0, 0);
            }
            IMG[p + n + "_" + a] = c;
          });
      tingir();
    }
});

const esp = (n, g) =>
  [
    "iron" + g,
    "steel" + g,
    "gold" + g,
    "steel" + g + "|#b47cff",
    "steel" + g + "|#6fe8ff",
  ][n];

function tinta(nome) {
  if (IMG[nome]) return IMG[nome];
  const m = nome.match(/^(.*)\|(#\w+)(_\w+)$/);
  if (!m) return;
  const o = IMG[m[1] + m[3]];
  if (!o || !o.width || o.complete === false) return;
  const c = document.createElement("canvas");
  c.width = o.width;
  c.height = o.height;
  const x = c.getContext("2d"),
    f = (op, cor) => {
      x.globalCompositeOperation = op;
      x.fillStyle = cor;
      x.fillRect(0, 0, c.width, c.height);
    };
  x.drawImage(o, 0, 0);
  f("saturation", "#888");
  f("screen", "#555");
  f("multiply", m[2]);
  x.globalCompositeOperation = "destination-in";
  x.drawImage(o, 0, 0);
  return (IMG[nome] = c);
}
export { spritesProntos, TOM, esp, tinta };
