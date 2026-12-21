"use client";

import Link from "next/link";
import { useCallback, useEffect, useState } from "react";
import type { Questao } from "@/lib/tipos";
import {
  lerProgresso,
  porCaixa,
  registrarResposta,
  vencidas,
  ROTULO_CAIXA,
  type Progresso,
} from "@/lib/progresso";
import CartaoQuestao, { embaralhar, montarAlternativas, type Alternativa } from "@/components/CartaoQuestao";

const MAX_REVISAO = 40;
const OPCOES_NOVAS = [0, 10, 20];

type Fase = "carregando" | "inicio" | "sessao" | "fim";

interface Item {
  q: Questao;
  repeticao: boolean; // reaparição na mesma sessão depois de um erro
}

async function buscar(ids: string[]): Promise<Questao[]> {
  const out: Questao[] = [];
  for (let i = 0; i < ids.length; i += 60) {
    const r = await fetch(`/api/questoes?ids=${ids.slice(i, i + 60).join(",")}`);
    if (!r.ok) throw new Error(String(r.status));
    out.push(...((await r.json()) as Questao[]));
  }
  return out;
}

function quando(ts: number) {
  const diff = ts - Date.now();
  if (diff <= 0) return "agora";
  const min = Math.round(diff / 60000);
  if (min < 60) return `em ${min} min`;
  const h = Math.round(min / 60);
  if (h < 24) return `em ${h} h`;
  const d = Math.round(h / 24);
  return d === 1 ? "amanhã" : `em ${d} dias`;
}

