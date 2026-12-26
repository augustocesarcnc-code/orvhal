export const REQ = [
    [1, 0, 0, 0, 0],
    [6, 60, 3, 0, 2],
    [12, 220, 10, 1, 3],
    [20, 600, 25, 3, 5],
    [30, 1400, 50, 5, 8],
    [45, 3500, 100, 8, 12],
    [65, 8000, 200, 10, 20],
  ],
  REQN = [
    "Nível",
    "Abates",
    "Fendas fechadas",
    "Maior forja",
    "Fendas do rank anterior",
  ];

export const feitosDoRegistro = (s, i) => [
  s.lv,
  s.tot.k,
  s.tot.f,
  Math.max(0, ...s.bag.map((x) => x.up || 0)),
  i ? s.tot.por[i - 1] || 0 : 0,
];

export const rankElegivel = (s) => {
  let r = 0;
  while (
    r < 6 &&
    feitosDoRegistro(s, r + 1).every((v, j) => v >= REQ[r + 1][j])
  )
    r++;
  return r;
};
