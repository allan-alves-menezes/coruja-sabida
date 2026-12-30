// brilho no acerto e carinha triste no erro: observa a mensagem do jogo
(() => {
  const msg = document.getElementById("msg");
  const css = document.createElement("style");
  css.textContent = `#festa{position:fixed;inset:0;z-index:5;pointer-events:none;display:flex;align-items:center;justify-content:center;overflow:hidden}
#festa.brilho{background:radial-gradient(circle,#fffbe0 0,#b9f6a8cc 35%,transparent 70%);animation:clarao 1.4s ease-out forwards}
#festa span{position:absolute;font-size:2.4rem;animation:voar 1.3s ease-out forwards}
#festa b{font-size:6rem;animation:pulo .6s ease-out}
#festa.triste b{background:#ffd9a3;border-radius:50%;padding:0 20px;animation:balanco .9s ease-in-out}
@keyframes clarao{0%{opacity:0}20%{opacity:1}100%{opacity:0}}
@keyframes voar{from{transform:translate(0,0) scale(.2)}to{transform:translate(var(--x),var(--y)) scale(1.3) rotate(180deg);opacity:0}}
@keyframes pulo{from{transform:scale(0)}70%{transform:scale(1.3)}}
@keyframes balanco{25%{transform:rotate(-10deg)}75%{transform:rotate(10deg)}}
@media(prefers-reduced-motion:reduce){#festa,#festa *{animation:none!important}#festa span{display:none}}`;
  document.head.append(css);
  let fim;
  function efeito(certo) {
    document.getElementById("festa")?.remove();
    clearTimeout(fim);
    const f = document.createElement("div");
    f.id = "festa"; f.className = certo ? "brilho" : "triste"; f.setAttribute("aria-hidden", "true");
    f.innerHTML = `<b>${certo ? "🤩" : "😔"}</b>`;
    for (let i = 0; certo && i < 18; i++) {
      const s = document.createElement("span"), ang = i / 18 * 2 * Math.PI, r = 110 + (i % 3) * 60;
      s.textContent = ["✨", "⭐", "🌟"][i % 3];
      s.style.setProperty("--x", Math.cos(ang) * r + "px");
      s.style.setProperty("--y", Math.sin(ang) * r + "px");
      f.append(s);
    }
    document.body.append(f);
    fim = setTimeout(() => f.remove(), certo ? 1400 : 1800);
  }
  new MutationObserver(() => {
    if (msg.classList.contains("ok")) efeito(true);
    else if (msg.classList.contains("no") && msg.textContent.includes("Quase")) efeito(false);
  }).observe(msg, { childList: true });
})();
