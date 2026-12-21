import Link from "next/link";
import placas from "@/data/placas.json";

type Fonte = { origem: string; autoria: string; licenca: string };

export const metadata = { title: "Créditos — Simulador CNH" };

export default function Creditos() {
  const lista = Object.entries(placas as Record<string, Fonte>);
  return (
    <div className="space-y-6">
      <div>
        <Link href="/" className="text-sm text-gray-500 hover:text-gray-800">← Início</Link>
        <h1 className="mt-1 text-xl font-bold tracking-tight">Créditos</h1>
      </div>
      <section className="space-y-2 text-sm text-gray-700">
        <p>
          <strong>Questões:</strong> Banco Nacional de Questões, versão 1.0 — Secretaria Nacional de Trânsito
          (Senatran), Ministério dos Transportes, programa CNH do Brasil (2025).
        </p>
        <p>
          <strong>Figuras das placas:</strong> Wikimedia Commons (regulamentação e advertência) e desenhos
          próprios simplificados (serviços auxiliares e turísticas). Cada figura abaixo tem sua origem, autoria e
          licença.
        </p>
      </section>
      <ul className="divide-y divide-gray-200 rounded-xl border border-gray-200 bg-white text-sm">
        {lista.map(([codigo, f]) => (
          <li key={codigo} className="flex items-center gap-3 p-3">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={`/placas/${codigo}.svg`} alt="" className="h-10 w-10 object-contain" />
            <div className="min-w-0">
              <div className="font-medium">{codigo}</div>
              <div className="truncate text-gray-500">
                {f.origem.startsWith("http") ? (
                  <a href={f.origem} className="underline" target="_blank" rel="noreferrer">
                    {f.origem.replace("https://commons.wikimedia.org/wiki/", "")}
                  </a>
                ) : (
                  f.origem
                )}{" "}
                · {f.autoria} · {f.licenca}
              </div>
            </div>
          </li>
        ))}
      </ul>
    </div>
  );
}
