// Até três personagens neste dispositivo. O primeiro usa a chave original.
export const TOTAL = 3;
export const VERSAO_SAVE = 2;
export const chaveDoSlot = (n) => (n ? `orvhal-cripta-${n + 1}` : "orvhal-cripta");
export function slotAtivo() {
  try {
    const n = Number(localStorage.getItem("orvhal-slot"));
    return Number.isInteger(n) && n >= 0 && n < TOTAL ? n : 0;
  } catch {
    return 0;
  }
}
export function escolherSlot(n) {
  try {
    localStorage.setItem("orvhal-slot", String(n));
    return true;
  } catch {
    return false;
  }
}
