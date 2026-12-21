import { modulos, todasQuestoes } from "@/lib/questoes";
import ListaModulos from "@/components/ListaModulos";
import CartaoSimulado from "@/components/CartaoSimulado";

export default function Home() {
  const lista = modulos().map(({ numero, nome, slug, descricao, total, ids }) => ({
    numero, nome, slug, descricao, total, ids,
  }));
  const total = todasQuestoes().length;

  return (
    <div className="space-y-8">
      <section>
        <h1 className="text-2xl font-bold tracking-tight">Prova teórica do Detran</h1>
        <p className="mt-1 text-sm text-gray-600">
          {total.toLocaleString("pt-BR")} questões oficiais. A prova tem 30 questões, 60 minutos e
          exige 20 acertos.
        </p>
      </section>

      <CartaoSimulado />

      <section className="space-y-3">
        <h2 className="text-sm font-semibold uppercase tracking-wide text-gray-500">Treino por módulo</h2>
        <ListaModulos modulos={lista} />
      </section>

      <section className="rounded-xl border border-dashed border-gray-300 p-4 text-sm text-gray-500">
        Em breve: revisão inteligente (repetição espaçada) e estatísticas por tema.
      </section>
    </div>
  );
}
