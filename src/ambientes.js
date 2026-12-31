import { PLANTAS_GUILDA } from "./plantas-guildas.js";
import { pisoEntreMóveis } from "./sedes-guildas.js";
import { s } from "./save.js";
import { REFUGIOS, ILHAS, CAVERNAS } from "./primordiais-mapas.js";
import { campoPorArte } from "./territorios.js";
import { ctx } from "./canvas.js";
import { runtime } from "./runtime.js";

const W = 1200;
const H = 800;
const malhas = {
  associacao: {
    salas: [
      [292, 162, 898, 678],
      [532, 640, 670, 710],
    ],
    obstaculos: [[532, 165, 674, 307]],
    frente: [
      [
        306,
        [
          [532, 268],
          [548, 245],
          [651, 245],
          [673, 268],
          [660, 300],
          [600, 317],
          [546, 302],
        ],
      ],
    ],
    luzes: [[600, 241, 78, "#68edff35"]],
  },
  cidade: {
    salas: [
      [165, 272, 1035, 780],
      [92, 350, 1108, 610],
    ],
    obstaculos: [[539, 475, 661, 550]],
    frente: [
      [
        550,
        [
          [540, 493],
          [542, 477],
          [573, 459],
          [586, 434],
          [608, 432],
          [624, 454],
          [656, 473],
          [661, 500],
          [652, 529],
          [628, 548],
          [570, 547],
          [542, 530],
        ],
      ],
    ],
    luzes: [
      [425, 209],
      [777, 209],
      [150, 256],
      [1107, 220],
      [173, 714],
    ],
  },
  cripta: {
    salas: [
      [332, 622, 868, 750],
      [513, 730, 687, 790],
      [333, 192, 865, 640],
      [115, 360, 375, 439],
      [113, 343, 280, 450],
      [827, 360, 1080, 439],
      [918, 340, 1080, 451],
      [317, 153, 885, 290],
      [536, 121, 664, 178],
    ],
    obstaculos: [
      [143, 342, 233, 354],
      [971, 342, 1045, 355],
    ],
    frente: [
      [
        374,
        [
          [280, 210],
          [316, 210],
          [325, 243],
          [323, 360],
          [313, 374],
          [281, 374],
        ],
      ],
      [
        374,
        [
          [885, 221],
          [916, 215],
          [917, 375],
          [880, 375],
          [878, 258],
        ],
      ],
    ],
    luzes: [
      [356, 143],
      [846, 144],
      [138, 345],
      [1068, 343],
    ],
  },
  bosque: {
    salas: [
      [459, 493, 666, 784],
      [218, 291, 1015, 436],
      [486, 154, 693, 516],
      [126, 227, 340, 370],
      [830, 256, 1045, 409],
    ],
    obstaculos: [
      [397, 271, 453, 320],
      [702, 265, 807, 319],
    ],
    frente: [
      [
        340,
        [
          [123, 258],
          [133, 239],
          [147, 228],
          [165, 230],
          [170, 246],
          [149, 266],
        ],
      ],
    ],
    luzes: [],
  },
};

let ambienteChave = "cidade";
let imagemAtual;
const imagens = new Map();

export function carregarArte(chave) {
  if (!imagens.has(chave)) {
    const imagem = new Image();
    const promessa = new Promise((resolve, reject) => {
      imagem.onload = () => resolve(imagem);
      imagem.onerror = () =>
        reject(new Error("Falha ao carregar o cenário " + chave));
      imagem.src = new URL(
        "../assets/mundo/" + chave + ".webp",
        import.meta.url,
      );
    });
    imagens.set(chave, promessa);
    promessa.catch(() => imagens.delete(chave));
  }
  return imagens.get(chave);
}

export async function ativarAmbiente(chave) {
  const imagem = await carregarArte(chave);
  ambienteChave = chave;
  imagemAtual = imagem;
  for (const id of imagens.keys()) {
    if (id !== "cidade" && id !== chave) imagens.delete(id);
  }
}

function malha() {
  if (runtime.local === "cidade") return malhas.cidade;
  return PLANTAS_GUILDA[runtime.arteCampo] ?? malhas[runtime.arteCampo] ?? REFUGIOS[runtime.arteCampo] ?? ILHAS[runtime.arteCampo] ?? CAVERNAS[runtime.arteCampo] ?? campoPorArte(runtime.arteCampo);
}

