import { useMemo, useState } from "react";
import { UploadDropzone } from "./components/UploadDropzone";
import { ConfigPanel, EMPTY_INPUTS, NONE_OPTION, toKpiInputs, type RawInputs } from "./components/ConfigPanel";
import { CategorySection } from "./components/CategorySection";
import { DetectionPanel } from "./components/DetectionPanel";
import { DarkModeToggle } from "./components/DarkModeToggle";
import { Alert } from "./components/ui/Alert";
import { parseWorkbookFile, type ParsedWorkbook } from "./lib/fileParser";
import { classifySheet, computeAll, detectionSummary } from "./lib/kpiEngine";
import { CATEGORY_SUBTITLES, kpisByCategory } from "./lib/kpiDefinitions";
import type { DetectionSummary, KPIResult } from "./lib/types";

interface UploadState {
  fileName: string;
  sheets: ParsedWorkbook;
}

function slugify(s: string): string {
  return s
    .toLowerCase()
    .normalize("NFKD")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/(^-|-$)/g, "");
}

export default function App() {
  const [uploaded, setUploaded] = useState<UploadState | null>(null);
  const [dealsSheet, setDealsSheet] = useState<string>(NONE_OPTION);
  const [revenueSheet, setRevenueSheet] = useState<string>(NONE_OPTION);
  const [inputs, setInputs] = useState<RawInputs>(EMPTY_INPUTS);
  const [results, setResults] = useState<Record<string, KPIResult> | null>(null);
  const [detection, setDetection] = useState<DetectionSummary | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const grouped = useMemo(() => kpisByCategory(), []);

  async function handleFile(file: File) {
    setBusy(true);
    setError(null);
    setResults(null);
    try {
      const sheets = await parseWorkbookFile(file);
      const sheetNames = Object.keys(sheets);
      let guessDeals = NONE_OPTION;
      let guessRevenue = NONE_OPTION;
      for (const name of sheetNames) {
        const role = classifySheet(Object.keys(sheets[name][0] ?? {}));
        if (role === "deals" && guessDeals === NONE_OPTION) guessDeals = name;
        else if (role === "revenue" && guessRevenue === NONE_OPTION) guessRevenue = name;
      }
      if (guessDeals === NONE_OPTION && guessRevenue === NONE_OPTION && sheetNames.length > 0) {
        guessDeals = sheetNames[0];
      }
      setUploaded({ fileName: file.name, sheets });
      setDealsSheet(guessDeals);
      setRevenueSheet(guessRevenue);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Não foi possível ler o arquivo enviado.");
    } finally {
      setBusy(false);
    }
  }

  function handleGenerate() {
    if (!uploaded) return;
    const dealsRows = dealsSheet !== NONE_OPTION ? uploaded.sheets[dealsSheet] : null;
    const revenueRows = revenueSheet !== NONE_OPTION ? uploaded.sheets[revenueSheet] : null;
    setResults(computeAll(dealsRows, revenueRows, toKpiInputs(inputs)));
    setDetection(detectionSummary(dealsRows, revenueRows));
  }

  const sheetNames = uploaded ? Object.keys(uploaded.sheets) : [];
  const totalRows = uploaded ? Object.values(uploaded.sheets).reduce((a, rows) => a + rows.length, 0) : 0;

  return (
    <div className="min-h-screen">
      <header className="sticky top-0 z-10 border-b border-slate-200 bg-slate-50/90 backdrop-blur dark:border-slate-800 dark:bg-slate-950/90">
        <div className="mx-auto flex max-w-6xl items-center justify-between px-4 py-3 sm:px-6">
          <div className="flex items-center gap-2">
            <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-blue-600 text-white">
              <svg viewBox="0 0 24 24" className="h-4 w-4" fill="none" stroke="currentColor" strokeWidth={2.5}>
                <path d="M4 20V12M12 20V6M20 20V9" strokeLinecap="round" strokeLinejoin="round" />
              </svg>
            </div>
            <span className="text-sm font-bold sm:text-base">RevOps KPI Dashboard</span>
          </div>
          <DarkModeToggle />
        </div>
        {results && (
          <nav className="scrollbar-none mx-auto flex max-w-6xl gap-2 overflow-x-auto px-4 pb-3 sm:px-6">
            {Object.keys(grouped).map((cat) => (
              <a
                key={cat}
                href={`#${slugify(cat)}`}
                className="shrink-0 rounded-full bg-white px-3 py-1.5 text-xs font-medium text-slate-600 shadow-sm ring-1 ring-slate-200 hover:bg-slate-100 dark:bg-slate-900 dark:text-slate-300 dark:ring-slate-800 dark:hover:bg-slate-800"
              >
                {cat}
              </a>
            ))}
          </nav>
        )}
      </header>

      <main className="mx-auto max-w-6xl px-4 py-6 sm:px-6">
        <div className="mb-5">
          <p className="text-sm text-slate-600 dark:text-slate-400">
            Envie a planilha do Excel já tratada (dados de negócios/funil e, se houver, de receita recorrente) e o
            app calcula e traduz os principais KPIs de RevOps automaticamente. Quando algum KPI não puder ser
            calculado com os dados enviados, o card explica o conceito, a fórmula e o que falta para calculá-lo.
            Tudo roda no seu navegador — o arquivo nunca sai do seu dispositivo.
          </p>
        </div>

        <UploadDropzone onFile={handleFile} disabled={busy} />

        {error && (
          <Alert tone="danger" className="mt-3">
            {error}
          </Alert>
        )}
        {uploaded && !error && (
          <Alert tone="success" className="mt-3">
            Arquivo '{uploaded.fileName}' carregado: {sheetNames.length} planilha(s), {totalRows} linhas no total.
            Confira o mapeamento abaixo e clique em "Gerar dashboard".
          </Alert>
        )}

        {uploaded && (
          <ConfigPanel
            sheetNames={sheetNames}
            dealsSheet={dealsSheet}
            revenueSheet={revenueSheet}
            onDealsSheetChange={setDealsSheet}
            onRevenueSheetChange={setRevenueSheet}
            inputs={inputs}
            onInputsChange={setInputs}
            onGenerate={handleGenerate}
          />
        )}

        {results && detection && (
          <div className="mt-4">
            <DetectionPanel detection={detection} />
            {Object.entries(grouped).map(([category, defs]) =>
              defs.length === 0 ? null : (
                <CategorySection
                  key={category}
                  id={slugify(category)}
                  title={category}
                  subtitle={CATEGORY_SUBTITLES[category]}
                  defs={defs}
                  results={results}
                />
              )
            )}
          </div>
        )}

        <footer className="mt-12 pb-8 text-center text-xs text-slate-400">
          RevOps KPI Dashboard — processamento 100% local no navegador.
        </footer>
      </main>
    </div>
  );
}
