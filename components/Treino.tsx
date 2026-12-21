"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import type { Dificuldade, Questao } from "@/lib/tipos";
import { lerProgresso, registrarResposta, type Progresso } from "@/lib/progresso";
import CartaoQuestao, { embaralhar, montarAlternativas, type Alternativa } from "@/components/CartaoQuestao";

type FiltroDif = "todas" | Dificuldade;
type FiltroStatus = "todas" | "novas" | "revisar";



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
        <CartaoQuestao
          questao={atual}
          alternativas={alternativas}
          escolhida={escolhida}
          onResponder={responder}
          onProxima={proxima}
          etiqueta={
            <span className="text-gray-400">
              #{atual.numero}
              {atual.parte === 2 ? " · Teste seus conhecimentos" : ""}
            </span>
          }
        />
      )}

      <p className="text-center text-xs text-gray-400">Atalhos: 1–4 ou A–D para responder · Enter para avançar</p>
    </div>
  );
}
