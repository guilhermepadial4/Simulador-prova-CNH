// Tipos e rótulos sem dados: seguros para importar em componentes de cliente.

export type Dificuldade = "facil" | "intermediario" | "dificil";

export interface Questao {
  id: string;
  parte: 1 | 2;
  modulo: number;
  modulo_nome: string;
  numero: number;
  dificuldade: Dificuldade;
  enunciado: string;
  placa: string | null;
  correta: string;
  comentario: string;
  incorretas: string[];
}

export const ROTULO_DIFICULDADE: Record<Dificuldade, string> = {
  facil: "Fácil",
  intermediario: "Intermediário",
  dificil: "Difícil",
};

