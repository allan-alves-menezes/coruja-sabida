
const sorteio=(min,max)=>min+Math.floor(Math.random()*(max-min+1));

// Cada agente é independente: tem seus limites e sua própria lógica.
const agenteSoma={limites:[10,100,1000],gerar(n){
  const m=this.limites[n],a=sorteio(1,m),b=sorteio(1,m);
  return {texto:`${a} + ${b}`,resposta:a+b};
}};
const agenteSubtracao={limites:[10,100,1000],gerar(n){ // nunca dá negativo
  const m=this.limites[n],x=sorteio(1,m),y=sorteio(1,m),a=Math.max(x,y),b=Math.min(x,y);
  return {texto:`${a} − ${b}`,resposta:a-b};
}};
const agenteMultiplicacao={limites:[5,10,25],gerar(n){
  const m=this.limites[n],a=sorteio(2,m),b=sorteio(2,m);
  return {texto:`${a} × ${b}`,resposta:a*b};
}};
const agenteDivisao={limites:[5,10,25],gerar(n){ // sempre exata
  const m=this.limites[n],d=sorteio(2,m),q=sorteio(2,m);
  return {texto:`${d*q} ÷ ${d}`,resposta:q};
}};
const agentes={soma:agenteSoma,subtracao:agenteSubtracao,multiplicacao:agenteMultiplicacao,divisao:agenteDivisao};

const $=id=>document.getElementById(id);
const CONQUISTAS=[
  ["primeiro","🎓 Primeiro Acerto",p=>p.a>=1],["a10","⭐ 10 Acertos",p=>p.a>=10],
  ["a50","🏅 50 Acertos",p=>p.a>=50],["a100","🏆 100 Acertos",p=>p.a>=100],
  ["s5","🚀 5 acertos seguidos",p=>p.seq>=5],["s10","💎 10 acertos seguidos",p=>p.seq>=10]];
const novo=(nome,membros=[])=>({nome,membros,a:0,e:0,seq:0,ganhas:[]});
let estado={modo:"individual",listas:{individual:[novo("Você")],grupo:[],time:[]},turno:{individual:0,grupo:0,time:0}};
// progresso e nomes ficam salvos só neste aparelho
try{const d=JSON.parse(localStorage.getItem("caderno2"));if(d&&d.listas&&d.listas.individual.length)estado=d;}catch(e){}
const salvar=()=>{try{localStorage.setItem("caderno2",JSON.stringify(estado));}catch(e){}};
let op="misto",agente,atual,respondida,espera,sumir;
const abertas={};
const lista=()=>estado.listas[estado.modo];
const daVez=()=>lista()[estado.turno[estado.modo]%lista().length];

