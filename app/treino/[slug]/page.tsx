import { notFound } from "next/navigation";
import Link from "next/link";
import { moduloPorSlug, modulos, questoesDoModulo } from "@/lib/questoes";
import Treino from "@/components/Treino";

export function generateStaticParams() {
  return modulos().map((m) => ({ slug: m.slug }));
}

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const m = moduloPorSlug(slug);
  return { title: m ? `Treino · ${m.nome} — Simulador CNH` : "Simulador CNH" };
}

export default async function PaginaTreino({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const modulo = moduloPorSlug(slug);
  if (!modulo) notFound();

  const questoes = questoesDoModulo(modulo.numero);

  return (
    <div className="space-y-6">
      <div>
        <Link href="/" className="text-sm text-gray-500 hover:text-gray-800">← Módulos</Link>
        <h1 className="mt-1 text-xl font-bold tracking-tight">
          Módulo {modulo.numero} · {modulo.nome}
        </h1>
      </div>
      <Treino questoes={questoes} />
    </div>
  );
}
