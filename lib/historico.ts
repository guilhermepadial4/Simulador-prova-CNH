"use client";

import type { Questao } from "@/lib/tipos";

export interface AlternativaSim {
  texto: string;
  correta: boolean;
}

export interface ProvaEmAndamento {
  inicio: number; // timestamp
  questoes: Questao[];
  alternativas: AlternativaSim[][]; // embaralhadas uma vez, no início
  respostas: (number | null)[];
  atual: number;
}

export interface ResultadoSimulado {
  data: number;
  acertos: number;
  total: number;
  aprovado: boolean;
  duracaoMs: number;
  porModulo: Record<number, { acertos: number; total: number }>;
}

const CHAVE_PROVA = "simulador-cnh:prova:v1";
const CHAVE_HIST = "simulador-cnh:historico:v1";

function ler<T>(chave: string): T | null {
  try {
    const b = localStorage.getItem(chave);
    return b ? (JSON.parse(b) as T) : null;
  } catch {
    return null;
  }
}

function gravar(chave: string, valor: unknown) {
  try {
    if (valor === null) localStorage.removeItem(chave);
    else localStorage.setItem(chave, JSON.stringify(valor));
  } catch {
    /* sem armazenamento: segue em memória */
  }
}

export const lerProva = () => ler<ProvaEmAndamento>(CHAVE_PROVA);
export const salvarProva = (p: ProvaEmAndamento | null) => gravar(CHAVE_PROVA, p);

export const lerHistorico = () => ler<ResultadoSimulado[]>(CHAVE_HIST) ?? [];
export function adicionarHistorico(r: ResultadoSimulado) {
  gravar(CHAVE_HIST, [r, ...lerHistorico()].slice(0, 50));
}
