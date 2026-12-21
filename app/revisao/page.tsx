import Revisao from "@/components/Revisao";
import { idsElegiveis } from "@/lib/simulado";

export const metadata = { title: "Revisão — Simulador CNH" };

export default function PaginaRevisao() {
  return <Revisao elegiveis={idsElegiveis()} />;
}
