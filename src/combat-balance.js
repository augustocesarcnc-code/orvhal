// Base values for level 1, before equipment and allocated attributes.
export const PERFIL_BASE = {
  ataque: 12,
  multiplicadorAtaque: 1,
  reserva: 75,
  regeneracao: 5,
  cadencia: 0.0035,
};

export const PERFIS_CLASSE = {
  guerreiro: { ...PERFIL_BASE, multiplicadorAtaque: 1.2 },
  assassino: { ...PERFIL_BASE, ataque: 13, reserva: 70, cadencia: 0.0065 },
  guardiao: { ...PERFIL_BASE, reserva: 80 },
  mago: { ...PERFIL_BASE, ataque: 10, reserva: 110, regeneracao: 6 },
  arqueiro: { ...PERFIL_BASE, ataque: 13, reserva: 75 },
  clerigo: { ...PERFIL_BASE, ataque: 10, reserva: 95, regeneracao: 6 },
};
