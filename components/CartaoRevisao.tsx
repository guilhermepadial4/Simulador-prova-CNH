"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { lerProgresso, porCaixa, vencidas } from "@/lib/progresso";

export default function CartaoRevisao() {
  const [dados, setDados] = useState<{ devidas: number; dominadas: number; vistas: number } | null>(null);

  useEffect(() => {
    const p = lerProgresso();
    setDados({ devidas: vencidas(p).length, dominadas: porCaixa(p)[5], vistas: Object.keys(p).length });
  }, []);

  return (
    <div className="flex flex-wrap items-center justify-between gap-4 rounded-xl border border-gray-200 bg-white p-5 shadow-sm">
      <div>
        <div className="text-lg font-semibold">Revisão inteligente</div>
        <div className="text-sm text-gray-600">
          {!dados || dados.vistas === 0
            ? "Aprenda questões novas e revise no momento certo."
            : dados.devidas > 0
              ? `${dados.devidas} questões esperando revisão · ${dados.dominadas} dominadas`
              : `Tudo em dia · ${dados.dominadas} dominadas`}
        </div>
      </div>
      <Link
        href="/revisao"
        className={`rounded-lg px-4 py-2 font-medium ${
          dados && dados.devidas > 0 ? "bg-asfalto text-white hover:bg-asfalto-claro" : "ring-1 ring-gray-300 hover:bg-gray-50"
        }`}
      >
        {dados && dados.devidas > 0 ? "Revisar agora" : "Abrir revisão"}
      </Link>
    </div>
  );
}
