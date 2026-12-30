import { sorteio } from "./util.mjs";
export function gerar(nivel) { // nunca dá negativo
  const m = { facil: 10, medio: 100, dificil: 1000 }[nivel], x = sorteio(1, m), y = sorteio(1, m);
  return [`${Math.max(x, y)} − ${Math.min(x, y)}`, Math.abs(x - y)];
}
