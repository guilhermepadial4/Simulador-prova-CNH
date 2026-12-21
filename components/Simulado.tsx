"use client";

import Link from "next/link";
import { useCallback, useEffect, useRef, useState } from "react";
import type { Questao } from "@/lib/tipos";
import { DURACAO_MS, MINIMO_ACERTOS, TOTAL_QUESTOES } from "@/lib/regras";
import { registrarResposta } from "@/lib/progresso";
import {
  adicionarHistorico,
  lerProva,
  salvarProva,
  type AlternativaSim,
  type ProvaEmAndamento,
  type ResultadoSimulado,
} from "@/lib/historico";
import Placa from "@/components/Placa";

const LETRAS = ["A", "B", "C", "D"];
const NOMES_MODULO: Record<number, string> = {
  1: "Placas, Cores e Caminhos",
  2: "Escolhas e Consequências",
  3: "Na Direção da Segurança",
  4: "Cuidar, Agir e Preservar",
};

function embaralhar<T>(arr: T[]): T[] {
  const a = [...arr];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

function relogio(ms: number) {
  const s = Math.max(0, Math.ceil(ms / 1000));
  return `${String(Math.floor(s / 60)).padStart(2, "0")}:${String(s % 60).padStart(2, "0")}`;
}

type Fase = "carregando" | "inicio" | "prova" | "resultado";

export default function Simulado() {
  const [fase, setFase] = useState<Fase>("carregando");
  const [prova, setProva] = useState<ProvaEmAndamento | null>(null);
  const [agora, setAgora] = useState(() => Date.now());
  const [resultado, setResultado] = useState<ResultadoSimulado | null>(null);
  const [confirmando, setConfirmando] = useState(false);
  const [erro, setErro] = useState<string | null>(null);
  const finalizando = useRef(false);

  // Retoma prova em andamento, se houver e ainda estiver no tempo
  useEffect(() => {
    const salva = lerProva();
    if (salva && Date.now() - salva.inicio < DURACAO_MS) {
      setProva(salva);
      setFase("prova");
    } else {
      setFase("inicio");
    }
  }, []);

  // Persiste a cada mudança
  useEffect(() => {
    if (fase === "prova" && prova) salvarProva(prova);
  }, [fase, prova]);

  const finalizar = useCallback((p: ProvaEmAndamento) => {
    if (finalizando.current) return;
    finalizando.current = true;
    const porModulo: ResultadoSimulado["porModulo"] = {};
    let acertos = 0;
    p.questoes.forEach((q, i) => {
      const r = p.respostas[i];
      const certo = r !== null && p.alternativas[i][r].correta;
      if (certo) acertos++;
      const m = (porModulo[q.modulo] ??= { acertos: 0, total: 0 });
      m.total++;
      if (certo) m.acertos++;
      if (r !== null) registrarResposta(q.id, certo);
    });
    const res: ResultadoSimulado = {
      data: Date.now(),
      acertos,
      total: p.questoes.length,
      aprovado: acertos >= MINIMO_ACERTOS,
      duracaoMs: Math.min(Date.now() - p.inicio, DURACAO_MS),
      porModulo,
    };
    adicionarHistorico(res);
    salvarProva(null);
    setResultado(res);
    setConfirmando(false);
    setFase("resultado");
    window.scrollTo({ top: 0 });
  }, []);

  // Cronômetro; encerra sozinho quando o tempo acaba
  useEffect(() => {
    if (fase !== "prova" || !prova) return;
    const t = setInterval(() => {
      const n = Date.now();
      setAgora(n);
      if (n - prova.inicio >= DURACAO_MS) finalizar(prova);
    }, 500);
    return () => clearInterval(t);
  }, [fase, prova, finalizar]);

  async function comecar() {
    setErro(null);
    setFase("carregando");
    try {
      const r = await fetch("/api/simulado", { cache: "no-store" });
      if (!r.ok) throw new Error(String(r.status));
      const questoes = (await r.json()) as Questao[];
      const alternativas: AlternativaSim[][] = questoes.map((q) =>
        embaralhar([{ texto: q.correta, correta: true }, ...q.incorretas.map((t) => ({ texto: t, correta: false }))]),
      );
      finalizando.current = false;
      setResultado(null);
      setProva({ inicio: Date.now(), questoes, alternativas, respostas: questoes.map(() => null), atual: 0 });
      setAgora(Date.now());
      setFase("prova");
    } catch {
      setErro("Não consegui sortear as questões. Verifique a conexão e tente de novo.");
      setFase("inicio");
    }
  }

  function marcar(i: number) {
    setProva((p) => {
      if (!p) return p;
      const respostas = [...p.respostas];
      respostas[p.atual] = i;
      return { ...p, respostas };
    });
  }

  function irPara(n: number) {
    setProva((p) => (p ? { ...p, atual: Math.max(0, Math.min(p.questoes.length - 1, n)) } : p));
  }

  // Atalhos: 1–4 / A–D marcam, ← → navegam
  useEffect(() => {
    if (fase !== "prova" || !prova || confirmando) return;
    function onKey(e: KeyboardEvent) {
      const k = e.key.toUpperCase();
      const idx = "1234".includes(k) ? "1234".indexOf(k) : LETRAS.indexOf(k);
      if (idx >= 0) marcar(idx);
      else if (e.key === "ArrowRight") irPara(prova!.atual + 1);
      else if (e.key === "ArrowLeft") irPara(prova!.atual - 1);
    }
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [fase, prova, confirmando]);

  /* ---------- telas ---------- */

  if (fase === "carregando") return <div className="text-sm text-gray-500">Carregando…</div>;

  if (fase === "inicio") {
    return (
      <div className="space-y-5 rounded-xl border border-gray-200 bg-white p-6 shadow-sm">
        <div>
          <h1 className="text-xl font-bold tracking-tight">Simulado da prova teórica</h1>
          <p className="mt-1 text-sm text-gray-600">Mesmo formato da prova do Detran.</p>
        </div>
        <ul className="grid gap-3 text-sm sm:grid-cols-3">
          <li className="rounded-lg bg-gray-50 p-3"><div className="text-2xl font-bold">{TOTAL_QUESTOES}</div>questões sorteadas</li>
          <li className="rounded-lg bg-gray-50 p-3"><div className="text-2xl font-bold">60 min</div>de prova</li>
          <li className="rounded-lg bg-gray-50 p-3"><div className="text-2xl font-bold">{MINIMO_ACERTOS}</div>acertos para passar</li>
        </ul>
        <p className="text-sm text-gray-600">
          Você pode pular e voltar nas questões e trocar respostas até entregar. O gabarito só aparece no final.
          Se fechar a página, a prova continua de onde parou (o tempo segue correndo).
        </p>
        {erro && <p className="text-sm text-errado">{erro}</p>}
        <button onClick={comecar} className="rounded-lg bg-asfalto px-5 py-2.5 font-medium text-white hover:bg-asfalto-claro">
          Começar simulado
        </button>
      </div>
    );
  }

  if (fase === "resultado" && resultado) {
    return <Resultado resultado={resultado} prova={prova!} onNovo={comecar} />;
  }

  if (!prova) return null;
  const q = prova.questoes[prova.atual];
  const alts = prova.alternativas[prova.atual];
  const resp = prova.respostas[prova.atual];
  const restante = DURACAO_MS - (agora - prova.inicio);
  const respondidas = prova.respostas.filter((r) => r !== null).length;

  return (
    <div className="space-y-5">
      {/* Barra superior */}
      <div className="sticky top-0 z-10 -mx-4 flex items-center justify-between gap-3 bg-[#f6f7f9]/95 px-4 py-2 backdrop-blur">
        <div className="text-sm text-gray-600">
          Questão <strong>{prova.atual + 1}</strong> de {prova.questoes.length} · {respondidas} respondidas
        </div>
        <div
          className={`rounded-lg px-3 py-1 font-mono text-lg font-semibold tabular-nums ${
            restante < 5 * 60 * 1000 ? "bg-red-100 text-errado" : "bg-white text-gray-800 ring-1 ring-gray-200"
          }`}
          aria-label="Tempo restante"
        >
          {relogio(restante)}
        </div>
      </div>

      {/* Questão */}
      <article className="rounded-xl border border-gray-200 bg-white p-5 shadow-sm">
        {q.placa && <Placa codigo={q.placa} />}
        <h2 className="text-lg font-medium leading-snug">{q.enunciado}</h2>
        <ol className="mt-4 space-y-2">
          {alts.map((a, i) => (
            <li key={i}>
              <button
                onClick={() => marcar(i)}
                className={`flex w-full items-start gap-3 rounded-lg border-2 p-3 text-left transition ${
                  resp === i ? "border-asfalto bg-gray-50" : "border-gray-200 hover:border-gray-400 hover:bg-gray-50"
                }`}
              >
                <span
                  className={`mt-0.5 flex h-6 w-6 shrink-0 items-center justify-center rounded-full text-xs font-semibold ${
                    resp === i ? "bg-asfalto text-white" : "bg-gray-100"
                  }`}
                >
                  {LETRAS[i]}
                </span>
                <span>{a.texto}</span>
              </button>
            </li>
          ))}
        </ol>
        <div className="mt-5 flex justify-between">
          <button
            onClick={() => irPara(prova.atual - 1)}
            disabled={prova.atual === 0}
            className="rounded-lg border border-gray-300 px-4 py-2 disabled:opacity-40"
          >
            ← Anterior
          </button>
          {prova.atual < prova.questoes.length - 1 ? (
            <button onClick={() => irPara(prova.atual + 1)} className="rounded-lg bg-asfalto px-4 py-2 text-white hover:bg-asfalto-claro">
              Próxima →
            </button>
          ) : (
            <button onClick={() => setConfirmando(true)} className="rounded-lg bg-faixa px-4 py-2 font-medium text-asfalto">
              Entregar prova
            </button>
          )}
        </div>
      </article>

      {/* Mapa de questões */}
      <div className="rounded-xl border border-gray-200 bg-white p-4">
        <div className="mb-2 text-xs font-semibold uppercase tracking-wide text-gray-500">Mapa de questões</div>
        <div className="grid grid-cols-10 gap-1.5">
          {prova.questoes.map((_, i) => (
            <button
              key={i}
              onClick={() => irPara(i)}
              className={`h-8 rounded text-xs font-medium ${
                i === prova.atual
                  ? "ring-2 ring-faixa ring-offset-1"
                  : ""
              } ${prova.respostas[i] !== null ? "bg-asfalto text-white" : "bg-gray-100 text-gray-600 hover:bg-gray-200"}`}
            >
              {i + 1}
            </button>
          ))}
        </div>
        <div className="mt-3 flex justify-end">
          <button onClick={() => setConfirmando(true)} className="text-sm text-gray-600 underline hover:text-gray-900">
            Entregar prova
          </button>
        </div>
      </div>

      {/* Confirmação */}
      {confirmando && (
        <div className="fixed inset-0 z-20 flex items-center justify-center bg-black/40 p-4">
          <div className="w-full max-w-sm rounded-xl bg-white p-5 shadow-xl">
            <div className="text-lg font-semibold">Entregar a prova?</div>
            <p className="mt-1 text-sm text-gray-600">
              {respondidas === prova.questoes.length
                ? "Você respondeu todas as questões."
                : `Faltam ${prova.questoes.length - respondidas} questões sem resposta; elas contam como erro.`}
            </p>
            <div className="mt-4 flex justify-end gap-2">
              <button onClick={() => setConfirmando(false)} className="rounded-lg border border-gray-300 px-4 py-2 text-sm">
                Voltar
              </button>
              <button onClick={() => finalizar(prova)} className="rounded-lg bg-asfalto px-4 py-2 text-sm text-white">
                Entregar
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

function Resultado({
  resultado,
  prova,
  onNovo,
}: {
  resultado: ResultadoSimulado;
  prova: ProvaEmAndamento;
  onNovo: () => void;
}) {
  const [filtro, setFiltro] = useState<"erros" | "todas">("erros");
  const minutos = Math.round(resultado.duracaoMs / 60000);

  return (
    <div className="space-y-6">
      <section
        className={`rounded-xl p-6 text-center ${resultado.aprovado ? "bg-green-50 ring-1 ring-green-200" : "bg-red-50 ring-1 ring-red-200"}`}
      >
        <div className={`text-sm font-semibold uppercase tracking-wide ${resultado.aprovado ? "text-certo" : "text-errado"}`}>
          {resultado.aprovado ? "Aprovado" : "Reprovado"}
        </div>
        <div className="mt-1 text-5xl font-bold tabular-nums">
          {resultado.acertos}
          <span className="text-2xl text-gray-400">/{resultado.total}</span>
        </div>
        <div className="mt-1 text-sm text-gray-600">
          {resultado.aprovado
            ? `Passou com ${resultado.acertos - MINIMO_ACERTOS} de folga`
            : `Faltaram ${MINIMO_ACERTOS - resultado.acertos} acertos para passar`}{" "}
          · {minutos} min
        </div>
      </section>

      <section className="rounded-xl border border-gray-200 bg-white p-4">
        <div className="mb-3 text-xs font-semibold uppercase tracking-wide text-gray-500">Por módulo</div>
        <div className="space-y-2">
          {Object.entries(resultado.porModulo)
            .sort(([a], [b]) => Number(a) - Number(b))
            .map(([m, v]) => (
              <div key={m} className="text-sm">
                <div className="flex justify-between">
                  <span>{NOMES_MODULO[Number(m)]}</span>
                  <span className="tabular-nums text-gray-600">{v.acertos}/{v.total}</span>
                </div>
                <div className="mt-1 h-2 overflow-hidden rounded-full bg-gray-100">
                  <div className="h-full bg-certo" style={{ width: `${(v.acertos / v.total) * 100}%` }} />
                </div>
              </div>
            ))}
        </div>
      </section>

      <section className="space-y-3">
        <div className="flex items-center justify-between">
          <h2 className="text-sm font-semibold uppercase tracking-wide text-gray-500">Revisão</h2>
          <select
            value={filtro}
            onChange={(e) => setFiltro(e.target.value as "erros" | "todas")}
            className="rounded-lg border border-gray-300 bg-white px-3 py-1.5 text-sm"
          >
            <option value="erros">Só as que errei</option>
            <option value="todas">Todas</option>
          </select>
        </div>
        {prova.questoes.map((q, i) => {
          const r = prova.respostas[i];
          const alts = prova.alternativas[i];
          const certo = r !== null && alts[r].correta;
          if (filtro === "erros" && certo) return null;
          return (
            <article key={q.id} className="rounded-xl border border-gray-200 bg-white p-4 text-sm">
              <div className="mb-2 flex items-center gap-2 text-xs">
                <span className={`rounded-full px-2 py-0.5 font-medium ${certo ? "bg-green-100 text-certo" : "bg-red-100 text-errado"}`}>
                  {i + 1}. {certo ? "Acertou" : r === null ? "Em branco" : "Errou"}
                </span>
              </div>
              {q.placa && <Placa codigo={q.placa} />}
              <div className="font-medium">{q.enunciado}</div>
              {r !== null && !certo && <div className="mt-2 text-errado">Sua resposta: {alts[r].texto}</div>}
              <div className="mt-1 text-certo">Correta: {q.correta}</div>
              <div className="mt-2 text-gray-600">{q.comentario}</div>
            </article>
          );
        })}
      </section>

      <div className="flex justify-center gap-3">
        <Link href="/" className="rounded-lg border border-gray-300 px-4 py-2">Início</Link>
        <button onClick={onNovo} className="rounded-lg bg-asfalto px-4 py-2 text-white">Novo simulado</button>
      </div>
    </div>
  );
}
