// uma vez por dia apaga as salas vencidas
import { getStore } from "@netlify/blobs";
export const config = { schedule: "@daily" };
export default async () => {
  const loja = getStore({ name: "salas", consistency: "strong" });
  for (const { key } of (await loja.list()).blobs) {
    const sala = await loja.get(key, { type: "json" });
    if (sala && Date.now() - sala.criada > 6 * 3600 * 1000) await loja.delete(key);
  }
};