export default function Revisao({ elegiveis }: { elegiveis: string[] }) {
  const [fase, setFase] = useState<Fase>("carregando");
  const [progresso, setProgresso] = useState<Progresso>({});
  const [novas, setNovas] = useState(10);
  const [fila, setFila] = useState<Item[]>([]);
  const [indice, setIndice] = useState(0);
  const [alternativas, setAlternativas] = useState<Alternativa[]>([]);
  const [escolhida, setEscolhida] = useState<number | null>(null);
  const [placar, setPlacar] = useState({ acertos: 0, erros: 0, subiram: 0 });
  const [erro, setErro] = useState<string | null>(null);

  useEffect(() => {
    setProgresso(lerProgresso());
    setFase("inicio");
  }, []);

  const devidas = vencidas(progresso);
  const naoVistas = elegiveis.filter((id) => !progresso[id]);
  const caixas = porCaixa(progresso);
  const totalVistas = Object.keys(progresso).length;
  const proximaRevisao = Object.values(progresso)
    .map((r) => r.proxima)
    .filter((t) => t > Date.now())
    .sort((a, b) => a - b)[0];

  async function comecar() {
    setErro(null);
    setFase("carregando");
    try {
      const ids = [...devidas.slice(0, MAX_REVISAO), ...embaralhar(naoVistas).slice(0, novas)];
      const questoes = await buscar(ids);
      const itens = embaralhar(questoes).map((q) => ({ q, repeticao: false }));
      setFila(itens);
      setIndice(0);
      setEscolhida(null);
      setPlacar({ acertos: 0, erros: 0, subiram: 0 });
      setAlternativas(itens[0] ? montarAlternativas(itens[0].q) : []);
      setFase(itens.length ? "sessao" : "inicio");
    } catch {
      setErro("Não consegui carregar as questões. Verifique a conexão e tente de novo.");
      setFase("inicio");
    }
  }

  const atual = fila[indice];

  const responder = useCallback(
    (i: number) => {
      if (escolhida !== null || !atual) return;
      setEscolhida(i);
      const acertou = alternativas[i].correta;
      // A reaparição na mesma sessão é só treino: não mexe na caixa de novo
      if (!atual.repeticao) setProgresso(registrarResposta(atual.q.id, acertou));
      setPlacar((p) => ({
        acertos: p.acertos + (acertou && !atual.repeticao ? 1 : 0),
        erros: p.erros + (!acertou && !atual.repeticao ? 1 : 0),
        subiram: p.subiram + (acertou && !atual.repeticao ? 1 : 0),
      }));
      // Errou: a questão volta no fim desta sessão, uma vez
      if (!acertou && !atual.repeticao) setFila((f) => [...f, { q: atual.q, repeticao: true }]);
    },
    [escolhida, atual, alternativas],
  );

  const proxima = useCallback(() => {
    const n = indice + 1;
    if (n >= fila.length) {
      setFase("fim");
      return;
    }
    setIndice(n);
    setEscolhida(null);
    setAlternativas(montarAlternativas(fila[n].q));
  }, [indice, fila]);

  if (fase === "carregando") return <div className="text-sm text-gray-500">Carregando…</div>;

  if (fase === "inicio") {
    const total = Math.min(devidas.length, MAX_REVISAO) + Math.min(novas, naoVistas.length);
    return (
      <div className="space-y-5">
        <section className="rounded-xl border border-gray-200 bg-white p-6 shadow-sm">
          <h1 className="text-xl font-bold tracking-tight">Revisão inteligente</h1>
          <p className="mt-1 text-sm text-gray-600">
            Questões que você erra voltam logo; as que você acerta voltam cada vez mais espaçadas, até ficarem
            dominadas.
          </p>

          <div className="mt-5 grid gap-3 sm:grid-cols-2">
            <div className="rounded-lg bg-gray-50 p-4">
              <div className="text-3xl font-bold tabular-nums">{devidas.length}</div>
              <div className="text-sm text-gray-600">para revisar agora</div>
              {devidas.length === 0 && proximaRevisao && (
                <div className="mt-1 text-xs text-gray-500">próxima {quando(proximaRevisao)}</div>
              )}
            </div>
            <div className="rounded-lg bg-gray-50 p-4">
              <label className="text-sm text-gray-600" htmlFor="novas">Incluir questões novas</label>
              <div className="mt-2 flex gap-2" id="novas">
                {OPCOES_NOVAS.map((n) => (
                  <button
                    key={n}
                    onClick={() => setNovas(n)}
                    className={`rounded-lg px-3 py-1.5 text-sm font-medium ${
                      novas === n ? "bg-asfalto text-white" : "bg-white ring-1 ring-gray-300"
                    }`}
                  >
                    {n}
                  </button>
                ))}
              </div>
              <div className="mt-2 text-xs text-gray-500">{naoVistas.length} que você ainda não viu</div>
            </div>
          </div>

          {erro && <p className="mt-4 text-sm text-errado">{erro}</p>}

          <button
            onClick={comecar}
            disabled={total === 0}
            className="mt-5 rounded-lg bg-asfalto px-5 py-2.5 font-medium text-white hover:bg-asfalto-claro disabled:opacity-40"
          >
            {total === 0 ? "Nada para revisar agora" : `Começar sessão (${total} questões)`}
          </button>
        </section>

        {totalVistas > 0 && <Caixas caixas={caixas} total={totalVistas} />}
      </div>
    );
  }

  if (fase === "fim") {
    const respondidas = placar.acertos + placar.erros;
    return (
      <div className="space-y-5">
        <section className="rounded-xl border border-gray-200 bg-white p-6 text-center shadow-sm">
          <div className="text-lg font-semibold">Sessão concluída</div>
          <div className="mt-1 text-gray-600">
            {placar.acertos} de {respondidas} certas de primeira
            {placar.erros > 0 && ` · ${placar.erros} voltaram para a caixa 1`}
          </div>
          <div className="mt-4 flex justify-center gap-3">
            <Link href="/" className="rounded-lg border border-gray-300 px-4 py-2">Início</Link>
            <button
              onClick={() => {
                setProgresso(lerProgresso());
                setFase("inicio");
              }}
              className="rounded-lg bg-asfalto px-4 py-2 text-white"
            >
              Ver revisão
            </button>
          </div>
        </section>
        <Caixas caixas={porCaixa(progresso)} total={Object.keys(progresso).length} />
      </div>
    );
  }

  if (!atual) return null;
  const registro = progresso[atual.q.id];

  return (
    <div className="space-y-5">
      <div className="flex items-center justify-between text-sm text-gray-500">
        <span>Revisão</span>
        <span>
          {placar.acertos} ✓ · {placar.erros} ✗ · {indice + 1}/{fila.length}
        </span>
      </div>
      <div className="h-1.5 overflow-hidden rounded-full bg-gray-200">
        <div className="h-full bg-faixa transition-all" style={{ width: `${(indice / fila.length) * 100}%` }} />
      </div>
      <CartaoQuestao
        questao={atual.q}
        alternativas={alternativas}
        escolhida={escolhida}
        onResponder={responder}
        onProxima={proxima}
        etiqueta={
          atual.repeticao ? (
            <span className="rounded-full bg-red-100 px-2 py-0.5 text-errado">De novo</span>
          ) : registro && escolhida === null ? (
            <span className="rounded-full bg-amber-100 px-2 py-0.5 text-amber-800">
              Caixa {registro.caixa} · {ROTULO_CAIXA[registro.caixa]}
            </span>
          ) : !registro ? (
            <span className="rounded-full bg-blue-100 px-2 py-0.5 text-blue-800">Nova</span>
          ) : null
        }
      />
      {escolhida !== null && !atual.repeticao && registro && (
        <p className="text-center text-xs text-gray-500">
          {alternativas[escolhida].correta
            ? `Subiu para a caixa ${registro.caixa} (${ROTULO_CAIXA[registro.caixa]}) · volta ${quando(registro.proxima)}`
            : "Voltou para a caixa 1 · aparece de novo no fim desta sessão"}
        </p>
      )}
    </div>
  );
}

function Caixas({ caixas, total }: { caixas: Record<number, number>; total: number }) {
  return (
    <section className="rounded-xl border border-gray-200 bg-white p-4">
      <div className="mb-3 text-xs font-semibold uppercase tracking-wide text-gray-500">
        Suas caixas · {total} questões vistas
      </div>
      <div className="grid grid-cols-5 gap-2 text-center">
        {[1, 2, 3, 4, 5].map((c) => (
          <div key={c} className="rounded-lg bg-gray-50 p-2">
            <div className="flex h-16 items-end justify-center">
              <div
                className={`w-6 rounded-sm ${c === 1 ? "bg-red-400" : c === 5 ? "bg-certo" : "bg-faixa"}`}
                style={{ height: `${total ? Math.max(4, (caixas[c] / total) * 100) : 4}%` }}
              />
            </div>
            <div className="mt-1 text-sm font-semibold tabular-nums">{caixas[c]}</div>
            <div className="text-[11px] text-gray-500">{ROTULO_CAIXA[c]}</div>
          </div>
        ))}
      </div>
    </section>
  );
}
