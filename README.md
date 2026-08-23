# CXI Dashboard

Dashboard interativo para visualização da performance de vendas e atendimento com base em dados de satisfação do cliente (CXI).

![Dashboard Screenshot](https://via.placeholder.com/800x400?text=CXI+Dashboard+Sample)

---

## 📊 Funcionalidades

- Filtros interativos por ano, mês, consultor e assessor
- Gráficos com média de pontuação por consultor e por pergunta
- Cores condicionais por desempenho (vermelho, amarelo, verde)
- Integração com Google Sheets (importação automática)
- Compartilhamento com `ngrok`

---

## 🚀 Como rodar o projeto

### Pré-requisitos

- Python 3.8+
- `pip` instalado

### Instalação

1. Clone este repositório:

```bash
git clone https://github.com/marchlc/dashboard-cxi.git
cd dashboard-cxi
```

2. Instale as dependências:

```bash
pip install -r requirements.txt
```

3. Rode o dashboard de CXI:

```bash
python Dashboard.py
```

---

# RevOps KPI Dashboard

Segundo app deste repositório: você envia uma planilha Excel (ou CSV) **já
tratada** — com dados de negócios/funil de vendas e, opcionalmente, de
receita recorrente — e o app calcula e traduz automaticamente os principais
KPIs usados por times de RevOps. Quando a planilha não tem dados
suficientes para algum KPI, o card explica o conceito, a fórmula e
exatamente o que falta, em vez de simplesmente omiti-lo.

Existem duas implementações desse app no repositório:

- **`web/` (recomendado)** — dashboard moderno em React + TypeScript +
  Tailwind, responsivo para mobile e desktop, instalável como PWA. Todo o
  processamento acontece no navegador, sem backend. Ver [`web/README.md`](./web/README.md).
- **`revops_app/` (Python/Dash)** — versão original, mesma lógica de
  cálculo, interface server-rendered via Dash. Descrita abaixo.

## Rodando a versão web (React)

```bash
cd web
npm install
npm run dev
```

## Rodando a versão Python/Dash

```bash
pip install -r requirements.txt
python run_revops_dashboard.py
```

Acesse `http://localhost:8060`.

Para gerar uma planilha de exemplo (dados sintéticos de deals + receita
recorrente) e testar o fluxo completo:

```bash
python -m revops_app.tests.sample_data
```

Isso cria `sample_revops_data.xlsx` na raiz do repositório.

## Como usar

1. Arraste o arquivo `.xlsx`/`.xls`/`.csv` na área de upload.
2. O app lê todas as planilhas do arquivo e tenta identificar
   automaticamente qual é a planilha de **negócios/funil (deals)** e qual é
   a de **receita recorrente**. Você pode corrigir a escolha nos dois
   dropdowns exibidos.
3. Se necessário, expanda "Parâmetros opcionais" para informar dados que
   normalmente não vêm em uma planilha de deals/receita (meta restante do
   período, CAC, investimento em vendas/marketing, margem bruta).
4. Clique em **Gerar dashboard**.

O painel "Como o app interpretou suas colunas" mostra o mapeamento
detectado (qual coluna da sua planilha virou "amount", "stage", "mrr" etc.)
para dar transparência sobre os números calculados.

## Colunas reconhecidas automaticamente

O app usa um dicionário de sinônimos em português e inglês para detectar
colunas — não é necessário nomear as colunas de um jeito específico. Exemplos:

**Planilha de negócios / funil**
`Deal ID`, `Stage`/`Etapa`, `Amount`/`Valor`, `Created Date`/`Data de Criação`,
`Close Date`/`Data de Fechamento`, `Status`/`Won`/`Lost`, `Owner`/`Vendedor`,
`Forecast Amount`, `Quota`/`Meta`.

**Planilha de receita recorrente**
`Customer ID`/`Cliente`, `Month`/`Mês` (para permitir séries temporais),
`MRR`/`ARR`, `Churned`/`Cancelado`, `Expansion`, `Contraction`,
`Marketing Spend`, `Sales Spend`, `New Customer`.

## KPIs calculados

**Funil comercial (qualquer segmento):** Win rate, Conversão por estágio,
Pipeline coverage, Sales cycle length, Forecast accuracy, Quota attainment,
Average deal size / ACV.

**Receita recorrente (SaaS/assinatura):** ARR/MRR, NRR, GRR, CAC payback
period, Magic number.

**Transversais:** CAC, CLTV, LTV:CAC ratio, Churn rate (vira taxa de
recompra em negócios transacionais sem MRR), Health score (estimado a
partir de sinais disponíveis quando não há uma coluna pronta), Revenue per rep.

Cada KPI mostra a fórmula usada e, quando a planilha não permite calculá-lo,
explica o que falta em vez de esconder o card.
