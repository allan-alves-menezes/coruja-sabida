import { sorteio } from "./util.mjs";
export function gerar(nivel) {
  const m = { facil: 5, medio: 10, dificil: 25 }[nivel], a = sorteio(2, m), b = sorteio(2, m);
  return [`${a} × ${b}`, a * b];
}