function dentro([x1, y1, x2, y2], x, y) {
  return x >= x1 && x <= x2 && y >= y1 && y <= y2;
}

export function pisoLivre(x, y) {
  if (runtime.local === "sede" && runtime.sedeGuilda === "propria" && !pisoEntreMóveis(runtime.sedeGuilda,s.guildaFundada,x,y,runtime.salaSede)) return false;
  const mapa = malha();
  return mapa
    ? mapa.salas.some((a) => dentro(a, x, y)) &&
        !mapa.obstaculos.some((a) => dentro(a, x, y))
    : x >= 30 && x <= 1170 && y >= 120 && y <= 780;
}

export function moverNoPiso(entidade, dx, dy) {
  // Small substeps keep dashes and knockback from crossing a thin obstacle.
  const passos = Math.max(1, Math.ceil(Math.hypot(dx, dy) / 7));
  for (let i = 0; i < passos; i++) {
    if (pisoLivre(entidade.x + dx / passos, entidade.y))
      entidade.x += dx / passos;
    if (pisoLivre(entidade.x, entidade.y + dy / passos))
      entidade.y += dy / passos;
  }
}

export function arteAmbienteAtual() {
  const chave = runtime.local === "cidade" ? "cidade" : runtime.arteCampo;
  return imagemAtual && chave === ambienteChave && malha() ? imagemAtual : null;
}

export function pintarAmbiente() {
  const imagem = arteAmbienteAtual();
  if (!imagem) return false;
  ctx.imageSmoothingEnabled = true;
  ctx.drawImage(imagem, 0, 0, W, H);
  ctx.imageSmoothingEnabled = false;
  return true;
}

export function camadasFrente(entidades) {
  const mapa = malha();
  if (!mapa || !imagemAtual) return [];
  const camadas = [];
  for (const [base, pontos] of mapa.frente) {
    const xs = pontos.map((p) => p[0]);
    const ys = pontos.map((p) => p[1]);
    const x1 = Math.min(...xs),
      x2 = Math.max(...xs),
      y1 = Math.min(...ys);
    if (
      !entidades.some(
        (e) => e.y < base && e.y + 14 >= y1 && e.x + 28 >= x1 && e.x - 28 <= x2,
      )
    )
      continue;
    camadas.push({
      y: base,
      pintar() {
        ctx.save();
        ctx.beginPath();
        for (const [i, [x, py]] of pontos.entries()) {
          if (i === 0) ctx.moveTo(x, py);
          else ctx.lineTo(x, py);
        }
        ctx.closePath();
        ctx.clip();
        ctx.imageSmoothingEnabled = true;
        ctx.drawImage(imagemAtual, 0, 0, W, H);
        ctx.restore();
      },
    });
  }
  return camadas;
}

export function pintarPlanta(x, y, escala, destino = ctx) {
  const mapa = malha();
  if (!mapa) return;
  destino.fillStyle = "#516995";
  for (const [x1, y1, x2, y2] of mapa.salas) {
    destino.fillRect(
      x + x1 * escala,
      y + y1 * escala,
      (x2 - x1) * escala,
      (y2 - y1) * escala,
    );
  }
  destino.fillStyle = "#0f172a";
  for (const [x1, y1, x2, y2] of mapa.obstaculos) {
    destino.fillRect(
      x + x1 * escala,
      y + y1 * escala,
      (x2 - x1) * escala,
      (y2 - y1) * escala,
    );
  }
}

export function luzesDoMapa() {
  return malha()?.luzes ?? [];
}

let texturaBau;
export async function prepararBau() {
  texturaBau ??= await carregarArte("bau");
}

export function pintarBau(x, y, t) {
  if (!texturaBau) return;
  const largura = 38,
    altura = (largura * texturaBau.height) / texturaBau.width;
  ctx.save();
  ctx.imageSmoothingEnabled = true;
  ctx.fillStyle = "#03050a95";
  ctx.beginPath();
  ctx.ellipse(x, y, 20, 7, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.drawImage(texturaBau, x - largura / 2, y - altura, largura, altura);
  if (t) {
    ctx.fillStyle = `rgba(253,215,149,${0.45 + 0.4 * Math.sin(t / 400)})`;
    ctx.fillRect(x - 1, y - altura + 6, 3, 3);
  }
  ctx.restore();
}
