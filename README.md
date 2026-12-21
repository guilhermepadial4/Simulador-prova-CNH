# Simulador CNH

Simulador da prova teórica do Detran com as 1.500 questões do **Banco Nacional de Questões (Senatran, v1.0)**.

Stack: Next.js 16 (App Router) + TypeScript + Tailwind 4. Hospedagem: Vercel.

## Rodar local

```bash
npm install
npm run dev
# http://localhost:3000
```

## Deploy na Vercel

1. Suba a pasta para um repositório no GitHub.
2. Na Vercel: **Add New → Project**, importe o repositório. Ela detecta Next.js sozinha; não precisa mudar nada.
3. Cada push na branch principal faz deploy automático.

## Estrutura

| Caminho | O que é |
| --- | --- |
| `data/questoes.json` | As 1.500 questões (gerado pelo script abaixo) |
| `scripts/extrair_bnq.py` | Extrai o JSON a partir do PDF oficial: `python3 scripts/extrair_bnq.py bnq.pdf data/questoes.json` |
| `lib/questoes.ts` | Tipos e funções de acesso às questões |
| `lib/progresso.ts` | Progresso salvo no navegador (localStorage) |
| `app/page.tsx` | Tela inicial com os 4 módulos |
| `app/treino/[slug]/` | Modo Treino por módulo |
| `app/simulado/` + `app/api/simulado/` | Simulado: a API sorteia 30 questões; a prova roda no navegador |
| `app/revisao/` + `app/api/questoes/` | Revisão espaçada: busca só as questões da sessão |
| `lib/regras.ts` | Regras da prova (30 questões, 20 acertos, 60 min) |
| `components/Placa.tsx` | Exibição da placa |
| `public/placas/` | Figuras das placas (Wikimedia Commons) + `CREDITOS.txt` |
| `data/placas.json` | Códigos com figura, origem, autoria e licença |
| `app/creditos/` | Página de créditos (exigida pelas licenças CC BY-SA) |

## Próximos passos

- [x] Placas R e A (71 figuras)
- [x] Placas de serviço e turismo (desenhadas por `scripts/desenhar_placas.py`)
- [ ] R-35 e R-44 (conferir no Manual de Sinalização do Contran)
- [ ] Confirmar licença de R-1, R-2, R-3, R-19, A-32b e A-33a nas páginas do Commons
- [x] Simulado: 30 questões, 60 min, aprovado com 20 (retoma se fechar a página)
- [x] Revisão espaçada (Leitner, 5 caixas: 10 min, 1, 3, 7 e 16 dias)
- [ ] Estatísticas por módulo
- [ ] Explicação com IA (rota de API + chave na Vercel)
- [ ] Login + Neon para sincronizar progresso entre aparelhos
