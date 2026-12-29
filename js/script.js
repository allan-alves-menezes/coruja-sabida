const $ = s => document.querySelector(s);
const sorteio = (a, b) => a + Math.floor(Math.random() * (b - a + 1));
const embaralhar = v => v.map(x => [Math.random(), x]).sort((a, b) => a[0] - b[0]).map(x => x[1]);

/* navegação por #endereço: funciona no GitHub Pages sem configurar rotas */
function navegar() {
  const alvo = document.getElementById(location.hash.slice(1)) || $("#inicio");
  document.querySelectorAll("section").forEach(s => s.hidden = s !== alvo);
  scrollTo(0, 0);
}
addEventListener("hashchange", navegar); navegar();

/* motor de perguntas: cada item é [pergunta, certa, errada, errada] */
function jogar(nome, proxima, final) {
  const area = $(`[data-jogo=${nome}]`); let n = 0, pontos = 0;
  function mostrar() {
    const item = proxima(n);
    if (!item) {
      area.innerHTML = `<p class="pergunta">${final(pontos)}</p><button>Jogar de novo</button>`;
      area.querySelector("button").onclick = () => { n = pontos = 0; mostrar(); };
      return;
    }
    const [pergunta, certa, ...erradas] = item;
    area.innerHTML = `<p class="pergunta">${pergunta}</p><div class="opcoes"></div><p class="retorno" role="status"></p>`;
    embaralhar([certa, ...erradas]).forEach(op => {
      const b = document.createElement("button");
      b.textContent = op;
      b.onclick = () => {
        area.querySelectorAll("button").forEach(x => x.disabled = true);
        const ok = op === certa, r = area.querySelector(".retorno");
        if (ok) pontos++;
        r.className = "retorno " + (ok ? "ok" : "no");
        r.textContent = ok ? "🎉 Muito bem!" : `🧡 Quase! Era ${certa}.`;
        setTimeout(() => { n++; mostrar(); }, ok ? 1500 : 3000);
      };
      area.querySelector(".opcoes").append(b);
    });
  }
  mostrar();
}
const QUIZ = [
  ["Quantos lados tem um triângulo?", "3", "4", "5"],
  ["Qual é a metade de 10?", "5", "2", "8"],
  ["Quantos minutos tem 1 hora?", "60", "30", "100"],
  ["Qual número é par?", "8", "7", "11"],
  ["Quanto é o dobro de 6?", "12", "8", "16"]];
jogar("quiz", n => QUIZ[n], p => `Você acertou ${p} de ${QUIZ.length}! 🌟`);

let atual; // o desafio só termina com 10 acertos
let estrelas = 0;
function desafio() {
  const area = $("[data-jogo=desafio]"), a = sorteio(1, 10), b = sorteio(1, 10), r = a + b;
  area.innerHTML = `<p>${"⭐".repeat(estrelas)} ${estrelas}/10</p>`;
  if (estrelas === 10) { area.innerHTML += `<p class="pergunta">🏆 Você conseguiu!</p><button>De novo</button>`; area.querySelector("button").onclick = () => { estrelas = 0; desafio(); }; return; }
  area.innerHTML += `<p class="pergunta">${a} + ${b}</p><div class="opcoes"></div><p class="retorno" role="status"></p>`;
  embaralhar([r, r + 1, r - 1]).forEach(v => {
    const botao = document.createElement("button"); botao.textContent = v;
    botao.onclick = () => {
      if (v === r) { estrelas++; desafio(); }
      else { const m = area.querySelector(".retorno"); m.className = "retorno no"; m.textContent = "Tente de novo, você consegue!"; }
    };
    area.querySelector(".opcoes").append(botao);
  });
}
desafio();

const HISTORIA = [
  ["🦉 Nina foi à feira com 3 maçãs e ganhou mais 2. Com quantas ficou?", "5", "4", "6"],
  ["🍎 Ela dividiu 4 maçãs igualmente entre 2 amigos. Quantas cada um ganhou?", "2", "1", "4"],
  ["🧺 No caminho, encheu 3 cestas com 2 flores cada. Quantas flores?", "6", "5", "8"]];
jogar("historia", n => HISTORIA[n], () => "Fim! Nina agradece a sua ajuda. 💜");

/* colorir */
let cor = "#ff6f91";
["#ff6f91", "#ffb347", "#ffe566", "#7ed957", "#5bc0ff", "#9b72e8", "#a9744f", "#ffffff"].forEach((c, i) => {
  const b = document.createElement("button");
  b.style.background = c; b.setAttribute("aria-label", "Cor " + ["rosa", "laranja", "amarelo", "verde", "azul", "roxo", "marrom", "branco"][i]);
  b.setAttribute("aria-pressed", c === cor);
  b.onclick = () => { cor = c; document.querySelectorAll("#cores button").forEach(x => x.setAttribute("aria-pressed", x === b)); };
  $("#cores").append(b);
});
document.querySelectorAll("#desenho *").forEach((f, i) => {
  f.setAttribute("aria-label", "Parte " + (i + 1) + " do desenho");
  f.onclick = () => f.style.fill = cor;
  f.onkeydown = e => { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); f.onclick(); } };
});
$("#limpar").onclick = () => document.querySelectorAll("#desenho *").forEach(f => f.style.fill = "");

/* fichas: subtração sem negativo e divisão exata */
function ficha() {
  const op = $("#fop").value, max = +$("#fmax").value, gab = $("#fgab").checked;
  let html = "<h3>Nome: ______________ Data: ___/___</h3>";
  for (let i = 1; i <= 12; i++) {
    let a = sorteio(1, max), b = sorteio(1, max), r;
    if (op === "+") r = a + b;
    if (op === "−") { [a, b] = [Math.max(a, b), Math.min(a, b)]; r = a - b; }
    if (op === "×") { a = sorteio(1, 10); b = sorteio(1, 10); r = a * b; }
    if (op === "÷") { b = sorteio(2, 10); r = sorteio(1, 10); a = b * r; }
    html += `<p>${i}) ${a} ${op} ${b} = ${gab ? r : "____"}</p>`;
  }
  $("#ficha").innerHTML = html;
  $("#fmax").disabled = op === "×" || op === "÷";
}
$("#gerar").onclick = ficha; $("#fop").onchange = ficha; $("#fmax").onchange = ficha; $("#fgab").onchange = ficha;
$("#imprimir").onclick = () => print(); ficha();

/* planejamento salvo no aparelho */
try { $("#plano").value = localStorage.getItem("plano") || ""; } catch (e) {}
$("#plano").oninput = e => { try { localStorage.setItem("plano", e.target.value); } catch (x) {} };
