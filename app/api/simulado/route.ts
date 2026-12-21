import { sortearSimulado } from "@/lib/simulado";

export const dynamic = "force-dynamic";

export function GET() {
  return Response.json(sortearSimulado(), { headers: { "Cache-Control": "no-store" } });
}
