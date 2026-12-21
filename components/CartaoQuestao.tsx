"use client";

import { useEffect } from "react";
import { ROTULO_DIFICULDADE, type Questao } from "@/lib/tipos";
import Placa from "@/components/Placa";

export interface Alternativa {
  texto: string;
  correta: boolean;
}

const LETRAS = ["A", "B", "C", "D"];

export function embaralhar<T>(arr: T[]): T[] {
  const a = [...arr];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

export function montarAlternativas(q: Questao): Alternativa[] {
  return embaralhar([
    { texto: q.correta, correta: true },
    ...q.incorretas.map((t) => ({ texto: t, correta: false })),
  ]);
}

/** Questão com resposta imediata: marca, mostra certo/errado e o comentário oficial. */
export default function CartaoQuestao({
  questao,
  alternativas,
  escolhida,
  onResponder,
  onProxima,
  etiqueta,
}: {
  questao: Questao;
  alternativas: Alternativa[];
  escolhida: number | null;
  onResponder: (i: number) => void;
  onProxima: () => void;
  etiqueta?: React.ReactNode;
}) {
  const respondeu = escolhida !== null;

  // Atalhos: 1–4 / A–D respondem, Enter ou espaço avançam
  useEffect(() => {
    function onKey(e: KeyboardEvent) {
      if ((e.target as HTMLElement)?.tagName === "SELECT") return;
      const k = e.key.toUpperCase();
      const idx = "1234".includes(k) && k !== "" ? "1234".indexOf(k) : LETRAS.indexOf(k);
      if (!respondeu && idx >= 0 && idx < alternativas.length) onResponder(idx);
      else if (respondeu && (e.key === "Enter" || e.key === " ")) {
        e.preventDefault();
        onProxima();
      }
    }
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [respondeu, alternativas.length, onResponder, onProxima]);

  return (
    <article className="rounded-xl border border-gray-200 bg-white p-5 shadow-sm">
      <div className="mb-3 flex flex-wrap items-center gap-2 text-xs">
        <span className="rounded-full bg-gray-100 px-2 py-0.5 text-gray-600">
          {ROTULO_DIFICULDADE[questao.dificuldade]}
        </span>
        {etiqueta}
      </div>

      {questao.placa && <Placa codigo={questao.placa} />}

      <h2 className="text-lg font-medium leading-snug">{questao.enunciado}</h2>

      <ol className="mt-4 space-y-2">
        {alternativas.map((alt, i) => {
          let estilo = "border-gray-200 hover:border-gray-400 hover:bg-gray-50";
          if (respondeu) {
            if (alt.correta) estilo = "border-certo bg-green-50";
            else if (i === escolhida) estilo = "border-errado bg-red-50";
            else estilo = "border-gray-200 opacity-60";
          }
          return (
            <li key={i}>
              <button
                onClick={() => onResponder(i)}
                disabled={respondeu}
                className={`flex w-full items-start gap-3 rounded-lg border-2 p-3 text-left transition ${estilo}`}
              >
                <span className="mt-0.5 flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-gray-100 text-xs font-semibold">
                  {LETRAS[i]}
                </span>
                <span>{alt.texto}</span>
              </button>
            </li>
          );
        })}
      </ol>

      {respondeu && (
        <div className="mt-4 space-y-3">
          <div
            className={`rounded-lg p-3 text-sm ${
              alternativas[escolhida].correta ? "bg-green-50 text-green-900" : "bg-red-50 text-red-900"
            }`}
          >
            <div className="font-semibold">{alternativas[escolhida].correta ? "Acertou!" : "Não foi dessa vez."}</div>
            <p className="mt-1">{questao.comentario}</p>
          </div>
          <div className="flex justify-end">
            <button onClick={onProxima} className="rounded-lg bg-asfalto px-4 py-2 text-white hover:bg-asfalto-claro">
              Próxima →
            </button>
          </div>
        </div>
      )}
    </article>
  );
}
