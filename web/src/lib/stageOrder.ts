import { normalizeText } from "./textUtils";

export const CANONICAL_STAGE_ORDER: string[][] = [
  ["lead", "novo", "new"],
  ["mql", "marketing qualified"],
  ["contact", "contato", "contatado", "contacted"],
  ["sql", "sales qualified", "qualified", "qualificado"],
  ["discovery", "diagnostico", "descoberta"],
  ["meeting", "reuniao", "demo", "demonstracao"],
  ["proposal", "proposta"],
  ["negotiation", "negociacao"],
  ["contract", "contrato"],
  ["closed won", "won", "ganho", "fechado ganho"],
];

function canonicalRank(stage: string): number | null {
  const n = normalizeText(stage);
  for (let i = 0; i < CANONICAL_STAGE_ORDER.length; i++) {
    if (CANONICAL_STAGE_ORDER[i].some((g) => n.includes(g))) return i;
  }
  return null;
}

function isWonLabel(stage: string): boolean {
  const n = normalizeText(stage);
  return n.includes("won") || n.includes("ganho");
}

function isLostLabel(stage: string): boolean {
  const n = normalizeText(stage);
  return n.includes("lost") || n.includes("perdid");
}

/** Orders distinct stage labels earliest -> latest (see kpi_engine.py for rationale). */
export function inferStageOrder(stageValues: string[]): string[] {
  const counts = new Map<string, number>();
  for (const s of stageValues) {
    if (s === null || s === undefined || s === "") continue;
    counts.set(s, (counts.get(s) ?? 0) + 1);
  }
  const stages = [...counts.keys()];

  const lost = stages.filter(isLostLabel);
  const remaining = stages.filter((s) => !lost.includes(s));

  const known = remaining.map((s) => ({ stage: s, rank: canonicalRank(s) }));
  const ranked = known
    .filter((k) => k.rank !== null)
    .sort((a, b) => (a.rank as number) - (b.rank as number));
  const unranked = known.filter((k) => k.rank === null).map((k) => k.stage);
  const unrankedSorted = unranked.sort((a, b) => (counts.get(b) ?? 0) - (counts.get(a) ?? 0));

  const won = unrankedSorted.filter(isWonLabel);
  const unrankedNonWon = unrankedSorted.filter((s) => !won.includes(s));

  const orderedNonWon = ranked.filter((k) => !isWonLabel(k.stage)).map((k) => k.stage);
  const orderedWon = ranked.filter((k) => isWonLabel(k.stage)).map((k) => k.stage);

  return [...orderedNonWon, ...unrankedNonWon, ...orderedWon, ...won];
}
