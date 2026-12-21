import type { Metadata } from "next";
import Link from "next/link";
import "./globals.css";

export const metadata: Metadata = {
  title: "Simulador CNH — Prova teórica",
  description: "Treino com as 1.500 questões do Banco Nacional de Questões da Senatran",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="pt-BR">
      <body className="min-h-screen antialiased">
        <header className="bg-asfalto text-white">
          <div className="mx-auto flex max-w-3xl items-center justify-between px-4 py-3">
            <Link href="/" className="flex items-center gap-2 font-semibold tracking-tight">
              <span className="inline-block h-5 w-5 rotate-45 rounded-sm border-2 border-asfalto bg-faixa outline outline-2 outline-faixa" />
              Simulador CNH
            </Link>
            <span className="text-xs text-white/60">Banco Nacional de Questões · Senatran v1.0</span>
          </div>
          <div className="h-1 bg-[repeating-linear-gradient(90deg,var(--color-faixa)_0_28px,transparent_28px_48px)]" />
        </header>
        <main className="mx-auto max-w-3xl px-4 py-8">{children}</main>
        <footer className="mx-auto max-w-3xl px-4 pb-8 text-xs text-gray-400">
          Questões: Senatran (Banco Nacional de Questões v1.0) · Placas: Wikimedia Commons e desenhos próprios ·{" "}
          <Link href="/creditos" className="underline hover:text-gray-600">créditos</Link>
        </footer>
      </body>
    </html>
  );
}
