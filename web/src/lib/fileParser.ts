import type { CellValue, Row as ExcelRow } from "exceljs";
import Papa from "papaparse";
import type { Row } from "./types";

export type ParsedWorkbook = Record<string, Row[]>;

function extractCellValue(value: CellValue): unknown {
  if (value === null || value === undefined) return null;
  if (value instanceof Date) return value;
  if (typeof value === "object") {
    if ("richText" in value) return value.richText.map((t) => t.text).join("");
    if ("text" in value) return (value as { text: unknown }).text;
    if ("result" in value) return extractCellValue((value as { result: CellValue }).result);
    if ("error" in value) return null;
    if ("hyperlink" in value) return (value as { text?: unknown; hyperlink: unknown }).text ?? value.hyperlink;
  }
  return value;
}

/** Row.values is 1-indexed with a padding hole at index 0, and in rare
 * cases a keyed object instead of a real array — normalize both to a
 * plain 0-indexed array of cell values. */
function rowValuesArray(row: ExcelRow): CellValue[] {
  const v = row.values;
  if (Array.isArray(v)) return v.slice(1);
  const numericKeys = Object.keys(v)
    .map(Number)
    .filter((n) => Number.isInteger(n) && n >= 1);
  const maxKey = numericKeys.length ? Math.max(...numericKeys) : 0;
  const arr: CellValue[] = [];
  for (let i = 1; i <= maxKey; i++) arr.push(v[i] ?? null);
  return arr;
}

async function parseCsvLike(file: File, delimiter?: string): Promise<ParsedWorkbook> {
  const text = await file.text();
  const parsed = Papa.parse<Row>(text, { header: true, skipEmptyLines: true, delimiter });
  const rows = parsed.data.filter((row) => Object.values(row).some((v) => v !== null && v !== undefined && v !== ""));
  if (rows.length === 0) throw new Error("A planilha enviada não contém dados.");
  return { Planilha: rows };
}

async function parseExcel(file: File): Promise<ParsedWorkbook> {
  // Loaded lazily: exceljs is the heaviest dependency and is only needed
  // once the user actually uploads an .xlsx file.
  const { Workbook } = await import("exceljs");
  const buffer = await file.arrayBuffer();
  const workbook = new Workbook();
  await workbook.xlsx.load(buffer);

  const result: ParsedWorkbook = {};
  workbook.eachSheet((worksheet) => {
    const rows: Row[] = [];
    let headers: string[] = [];
    let headerSeen = false;

    worksheet.eachRow((row) => {
      const values = rowValuesArray(row);
      if (!headerSeen) {
        headers = values.map((v, i) => {
          const extracted = extractCellValue(v);
          const s = extracted === null || extracted === undefined ? "" : String(extracted).trim();
          return s === "" ? `Coluna ${i + 1}` : s;
        });
        headerSeen = true;
        return;
      }
      const obj: Row = {};
      let hasValue = false;
      headers.forEach((h, i) => {
        const v = extractCellValue(values[i]);
        if (v !== null && v !== undefined && v !== "") hasValue = true;
        obj[h] = v;
      });
      if (hasValue) rows.push(obj);
    });

    if (headers.length > 0 && rows.length > 0) {
      result[worksheet.name] = rows;
    }
  });

  if (Object.keys(result).length === 0) throw new Error("A planilha enviada não contém dados.");
  return result;
}

/** Parses an uploaded File (xlsx/xlsm/csv/tsv) entirely client-side into
 * `{ sheetName: rows[] }`. Never sends the file anywhere. */
export async function parseWorkbookFile(file: File): Promise<ParsedWorkbook> {
  const name = file.name.toLowerCase();
  if (name.endsWith(".csv")) return parseCsvLike(file, ",");
  if (name.endsWith(".tsv")) return parseCsvLike(file, "\t");
  if (name.endsWith(".xlsx") || name.endsWith(".xlsm")) return parseExcel(file);

  throw new Error(
    "Formato de arquivo não suportado. Envie um arquivo .xlsx ou .csv já tratado no Excel " +
      "(sem células mescladas, com uma linha de cabeçalho)."
  );
}
