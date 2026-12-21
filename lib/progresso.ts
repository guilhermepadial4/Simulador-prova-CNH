"use client";

// Progresso salvo no navegador (localStorage). Na fase do login isto vai para o Neon.
//
// Revisão espaçada pelo método Leitner: cada questão fica numa "caixa" de 1 a 5.
// Acertou → sobe uma caixa e só volta depois de um intervalo maior.
// Errou → volta para a caixa 1 e reaparece logo.

export interface Registro {
  acertos: number;
  erros: number;
  ultima: number; // timestamp da última resposta
  ultimoAcerto: boolean;
  caixa: number; // 1..5
  proxima: number; // timestamp em que a questão volta para revisão
}

export type Progresso = Record<string, Registro>;

const MIN = 60 * 1000;
const DIA = 24 * 60 * MIN;

/** Quanto tempo cada caixa espera até a próxima revisão. */
export const INTERVALOS: Record<number, number> = {
  1: 10 * MIN, // errou: volta ainda hoje
  2: 1 * DIA,
  3: 3 * DIA,
  4: 7 * DIA,
  5: 16 * DIA,
};
export const CAIXA_MAX = 5;
export const ROTULO_CAIXA: Record<number, string> = {
  1: "Aprendendo",
  2: "1 dia",
  3: "3 dias",
  4: "1 semana",
  5: "Dominada",
};

const CHAVE = "simulador-cnh:progresso:v1";

/** Registros antigos (antes da revisão espaçada) não têm caixa: deduz da última resposta. */
function migrar(r: Partial<Registro>): Registro {
  const ultimoAcerto = !!r.ultimoAcerto;
  const caixa = r.caixa ?? (ultimoAcerto ? 2 : 1);
  const ultima = r.ultima ?? 0;
  return {
    acertos: r.acertos ?? 0,
    erros: r.erros ?? 0,
    ultima,
    ultimoAcerto,
    caixa,
    proxima: r.proxima ?? ultima + INTERVALOS[caixa],
  };
}

export function lerProgresso(): Progresso {
  try {
    const bruto = localStorage.getItem(CHAVE);
    if (!bruto) return {};
    const p = JSON.parse(bruto) as Record<string, Partial<Registro>>;
    const out: Progresso = {};
    for (const [id, r] of Object.entries(p)) out[id] = migrar(r);
    return out;
  } catch {
    return {};
  }
}

export function registrarResposta(id: string, acertou: boolean): Progresso {
  const p = lerProgresso();
  const agora = Date.now();
  const r = p[id] ?? { acertos: 0, erros: 0, ultima: 0, ultimoAcerto: false, caixa: 0, proxima: 0 };
  if (acertou) {
    r.acertos++;
    // primeira vez e acertou: já começa na caixa 2
    r.caixa = Math.min(CAIXA_MAX, Math.max(1, r.caixa) + 1);
  } else {
    r.erros++;
    r.caixa = 1;
  }
  r.ultima = agora;
  r.ultimoAcerto = acertou;
  r.proxima = agora + INTERVALOS[r.caixa];
  p[id] = r;
  try {
    localStorage.setItem(CHAVE, JSON.stringify(p));
  } catch {
    /* armazenamento indisponível: segue sem salvar */
  }
  return p;
}

export function zerarProgresso() {
  try {
    localStorage.removeItem(CHAVE);
  } catch {
    /* ignore */
  }
}

/** Resumo de um conjunto de ids: respondidas, dominadas (último acerto) e pendentes de revisão (último erro). */
export function resumo(p: Progresso, ids: string[]) {
  let respondidas = 0, dominadas = 0, revisar = 0;
  for (const id of ids) {
    const r = p[id];
    if (!r) continue;
    respondidas++;
    if (r.ultimoAcerto) dominadas++;
    else revisar++;
  }
  return { respondidas, dominadas, revisar, total: ids.length };
}

/** Ids que já venceram (hora de revisar), das caixas mais baixas para as mais altas. */
export function vencidas(p: Progresso, agora = Date.now()): string[] {
  return Object.entries(p)
    .filter(([, r]) => r.proxima <= agora)
    .sort(([, a], [, b]) => a.caixa - b.caixa || a.proxima - b.proxima)
    .map(([id]) => id);
}

/** Quantas questões em cada caixa. */
export function porCaixa(p: Progresso): Record<number, number> {
  const c: Record<number, number> = { 1: 0, 2: 0, 3: 0, 4: 0, 5: 0 };
  for (const r of Object.values(p)) c[r.caixa] = (c[r.caixa] ?? 0) + 1;
  return c;
}
