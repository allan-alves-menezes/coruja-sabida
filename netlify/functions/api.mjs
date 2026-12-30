// Web API: salas online com link de convite (Netlify Functions + Blobs)
import { getStore } from "@netlify/blobs";
import { randomBytes } from "node:crypto";
import * as soma from "../agentes/soma.mjs";
import * as subtracao from "../agentes/subtracao.mjs";
import * as multiplicacao from "../agentes/multiplicacao.mjs";
import * as divisao from "../agentes/divisao.mjs";
import { sorteio } from "../agentes/util.mjs";

export const config = { path: ["/api/salas", "/api/salas/*"] };
const AGENTES = { soma, subtracao, multiplicacao, divisao };
const TIMES = ["Leões", "Tigres"];
const BICHOS = ["Panda", "Coruja", "Golfinho", "Raposa", "Koala", "Pinguim", "Girafa", "Tartaruga"];
const CORES = ["Azul", "Verde", "Lilás", "Dourado", "Laranja", "Rosa"];
const VALIDADE = 6 * 3600 * 1000;
const CORS = { "Access-Control-Allow-Origin": "*", "Access-Control-Allow-Headers": "content-type,x-token",
  "Access-Control-Allow-Methods": "GET,POST,OPTIONS", "Cache-Control": "no-store" };
const json = (dados, status = 200) => Response.json(dados, { status, headers: CORS });
class Erro extends Error { constructor(status, msg) { super(msg); this.status = status; } }

const marcador = () => ({ a: 0, e: 0, seq: 0, ganhas: [] });
function conquistas(p) {
  const regras = [["🎓 Primeiro Acerto", p.a >= 1], ["⭐ 10 Acertos", p.a >= 10], ["🏅 50 Acertos", p.a >= 50],
    ["🏆 100 Acertos", p.a >= 100], ["🚀 5 acertos seguidos", p.seq >= 5], ["💎 10 acertos seguidos", p.seq >= 10]];
  const novas = regras.filter(([n, vale]) => vale && !p.ganhas.includes(n)).map(([n]) => n);
  p.ganhas.push(...novas);
  return novas;
}
function entrarNa(sala, time) {
  const jogadores = Object.values(sala.jogadores);
  if (jogadores.length >= (sala.modo === "grupo" ? 8 : 16)) throw new Erro(409, "A sala está cheia");
  const usados = jogadores.map((j) => j.apelido);
  const livres = BICHOS.flatMap((b) => CORES.map((c) => `${b} ${c}`)).filter((n) => !usados.includes(n));
  const token = randomBytes(16).toString("base64url");
  sala.jogadores[token] = { apelido: livres[sorteio(0, livres.length - 1)], time, conta: null, ...marcador() };
  return token;
}
function placar(sala) {
  const linhas = sala.modo === "time"
    ? TIMES.map((nome) => ({ nome, ...sala.times[nome] }))
    : Object.values(sala.jogadores).map(({ apelido, a, e, seq, ganhas }) => ({ nome: apelido, a, e, seq, ganhas }));
  return { modo: sala.modo, placar: linhas, pessoas: Object.keys(sala.jogadores).length };
}
const loja = () => getStore({ name: "salas", consistency: "strong" });

// lê, altera e grava; se outra pessoa gravou no meio, tenta de novo
async function alterar(codigo, mudar) {
  for (let tentativa = 0; tentativa < 20; tentativa++) {
    const atual = await loja().getWithMetadata(codigo, { type: "json" });
    if (!atual || Date.now() - atual.data.criada > VALIDADE) throw new Erro(404, "Sala não encontrada");
    const resultado = mudar(atual.data);
    const { modified } = await loja().setJSON(codigo, atual.data, { onlyIfMatch: atual.etag });
    if (modified) return resultado;
    await new Promise((ok) => setTimeout(ok, sorteio(20, 150)));
  }
  throw new Erro(503, "Sala movimentada. Tente de novo.");
}
function jogador(sala, token) {
  if (!Object.hasOwn(sala.jogadores, token)) throw new Erro(403, "Entre na sala pelo convite");
  return sala.jogadores[token];
}

export default async (req) => {
  if (req.method === "OPTIONS") return new Response(null, { status: 204, headers: CORS });
  try {
    const url = new URL(req.url);
    const [codigo, acao] = url.pathname.split("/").slice(3);
    const token = req.headers.get("x-token") || "";
    const corpo = req.method === "POST" ? await req.json().catch(() => ({})) : {};
    const time = TIMES.includes(corpo.time) ? corpo.time : TIMES[0];

    if (req.method === "POST" && !codigo) {
      const sala = { modo: corpo.modo === "time" ? "time" : "grupo", criada: Date.now(), jogadores: {},
        times: Object.fromEntries(TIMES.map((t) => [t, marcador()])) };
      const novoToken = entrarNa(sala, time), novo = randomBytes(8).toString("base64url");
      await loja().setJSON(novo, sala, { onlyIfNew: true });
      return json({ codigo: novo, token: novoToken }, 201);
    }
    if (req.method === "GET" && codigo && !acao) {
      const sala = await loja().get(codigo, { type: "json" });
      if (!sala || Date.now() - sala.criada > VALIDADE) throw new Erro(404, "Sala não encontrada");
      return json(placar(sala));
    }
    if (req.method === "POST" && acao === "entrar")
      return json(await alterar(codigo, (s) => ({ codigo, token: entrarNa(s, time) })));
    if (req.method === "GET" && acao === "pergunta") {
      const nivel = ["facil", "medio", "dificil"].includes(url.searchParams.get("nivel")) ? url.searchParams.get("nivel") : "facil";
      const pedida = url.searchParams.get("operacao");
      return json(await alterar(codigo, (s) => {
        const j = jogador(s, token), nomes = Object.keys(AGENTES);
        const op = nomes.includes(pedida) ? pedida : nomes[sorteio(0, 3)];
        j.conta ??= AGENTES[op].gerar(nivel); // vale até ser respondida
        return { pergunta: j.conta[0], voce: j.apelido, time: j.time };
      }));
    }
    if (req.method === "POST" && acao === "resposta")
      return json(await alterar(codigo, (s) => {
        const j = jogador(s, token);
        if (!j.conta) throw new Erro(409, "Peça uma nova conta");
        const gabarito = j.conta[1], correta = corpo.resposta === gabarito;
        j.conta = null;
        const p = s.modo === "time" ? s.times[j.time] : j;
        correta ? p.a++ : p.e++;
        p.seq = correta ? p.seq + 1 : 0;
        const novas = conquistas(p);
        return { correta, resposta_correta: gabarito, novas, ...placar(s) };
      }));
    throw new Erro(404, "Rota não encontrada");
  } catch (e) {
    if (!(e instanceof Erro)) console.error(e);
    return json({ detail: e instanceof Erro ? e.message : "Erro no servidor" }, e.status || 500);
  }
};
