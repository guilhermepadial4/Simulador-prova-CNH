import dados from "@/data/questoes.json";
import type { Questao } from "@/lib/tipos";
export type { Questao, Dificuldade } from "@/lib/tipos";
export { ROTULO_DIFICULDADE } from "@/lib/tipos";

export interface Modulo {
  numero: number;
  nome: string;
  slug: string;
  descricao: string;
  total: number;
  ids: string[];
}

const QUESTOES = dados as Questao[];

const DESCRICOES: Record<number, { slug: string; descricao: string }> = {
  1: { slug: "placas-cores-caminhos", descricao: "Sinalização, placas, preferência e circulação" },
  2: { slug: "escolhas-consequencias", descricao: "Infrações, penalidades e documentos" },
  3: { slug: "direcao-seguranca", descricao: "Direção defensiva e condução segura" },
  4: { slug: "cuidar-agir-preservar", descricao: "Primeiros socorros, meio ambiente e mecânica" },
};


export function todasQuestoes(): Questao[] {
  return QUESTOES;
}

export function modulos(): Modulo[] {
  const mapa = new Map<number, Modulo>();
  for (const q of QUESTOES) {
    let m = mapa.get(q.modulo);
    if (!m) {
      const d = DESCRICOES[q.modulo];
      m = { numero: q.modulo, nome: q.modulo_nome, slug: d.slug, descricao: d.descricao, total: 0, ids: [] };
      mapa.set(q.modulo, m);
    }
    m.total++;
    m.ids.push(q.id);
  }
  return [...mapa.values()].sort((a, b) => a.numero - b.numero);
}

export function moduloPorSlug(slug: string): Modulo | undefined {
  return modulos().find((m) => m.slug === slug);
}

export function questoesDoModulo(numero: number): Questao[] {
  return QUESTOES.filter((q) => q.modulo === numero);
}
