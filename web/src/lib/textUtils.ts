const COMBINING_DIACRITICS = new RegExp("[̀-ͯ]", "g");

export function normalizeText(value: unknown): string {
  const s = value === null || value === undefined ? "" : String(value);
  return s
    .trim()
    .toLowerCase()
    .normalize("NFKD")
    .replace(COMBINING_DIACRITICS, "")
    .replace(/[^a-z0-9]+/g, " ")
    .trim();
}

export function coerceNumeric(value: unknown): number | null {
  if (value === null || value === undefined) return null;
  if (typeof value === "number") return Number.isFinite(value) ? value : null;
  if (value instanceof Date) return null;
  let s = String(value).trim();
  if (s === "" || ["nan", "none", "n/a", "-"].includes(s.toLowerCase())) return null;
  const isPct = s.includes("%");
  s = s.replace(/[^0-9,.-]/g, "");
  if (s === "" || s === "-") return null;

  if (s.includes(",") && s.includes(".")) {
    if (s.lastIndexOf(",") > s.lastIndexOf(".")) {
      s = s.replace(/\./g, "").replace(",", ".");
    } else {
      s = s.replace(/,/g, "");
    }
  } else if (s.includes(",")) {
    const decimals = s.split(",").pop() ?? "";
    if (decimals.length === 2) {
      s = s.replace(",", ".");
    } else {
      s = s.replace(/,/g, "");
    }
  }

  const val = Number(s);
  if (!Number.isFinite(val)) return null;
  return isPct ? val / 100 : val;
}

/** Best-effort date parsing mirroring pandas.to_datetime(dayfirst=False). */
export function coerceDate(value: unknown): Date | null {
  if (value === null || value === undefined || value === "") return null;
  if (value instanceof Date) return Number.isNaN(value.getTime()) ? null : value;
  if (typeof value === "number") {
    // Excel serial date (days since 1899-12-30)
    const ms = (value - 25569) * 86400 * 1000;
    const d = new Date(ms);
    return Number.isNaN(d.getTime()) ? null : d;
  }
  const s = String(value).trim();
  if (!s) return null;

  const isoLike = /^\d{4}-\d{1,2}-\d{1,2}/;
  if (isoLike.test(s)) {
    const d = new Date(s);
    return Number.isNaN(d.getTime()) ? null : d;
  }

  const slashMatch = s.match(/^(\d{1,2})[/-](\d{1,2})[/-](\d{4})(?:[ T](\d{1,2}):(\d{2}))?/);
  if (slashMatch) {
    const [, a, b, year, hh, mm] = slashMatch;
    let month = Number(a);
    let day = Number(b);
    if (month > 12 && day <= 12) {
      [month, day] = [day, month];
    }
    if (month >= 1 && month <= 12 && day >= 1 && day <= 31) {
      const d = new Date(Number(year), month - 1, day, hh ? Number(hh) : 0, mm ? Number(mm) : 0);
      return Number.isNaN(d.getTime()) ? null : d;
    }
  }

  const generic = new Date(s);
  return Number.isNaN(generic.getTime()) ? null : generic;
}

const TRUE_TOKENS = new Set([
  "true", "1", "yes", "y", "sim", "s", "won", "ganho", "fechado ganho",
  "closed won", "churned", "cancelado", "cancelled", "canceled", "verdadeiro",
]);
const FALSE_TOKENS = new Set([
  "false", "0", "no", "n", "nao", "lost", "perdido",
  "fechado perdido", "closed lost", "falso", "aberto", "open",
]);

/** Returns true/false, or null when the value can't be classified. */
export function coerceBool(value: unknown): boolean | null {
  if (typeof value === "boolean") return value;
  if (typeof value === "number") return Number.isNaN(value) ? null : Boolean(value);
  const n = normalizeText(value);
  if (TRUE_TOKENS.has(n)) return true;
  if (FALSE_TOKENS.has(n)) return false;
  return null;
}
