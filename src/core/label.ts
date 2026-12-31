export interface Line { text: string; x: number; y: number; h: number; }
export const FIELDS = {
  serving: /(?:per|pour|serving)\b.*?(\d+(?:[.,]\d+)?)\s*(g|ml)\b/i,
  calories: /calories\D{0,12}?(\d+)/i,
  fat: /^(?!.*(?:satur|trans)).*?(?:fat|lipides)\D*?(\d+(?:[.,]\d+)?)\s*(g)\b/i,
  saturated: /satur\D*?(\d+(?:[.,]\d+)?)\s*(g)\b/i,
  carbs: /(?:carbohydrate|glucides)\D*?(\d+(?:[.,]\d+)?)\s*(g)\b/i,
  fibre: /(?:fibre|fiber)\D*?(\d+(?:[.,]\d+)?)\s*(g)\b/i,
  sugars: /(?:sugars|sucres)\D*?(\d+(?:[.,]\d+)?)\s*(g)\b/i,
  protein: /(?:protein|prot[eé]ines)\D*?(\d+(?:[.,]\d+)?)\s*(g)\b/i,
  cholesterol: /chol[eo]st\D*?(\d+)\s*(mg)\b/i,
  sodium: /sodium\D*?(\d+)\s*(mg)\b/i,
};
export type Field = keyof typeof FIELDS;

/** Joins pieces on the same printed row, then matches each field. One frame only. */
export function read(lines: Line[]): Partial<Record<Field, string>> {
  const rows: Line[][] = [];
  for (const l of [...lines].sort((a, b) => a.y - b.y)) {
    const row = rows.find(r => Math.abs(r[0].y - l.y) < Math.min(r[0].h, l.h) * 0.6);
    row ? row.push(l) : rows.push([l]);
  }
  const found: Partial<Record<Field, string>> = {};
  for (const row of rows) {
    const text = row.sort((a, b) => a.x - b.x).map(l => l.text).join(' ');
    for (const key of Object.keys(FIELDS) as Field[]) {
      const m = text.match(FIELDS[key]);
      if (m) found[key] = `${m[1].replace(',', '.')} ${m[2] ?? ''}`.trim();
    }
  }
  return found;
}

export class Votes {
  private counts: Partial<Record<Field, Map<string, number>>> = {};
  add(found: Partial<Record<Field, string>>) {
    for (const [k, v] of Object.entries(found) as [Field, string][]) {
      const m = (this.counts[k] ??= new Map());
      m.set(v, (m.get(v) ?? 0) + 1);
    }
  }
  best(k: Field) {
    const [a, b] = [...(this.counts[k] ?? [])].sort((x, y) => y[1] - x[1]);
    return a && { value: a[0], count: a[1], locked: a[1] >= 3 && a[1] >= 2 * (b?.[1] ?? 0) };
  }
  clear(k: Field) { delete this.counts[k]; }
}
