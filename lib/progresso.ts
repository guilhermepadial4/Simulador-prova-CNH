"use client";

// Progresso salvo no navegador (localStorage). Na fase 2 isto vira Neon + login.

export interface Registro {
  acertos: number;
  erros: number;
  ultima: number; // timestamp
  ultimoAcerto: boolean;
}

export type Progresso = Record<string, Registro>;

const CHAVE = "simulador-cnh:progresso:v1";

export function lerProgresso(): Progresso {
  try {
    const bruto = localStorage.getItem(CHAVE);
    return bruto ? (JSON.parse(bruto) as Progresso) : {};
  } catch {
    return {};
  }
}

export function registrarResposta(id: string, acertou: boolean): Progresso {
  const p = lerProgresso();
  const r = p[id] ?? { acertos: 0, erros: 0, ultima: 0, ultimoAcerto: false };
  if (acertou) r.acertos++;
  else r.erros++;
  r.ultima = Date.now();
  r.ultimoAcerto = acertou;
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
