export function groupBy<T, K>(items: T[], keyFn: (item: T) => K): Map<K, T[]> {
  const map = new Map<K, T[]>();
  for (const item of items) {
    const key = keyFn(item);
    const bucket = map.get(key);
    if (bucket) bucket.push(item);
    else map.set(key, [item]);
  }
  return map;
}

export function sumBy<T>(items: T[], valueFn: (item: T) => number | null | undefined): number {
  let total = 0;
  for (const item of items) {
    const v = valueFn(item);
    if (v !== null && v !== undefined && Number.isFinite(v)) total += v;
  }
  return total;
}

export function meanBy<T>(items: T[], valueFn: (item: T) => number | null | undefined): number | null {
  const values: number[] = [];
  for (const item of items) {
    const v = valueFn(item);
    if (v !== null && v !== undefined && Number.isFinite(v)) values.push(v);
  }
  if (values.length === 0) return null;
  return values.reduce((a, b) => a + b, 0) / values.length;
}

export function uniqueValues<T, K>(items: T[], keyFn: (item: T) => K): K[] {
  return [...new Set(items.map(keyFn))];
}

export function maxBy<T>(items: T[], valueFn: (item: T) => number | null | undefined): number | null {
  const values: number[] = [];
  for (const item of items) {
    const v = valueFn(item);
    if (v !== null && v !== undefined && Number.isFinite(v)) values.push(v);
  }
  if (values.length === 0) return null;
  return Math.max(...values);
}
