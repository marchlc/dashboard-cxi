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

- **`/`** — página institucional para apresentar o produto (pública).
- **`/login`** — acesso da equipe da concessionária.
- **`/tower`** — torre de controle (requer login): KPIs da oficina, funil por
  etapa, tabela de OS com filtros, painel de detalhe por OS (avançar etapa,
  atribuir técnico, cobrar pagamento).
- **`/integrations`** — status dos conectores (DMS, pagamento, mobilidade,
  peças) que a torre de controle se integraria em produção (requer login).
- **`/portal`** e **`/portal/[ro]`** — portal do cliente (público, mas cada OS
  exige verificação): consulta por número da OS + últimos 4 dígitos do
  telefone, linha do tempo do serviço, pagamento online (Pix/cartão
  simulados) e solicitação de corrida.

## Segurança

O app foi desenhado para que dados de uma OS — do dealer e do cliente — só
cheguem a quem tem autorização para vê-los, tanto no servidor quanto no
navegador:

- **Nenhum dado sensível vive no cliente.** As ordens de serviço ficam
  apenas no servidor (`src/server/db.ts`); o navegador só recebe o que a tela
  atual precisa mostrar. Não há mais `localStorage`/estado global com a base
  inteira, como em uma primeira versão deste protótipo — cada visitante só
  recebe a fração de dados autorizada para ele.
- **Torre de controle exige login.** Sessão assinada (HMAC) em cookie
  `httpOnly`, verificada tanto no `proxy.ts` (redireciona cedo, por UX) quanto
  dentro de cada Server Action e função do DAL (`src/server/dal.ts`) que toca
  dados — a proteção não depende de um único ponto.
- **Portal do cliente exige RO + telefone.** Sem isso, `/portal/[ro]` nunca
  revela dados — inclusive para outra OS enquanto uma já está verificada
  (sessão do portal é assinada e amarrada a um único número de OS, expira em
  45 min). O que a tela do cliente recebe é um DTO enxuto
  (`CustomerOrderView`): sem VIN completo, sem IDs internos do DMS, sem dados
  de outros clientes.
- **Toda mutação é uma Server Action** (`src/server/actions.ts`) — nunca uma
  rota de API aberta. Isso dá, de graça, verificação de método (só `POST`) e
  checagem de `Origin`/`Host` pelo Next.js (proteção contra CSRF).
- **Validação de entrada com `zod`** em todo limite do servidor
  (`src/server/validation.ts`): login, consulta do portal, IDs de OS/técnico.
- **Rate limiting** (`src/server/rate-limit.ts`) em login e consulta do
  portal, para dificultar força bruta.
- **Cabeçalhos de segurança**: CSP estrita com nonce por requisição (gerada
  em `src/proxy.ts`), `X-Frame-Options`, `X-Content-Type-Options`,
  `Referrer-Policy`, `Permissions-Policy` e HSTS (`next.config.ts`).
- **Senhas com `scrypt`+salt**, comparação em tempo constante
  (`src/server/crypto.ts`) — nunca texto puro.

Isso não substitui uma auditoria de segurança completa antes de um piloto
real com dados de clientes de verdade, mas cobre os vazamentos óbvios de um
protótipo client-only: qualquer visitante lendo a base inteira pelo
DevTools, ou acessando a OS de outra pessoa só trocando o número na URL.

### Variáveis de ambiente

| Variável | Obrigatória | Descrição |
| --- | --- | --- |
| `AUTH_SECRET` | Em produção | Segredo para assinar sessões. Gere com `openssl rand -base64 32`. Sem isso, o app recusa iniciar em produção. |
| `AUTH_EMAIL` | Não | E-mail da conta de demonstração da equipe. Padrão: `gerente@oficina.demo`. |
| `AUTH_PASSWORD` | Recomendada em produção | Senha da conta de demonstração. Sem ela, usa uma senha padrão — troque antes de qualquer apresentação real. |

## Stack

Next.js (App Router) + TypeScript + Tailwind CSS. Sem estado global no
cliente: cada página busca os dados pelo servidor (Server Components) e toda
mutação passa por Server Actions com sua própria checagem de autorização.

## Rodando localmente

```bash
npm install
npm run dev
```

Abra `http://localhost:3000`. Login padrão de demonstração:
`gerente@oficina.demo` / `TorreControle#2026` (ou o que você definir em
`AUTH_EMAIL`/`AUTH_PASSWORD`). Para reiniciar os dados de demonstração, use o
botão "Reiniciar dados de demonstração" na torre de controle.

## Build de produção

```bash
export AUTH_SECRET=$(openssl rand -base64 32)
export AUTH_EMAIL="seu-email@dealer.com"
export AUTH_PASSWORD="uma-senha-forte"
npm run build
npm run start
```
