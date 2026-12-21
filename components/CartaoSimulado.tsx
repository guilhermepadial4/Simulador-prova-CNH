"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { lerHistorico, lerProva, type ResultadoSimulado } from "@/lib/historico";
import { DURACAO_MS, MINIMO_ACERTOS } from "@/lib/regras";

export default function CartaoSimulado() {
  const [hist, setHist] = useState<ResultadoSimulado[]>([]);
  const [emAndamento, setEmAndamento] = useState(false);

  useEffect(() => {
    setHist(lerHistorico());
    const p = lerProva();
    setEmAndamento(!!p && Date.now() - p.inicio < DURACAO_MS);
  }, []);

  const ultimos = hist.slice(0, 10).reverse();
  const aprovacoes = hist.slice(0, 5).filter((h) => h.aprovado).length;

  return (
    <div className="rounded-xl bg-asfalto p-5 text-white shadow-sm">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <div className="text-lg font-semibold">Simulado completo</div>
          <div className="text-sm text-white/70">30 questões · 60 minutos · passa com {MINIMO_ACERTOS}</div>
        </div>
        <Link href="/simulado" className="rounded-lg bg-faixa px-4 py-2 font-medium text-asfalto hover:brightness-95">
          {emAndamento ? "Continuar prova" : "Fazer simulado"}
        </Link>
      </div>

      {ultimos.length > 0 && (
        <div className="mt-4 border-t border-white/10 pt-4">
          <div className="flex items-end gap-1.5" aria-label="Últimos simulados">
            {ultimos.map((h) => (
              <div key={h.data} className="flex w-7 flex-col items-center gap-1">
                <div className="flex h-16 w-full items-end">
                  <div
                    title={`${h.acertos}/${h.total} em ${new Date(h.data).toLocaleDateString("pt-BR")}`}
                    className={`w-full rounded-sm ${h.aprovado ? "bg-green-400" : "bg-red-400"}`}
                    style={{ height: `${(h.acertos / h.total) * 100}%` }}
                  />
                </div>
                <span className="text-[10px] tabular-nums text-white/60">{h.acertos}</span>
              </div>
            ))}
          </div>
          <div className="mt-2 text-xs text-white/60">
            {hist.length === 1
              ? "1 simulado feito"
              : `Últimos ${ultimos.length} simulados · aprovado em ${aprovacoes} dos últimos ${Math.min(5, hist.length)}`}
          </div>
        </div>
      )}
    </div>
  );
}
