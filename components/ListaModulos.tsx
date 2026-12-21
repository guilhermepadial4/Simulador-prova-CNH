"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { lerProgresso, resumo, zerarProgresso, type Progresso } from "@/lib/progresso";

interface ModuloResumo {
  numero: number;
  nome: string;
  slug: string;
  descricao: string;
  total: number;
  ids: string[];
}

export default function ListaModulos({ modulos }: { modulos: ModuloResumo[] }) {
  const [progresso, setProgresso] = useState<Progresso>({});

  useEffect(() => setProgresso(lerProgresso()), []);

  const temProgresso = Object.keys(progresso).length > 0;

  return (
    <div className="space-y-3">
      {modulos.map((m) => {
        const r = resumo(progresso, m.ids);
        const pct = Math.round((r.dominadas / r.total) * 100);
        return (
          <Link
            key={m.slug}
            href={`/treino/${m.slug}`}
            className="block rounded-xl border border-gray-200 bg-white p-4 shadow-sm transition hover:border-gray-400 hover:shadow"
          >
            <div className="flex items-start justify-between gap-4">
              <div>
                <div className="text-xs font-medium text-gray-500">Módulo {m.numero}</div>
                <div className="font-semibold">{m.nome}</div>
                <div className="text-sm text-gray-600">{m.descricao}</div>
              </div>
              <div className="shrink-0 text-right text-sm">
                <div className="font-semibold">{m.total} questões</div>
                {r.revisar > 0 && <div className="text-errado">{r.revisar} para revisar</div>}
              </div>
            </div>
            <div className="mt-3 h-2 overflow-hidden rounded-full bg-gray-100">
              <div className="h-full bg-certo transition-all" style={{ width: `${pct}%` }} />
            </div>
            <div className="mt-1 text-xs text-gray-500">
              {r.dominadas} dominadas · {r.respondidas} respondidas
            </div>
          </Link>
        );
      })}

      {temProgresso && (
        <button
          onClick={() => {
            if (confirm("Apagar todo o progresso salvo neste navegador?")) {
              zerarProgresso();
              setProgresso({});
            }
          }}
          className="text-xs text-gray-400 underline hover:text-gray-600"
        >
          Zerar progresso
        </button>
      )}
    </div>
  );
}
