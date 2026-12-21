import { todasQuestoes, type Questao } from "@/lib/questoes";
import placas from "@/data/placas.json";

import { TOTAL_QUESTOES } from "@/lib/regras";

const COM_FIGURA = new Set(Object.keys(placas));

/** Questões de placa sem figura ficam fora do simulado (algumas dizem "a placa acima"). */
function elegivel(q: Questao) {
  if (!q.placa) return true;
  return q.placa.split(/\s+e\s+/).every((c) => COM_FIGURA.has(c.trim()));
}

const POOL = todasQuestoes().filter(elegivel);

/** Ids que podem aparecer sem prejuízo (placas com figura). */
export function idsElegiveis(): string[] {
  return POOL.map((q) => q.id);
}

function normalizar(t: string) {
  return t.toLowerCase().replace(/[^a-z0-9à-ú]+/g, " ").trim();
}

/** Sorteia 30 questões, sem dois enunciados iguais na mesma prova. */
export function sortearSimulado(n = TOTAL_QUESTOES): Questao[] {
  const escolhidas: Questao[] = [];
  const vistos = new Set<string>();
  const usados = new Set<number>();
  while (escolhidas.length < n && usados.size < POOL.length) {
    const i = Math.floor(Math.random() * POOL.length);
    if (usados.has(i)) continue;
    usados.add(i);
    const chave = normalizar(POOL[i].enunciado);
    if (vistos.has(chave)) continue;
    vistos.add(chave);
    escolhidas.push(POOL[i]);
  }
  return escolhidas;
}
