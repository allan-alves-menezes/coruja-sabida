import { sorteio } from "./util.mjs";
export function gerar(nivel) {
  const m = { facil: 10, medio: 100, dificil: 1000 }[nivel], a = sorteio(1, m), b = sorteio(1, m);
  return [`${a} + ${b}`, a + b];
}
