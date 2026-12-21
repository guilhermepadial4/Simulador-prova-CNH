"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { ROTULO_DIFICULDADE, type Dificuldade, type Questao } from "@/lib/tipos";
import { lerProgresso, registrarResposta, type Progresso } from "@/lib/progresso";
import Placa from "@/components/Placa";

type FiltroDif = "todas" | Dificuldade;
type FiltroStatus = "todas" | "novas" | "revisar";

interface Alternativa {
  texto: string;
  correta: boolean;
}

function embaralhar<T>(arr: T[]): T[] {
  const a = [...arr];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

function montarAlternativas(q: Questao): Alternativa[] {
  return embaralhar([
    { texto: q.correta, correta: true },
    ...q.incorretas.map((t) => ({ texto: t, correta: false })),
  ]);
}

const LETRAS = ["A", "B", "C", "D"];

export default function Treino({ questoes }: { questoes: Questao[] }) {
  const [progresso, setProgresso] = useState<Progresso>({});
  const [pronto, setPronto] = useState(false);
  const [filtroDif, setFiltroDif] = useState<FiltroDif>("todas");
  const [filtroStatus, setFiltroStatus] = useState<FiltroStatus>("todas");
  const [fila, setFila] = useState<Questao[]>([]);
  const [indice, setIndice] = useState(0);
  const [alternativas, setAlternativas] = useState<Alternativa[]>([]);
  const [escolhida, setEscolhida] = useState<number | null>(null);
  const [sessao, setSessao] = useState({ acertos: 0, erros: 0 });

  // Progresso e embaralhamento só no navegador, para não divergir do HTML do servidor.
  useEffect(() => {
    setProgresso(lerProgresso());
    setPronto(true);
  }, []);

  const filtradas = useMemo(
    () =>
      questoes.filter((q) => {
        if (filtroDif !== "todas" && q.dificuldade !== filtroDif) return false;
        const r = progresso[q.id];
        if (filtroStatus === "novas" && r) return false;
        if (filtroStatus === "revisar" && (!r || r.ultimoAcerto)) return false;
        return true;
      }),
    // progresso fica de fora de propósito: a fila não muda enquanto você responde
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [questoes, filtroDif, filtroStatus, pronto],
  );

  const reiniciar = useCallback(() => {
    const nova = embaralhar(filtradas);
    setFila(nova);
    setIndice(0);
    setEscolhida(null);
    setSessao({ acertos: 0, erros: 0 });
    setAlternativas(nova[0] ? montarAlternativas(nova[0]) : []);
  }, [filtradas]);

  useEffect(() => {
    if (pronto) reiniciar();
  }, [pronto, reiniciar]);

  const atual = fila[indice];
  const respondeu = escolhida !== null;

  function responder(i: number) {
    if (respondeu || !atual) return;
    setEscolhida(i);
    const acertou = alternativas[i].correta;
    setProgresso(registrarResposta(atual.id, acertou));
    setSessao((s) => ({ acertos: s.acertos + (acertou ? 1 : 0), erros: s.erros + (acertou ? 0 : 1) }));
  }

  function proxima() {
    const n = indice + 1;
    setIndice(n);
    setEscolhida(null);
    setAlternativas(fila[n] ? montarAlternativas(fila[n]) : []);
  }

  // Atalhos de teclado: 1-4 / A-D para responder, Enter para avançar
  useEffect(() => {
    function onKey(e: KeyboardEvent) {
      const k = e.key.toUpperCase();
      const idx = "1234".indexOf(k) >= 0 ? "1234".indexOf(k) : LETRAS.indexOf(k);
      if (!respondeu && idx >= 0 && idx < alternativas.length) responder(idx);
      else if (respondeu && (e.key === "Enter" || e.key === " ")) {
        e.preventDefault();
        proxima();
      }
    }
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  });

  if (!pronto) return <div className="text-sm text-gray-500">Carregando…</div>;

  return (
    <div className="space-y-5">
      {/* Filtros */}
      <div className="flex flex-wrap gap-2 text-sm">
        <select
          value={filtroDif}
          onChange={(e) => setFiltroDif(e.target.value as FiltroDif)}
          className="rounded-lg border border-gray-300 bg-white px-3 py-1.5"
        >
          <option value="todas">Todas as dificuldades</option>
          <option value="facil">Fácil</option>
          <option value="intermediario">Intermediário</option>
          <option value="dificil">Difícil</option>
        </select>
        <select
          value={filtroStatus}
          onChange={(e) => setFiltroStatus(e.target.value as FiltroStatus)}
          className="rounded-lg border border-gray-300 bg-white px-3 py-1.5"
        >
          <option value="todas">Todas as questões</option>
          <option value="novas">Só as que nunca respondi</option>
          <option value="revisar">Só as que errei por último</option>
        </select>
        <span className="ml-auto self-center text-gray-500">
          {sessao.acertos} ✓ · {sessao.erros} ✗ · {Math.min(indice + 1, fila.length)}/{fila.length}
        </span>
      </div>

      {fila.length === 0 && (
        <div className="rounded-xl border border-gray-200 bg-white p-6 text-center text-gray-600">
          Nenhuma questão com esses filtros. 🎉
        </div>
      )}

      {fila.length > 0 && !atual && (
        <div className="rounded-xl border border-gray-200 bg-white p-6 text-center">
          <div className="text-lg font-semibold">Rodada concluída</div>
          <div className="mt-1 text-gray-600">
            {sessao.acertos} acertos de {sessao.acertos + sessao.erros} (
            {Math.round((sessao.acertos / Math.max(1, sessao.acertos + sessao.erros)) * 100)}%)
          </div>
          <button onClick={reiniciar} className="mt-4 rounded-lg bg-asfalto px-4 py-2 text-white">
            Nova rodada
          </button>
        </div>
      )}

      {atual && (
        <article className="rounded-xl border border-gray-200 bg-white p-5 shadow-sm">
          <div className="mb-3 flex items-center gap-2 text-xs">
            <span className="rounded-full bg-gray-100 px-2 py-0.5 text-gray-600">
              {ROTULO_DIFICULDADE[atual.dificuldade]}
            </span>
            <span className="text-gray-400">#{atual.numero}{atual.parte === 2 ? " · Teste seus conhecimentos" : ""}</span>
          </div>

          {atual.placa && <Placa codigo={atual.placa} />}

          <h2 className="text-lg font-medium leading-snug">{atual.enunciado}</h2>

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
                    onClick={() => responder(i)}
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
                  alternativas[escolhida!].correta ? "bg-green-50 text-green-900" : "bg-red-50 text-red-900"
                }`}
              >
                <div className="font-semibold">
                  {alternativas[escolhida!].correta ? "Acertou!" : "Não foi dessa vez."}
                </div>
                <p className="mt-1">{atual.comentario}</p>
              </div>
              <div className="flex justify-end">
                <button onClick={proxima} className="rounded-lg bg-asfalto px-4 py-2 text-white hover:bg-asfalto-claro">
                  Próxima →
                </button>
              </div>
            </div>
          )}
        </article>
      )}

      <p className="text-center text-xs text-gray-400">Atalhos: 1–4 ou A–D para responder · Enter para avançar</p>
    </div>
  );
}
