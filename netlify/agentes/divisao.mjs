import { sorteio } from "./util.mjs";
export function gerar(nivel) { // sempre exata
  const m = { facil: 5, medio: 10, dificil: 25 }[nivel], d = sorteio(2, m), q = sorteio(2, m);
  return [`${d * q} ÷ ${d}`, q];
}
