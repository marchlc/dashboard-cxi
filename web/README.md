# RevOps KPI Dashboard (web)

Dashboard moderno, responsivo (mobile + desktop) e instalável como PWA para
transformar uma planilha de RevOps já tratada em Excel/CSV em KPIs
traduzidos automaticamente. React + TypeScript + Tailwind CSS + Recharts.

Todo o processamento acontece **no navegador** — o arquivo enviado nunca é
transmitido para nenhum servidor. Não há backend: parsing de Excel/CSV e
cálculo dos KPIs rodam inteiramente em JavaScript no cliente.

## Rodando localmente

```bash
npm install
npm run dev
```

Acesse `http://localhost:5173`.

## Scripts

- `npm run dev` — servidor de desenvolvimento
- `npm run build` — build de produção em `dist/` (type-check + bundle + PWA)
- `npm run preview` — serve o build de produção localmente
- `npm test` — testes do motor de KPIs (Vitest)
- `npm run lint` — lint (oxlint)

## Estrutura

- `src/lib/kpiEngine.ts` — orquestra o cálculo de todos os KPIs
- `src/lib/tables.ts` — detecção de colunas + normalização (deals/receita recorrente)
- `src/lib/fieldDetection.ts` — dicionário de sinônimos PT/EN para reconhecer colunas
- `src/lib/fileParser.ts` — parsing de `.xlsx`/`.csv` 100% client-side (exceljs/papaparse)
- `src/lib/kpiDefinitions.ts` — nomes, categorias, descrições e fórmulas (pt-BR) de cada KPI
- `src/components/` — UI (cards de KPI, upload, configuração, gráficos)

Este motor de KPIs é uma reimplementação em TypeScript do mesmo cálculo
usado pela versão Python (`revops_app/kpi_engine.py`, no dashboard Dash na
raiz do repositório) — os valores calculados são equivalentes entre as
duas versões.

## PWA

O app é instalável (ícone na tela inicial do celular) e funciona offline
após o primeiro carregamento, via `vite-plugin-pwa`.
