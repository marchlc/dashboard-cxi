export function fmtPct(x: number, digits = 1): string {
  return `${(x * 100).toFixed(digits)}%`;
}

export function fmtMoney(x: number): string {
  const sign = x < 0 ? "-" : "";
  const abs = Math.abs(x);
  if (abs >= 1_000_000) return `${sign}R$ ${(abs / 1_000_000).toFixed(2)}M`;
  if (abs >= 1_000) return `${sign}R$ ${(abs / 1_000).toFixed(1)}K`;
  return `${sign}R$ ${abs.toFixed(0)}`;
}

export function fmtNum(x: number): string {
  return Math.round(x)
    .toString()
    .replace(/\B(?=(\d{3})+(?!\d))/g, ".");
}

export function fmtDays(x: number): string {
  return `${x.toFixed(0)} dias`;
}

export function fmtMonths(x: number): string {
  return `${x.toFixed(1)} meses`;
}

export function fmtRatio(x: number): string {
  return `${x.toFixed(1)}x`;
}
