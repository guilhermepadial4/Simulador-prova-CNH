import { todasQuestoes } from "@/lib/questoes";

// GET /api/questoes?ids=p1-m1-001,p1-m3-120  → corpo das questões pedidas (máx. 60)
const POR_ID = new Map(todasQuestoes().map((q) => [q.id, q]));

export function GET(req: Request) {
  const ids = (new URL(req.url).searchParams.get("ids") ?? "").split(",").filter(Boolean).slice(0, 60);
  const questoes = ids.map((id) => POR_ID.get(id)).filter(Boolean);
  return Response.json(questoes, { headers: { "Cache-Control": "public, max-age=86400" } });
}
