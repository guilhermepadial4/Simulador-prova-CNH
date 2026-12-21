import disponiveis from "@/data/placas.json";

// Imagens em /public/placas/<codigo>.svg. data/placas.json lista os códigos que já têm imagem
// (e a fonte de cada uma); se um código não tiver imagem, mostramos só o código.

const TEM_IMAGEM = new Set(Object.keys(disponiveis as Record<string, unknown>));

// Cor de fundo aproximada da família da placa, enquanto não há figura
function corFallback(c: string) {
  if (/^(THC|TNA|TAR)/.test(c)) return "bg-[#6b3a1e]"; // turísticas: marrom
  if (/^(SAU|DEF)/.test(c)) return "bg-[#0b4ea2]"; // serviços auxiliares: azul
  return "bg-gray-500";
}

export default function Placa({ codigo }: { codigo: string }) {
  const codigos = codigo.split(/\s+e\s+/);
  return (
    <div className="mb-4 flex flex-wrap gap-3">
      {codigos.map((c) =>
        TEM_IMAGEM.has(c) ? (
          <figure key={c} className="flex flex-col items-center">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={`/placas/${c}.svg`} alt={`Placa ${c}`} className="h-32 w-32 object-contain" />
          </figure>
        ) : (
          <div
            key={c}
            className={`flex h-28 w-28 flex-col items-center justify-center rounded-lg border-4 border-white text-center text-white shadow ring-1 ring-gray-300 ${corFallback(c)}`}
          >
            <span className="text-[10px] uppercase tracking-wide opacity-80">Placa</span>
            <span className="text-lg font-bold">{c}</span>
            <span className="mt-1 px-1 text-[9px] leading-tight opacity-80">figura em breve</span>
          </div>
        ),
      )}
    </div>
  );
}
