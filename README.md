# Dashboard Financiero

Painel de finanças pessoais em **Next.js + shadcn/ui**, conectado a um arquivo **Excel (.xlsx) ou CSV**.
Você lança tudo pelo dashboard — ingresos, gastos fijos/variables, ahorro, metas e presupuesto —
e cada mudança é **salva automaticamente** no seu arquivo. O fluxo é **dashboard → arquivo** (não o contrário).
O arquivo funciona como o "banco de dados": o Chrome lembra qual é, então ao voltar ao site ele
reconecta sozinho (não precisa adicionar de novo).

UI em espanhol · moeda Lempira (L).

## Stack

- Next.js 16 (App Router) + React 19
- Tailwind CSS v4 + shadcn/ui (Base UI)
- Recharts (gráficos) · Zustand (estado) · SheetJS/xlsx (Excel) · File System Access API (auto-save no arquivo)

## Rodar (precisa de Node 18+, recomendado 20)

```bash
nvm use            # usa o Node 20 do .nvmrc
npm install        # só na primeira vez
npm run dev        # abre em http://localhost:3000
```

> O `node` padrão da máquina é o 16, que **não** roda o Next 16. Use `nvm use` (ou `nvm use 20`) antes.

## Como usar

1. **Lançar movimentos** — preencha Fecha / Tipo / Categoría / Monto e clique **Agregar**.
   Edite ou apague na tabela "Movimientos del mes".
2. **Conectar ao Excel/CSV** (Chrome ou Edge):
   - **Crear archivo** → escolhe onde salvar um `Finanzas.xlsx` novo (também pode escolher `.csv`).
   - **Conectar** → liga a um arquivo `.xlsx` ou `.csv` já existente (detecta pela extensão).
   - A partir daí, **toda** alteração grava sozinha no arquivo (indicador "Guardado").
   - O app **lembra** o arquivo entre sessões e reconecta sozinho (re-pede permissão se necessário).
3. **Exportar** — baixa uma cópia em **Excel (.xlsx)** ou **CSV (.csv)** a qualquer momento
   (funciona em todos os navegadores, inclusive Safari/Firefox, que não têm o auto-save direto no arquivo).
4. **Administrar** — gerencie tipos (cada um conta como Ingreso ou Gasto), categorías e metas de ahorro.

## O que o dashboard mostra

- KPIs: Ingresos · Gastos · Ahorro · % de ahorro (do mês selecionado).
- Distribución de gastos (donut por tipo) e Evolución del ahorro (últimos 6 meses).
- Gastos por categoría, Metas de ahorro (com progresso editável) e Control de presupuesto.
- Tabela de movimentos do mês, com seletor de mês no topo.

Os dados ficam no `localStorage` (cache de trabalho) e, quando há um arquivo conectado,
espelhados nele. O **.xlsx** usa 3 abas: `Movimientos`, `Config` (metas + presupuesto) e
`Listas` (tipos + categorías). O **.csv** guarda o ledger `Fecha, Tipo, Naturaleza, Categoría,
Descripción, Monto` + uma seção de configuração (`# TIPO/# CATEGORIA/# META/# PRESUPUESTO`).
Os dois fazem round-trip completo (ler de volta restaura tudo).