function placar(p=daVez()){
  const m=estado.modo;
  $("a").textContent=p.a;$("e").textContent=p.e;$("s").textContent=p.seq;
  $("tabela").replaceChildren(...(m==="individual"?[]:lista()).map(j=>{
    const li=document.createElement("li");
    li.textContent=`${j.nome}: ✅ ${j.a}  🟠 ${j.e}  🏆 ${j.ganhas.length}`;
    if(j===p)li.className="vez";return li;}));
  $("dono").textContent=m==="individual"?"Conquistas":`Conquistas: ${p.nome}`;
  $("conquistas").innerHTML=CONQUISTAS.map(([id,nome])=>p.ganhas.includes(id)?`<li class="ganha">${nome}</li>`:`<li>🔒 ${nome.slice(nome.indexOf(" ")+1)}</li>`).join("");
}
function vez(){
  const p=daVez(),m=estado.modo;
  if(m==="individual")return "";
  if(m==="grupo")return `Vez de ${p.nome}`;
  const quem=p.membros[Math.floor(estado.turno.time/lista().length)%p.membros.length];
  return `Vez do time ${p.nome}${quem?": "+quem:""}`;
}
function mostrar(){
  clearTimeout(espera);
  if(op==="misto"){
    const outros=Object.keys(agentes).filter(k=>k!==agente);
    agente=outros[sorteio(0,outros.length-1)];
  }else agente=op;
  const chave=agente+$("nivel").value,antes=atual&&atual.texto;
  atual=op!=="misto"&&abertas[chave];
  while(!atual||atual.texto===antes&&!abertas[chave])atual=agentes[agente].gerar(+$("nivel").value);
  if(op!=="misto")abertas[chave]=atual;
  respondida=false;
  const [x,sinal,y]=atual.texto.split(" ");
  $("conta").innerHTML=`<span class="n1">${x}</span> <span class="sinal">${sinal}</span> <span class="n2">${y}</span>`;
  $("vez").textContent=vez();
  $("msg").textContent="";$("msg").className="";$("resp").value="";$("enviar").disabled=false;
  document.querySelectorAll("[data-op]").forEach(b=>b.setAttribute("aria-pressed",b.dataset.op===op));
  placar();
}
function conferir(p){
  const novas=CONQUISTAS.filter(([id,,vale])=>!p.ganhas.includes(id)&&vale(p));
  if(!novas.length)return;
  novas.forEach(c=>p.ganhas.push(c[0]));
  $("aviso").textContent=`Conquista desbloqueada${estado.modo==="individual"?"":" por "+p.nome}!\n`+novas.map(c=>c[1]).join("\n");
  $("aviso").hidden=false;clearTimeout(sumir);
  sumir=setTimeout(()=>{$("aviso").hidden=true;},3000);
}
function tela(montando){
  $("montar").hidden=!montando;$("jogo").hidden=montando;
  document.querySelectorAll("[data-modo]").forEach(b=>b.setAttribute("aria-pressed",b.dataset.modo===estado.modo));
  $("trocar").hidden=estado.modo==="individual";
  if(!montando){mostrar();return;}
  clearTimeout(espera);
  const time=estado.modo==="time";
  $("ajuda").textContent=time?"Um time por linha, assim: Leões: Ana, Beto (de 2 a 4 times)":"Um apelido por linha (de 2 a 8 jogadores)";
  $("nomes").value=lista().map(j=>time&&j.membros.length?`${j.nome}: ${j.membros.join(", ")}`:j.nome).join("\n")||(time?"Leões\nTigres":"Jogador 1\nJogador 2");
}
$("comecar").onclick=()=>{
  const time=estado.modo==="time";
  const linhas=$("nomes").value.split("\n").map(t=>t.trim()).filter(Boolean);
  if(linhas.length<2||linhas.length>(time?4:8)){$("ajuda").textContent=time?"Escreva de 2 a 4 times.":"Escreva de 2 a 8 apelidos.";return;}
  const antigos=lista();
  estado.listas[estado.modo]=linhas.map(l=>{
    const [nome,resto=""]=time?l.split(":"):[l];
    const membros=resto.split(",").map(t=>t.trim()).filter(Boolean);
    const velho=antigos.find(j=>j.nome===nome.trim().slice(0,16));
    return velho?{...velho,membros}:novo(nome.trim().slice(0,16),membros);
  });
  estado.turno[estado.modo]=0;salvar();tela(false);
};
document.querySelectorAll("[data-modo]").forEach(b=>b.onclick=()=>{
  if(respondida){estado.turno[estado.modo]++;respondida=false;}
  estado.modo=b.dataset.modo;salvar();tela(!lista().length);
});
document.querySelector("form").onsubmit=ev=>{
  ev.preventDefault();
  if(respondida)return;
  const t=$("resp").value.trim();
  if(!/^\d+$/.test(t)){$("msg").className="no";$("msg").textContent="Digite um número inteiro.";return;}
  respondida=true;delete abertas[agente+$("nivel").value];
  const p=daVez(),certo=Number(t)===atual.resposta;
  certo?p.a++:p.e++;p.seq=certo?p.seq+1:0;
  const elogios=["🎉 Uau! Você acertou!","🌟 Parabéns! Mandou muito bem!","🥳 Isso aí! Resposta certa!"];
  $("msg").className=certo?"ok":"no";
  $("msg").textContent=certo?elogios[sorteio(0,2)]:`🧡 Quase! A resposta certa é ${atual.resposta}. Vamos para a próxima!`;
  conferir(p);placar(p);salvar();
  $("enviar").disabled=true;$("resp").focus();
  espera=setTimeout(()=>{estado.turno[estado.modo]++;salvar();mostrar();},certo?1500:3500);
};
document.querySelectorAll("[data-op]").forEach(b=>b.onclick=()=>{
  if(respondida)estado.turno[estado.modo]++;
  op=b.dataset.op;mostrar();$("resp").focus();});
$("nivel").onchange=()=>{if(respondida)estado.turno[estado.modo]++;mostrar();};
$("trocar").onclick=()=>tela(true);
$("zerar").onclick=()=>{lista().forEach(p=>p.a=p.e=p.seq=0);salvar();placar();};
tela(!lista().length);
