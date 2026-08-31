# Torre de Controle — Pós-Vendas

Protótipo comercial de uma torre de controle para a oficina de concessionárias
de veículos. Acompanha cada ordem de serviço (OS) da entrada até a entrega —
tipo de serviço, técnico responsável, tempo estimado vs. realizado — e
compartilha esse status com o cliente em um portal próprio, com pagamento
online e solicitação de corrida.

Este é um **piloto para demonstração comercial**: os dados são fictícios e as
integrações (DMS, pagamento, mobilidade) são simuladas por trás de uma camada
de conectores, pensada para que, em produção, cada uma seja substituída pela
integração real com o DMS e demais sistemas já usados pela concessionária
(ex.: Tekion, CDK, Reynolds & Reynolds, gateway de pagamento, Uber for
Business).

## Áreas do app

- **`/`** — página institucional para apresentar o produto.
- **`/tower`** — torre de controle: KPIs da oficina, funil por etapa, tabela
  de OS com filtros, painel de detalhe por OS (avançar etapa, atribuir
  técnico, cobrar pagamento).
- **`/portal`** e **`/portal/[ro]`** — portal do cliente: consulta por número
  da OS, linha do tempo do serviço, pagamento online (Pix/cartão simulados) e
  solicitação de corrida.
- **`/integrations`** — status dos conectores (DMS, pagamento, mobilidade,
  peças) que a torre de controle se integraria em produção.

## Stack

Next.js (App Router) + TypeScript + Tailwind CSS + Zustand (estado
persistido em `localStorage`, o que mantém a torre de controle e o portal do
cliente sincronizados entre abas do navegador durante a demo).

## Rodando localmente

```bash
npm install
npm run dev
```

Abra `http://localhost:3000`. Para reiniciar os dados de demonstração, use o
botão "Reiniciar dados de demonstração" na torre de controle.

## Build de produção

```bash
npm run build
npm run start
```
