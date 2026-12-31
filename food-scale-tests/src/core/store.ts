export interface Entry { name: string; at: string; }
const KEY = 'food-scale:test';
const valid = (d: any): d is { schemaVersion: 1; entries: Entry[] } =>
  d?.schemaVersion === 1 && Array.isArray(d.entries) && d.entries.every((e: any) => typeof e?.name === 'string' && typeof e?.at === 'string');
function parse(text: string) {
  const data = JSON.parse(text);
  if (!valid(data)) throw new Error('Data is not in the expected format; nothing was changed');
  return data;
}
export const store = {
  export: () => localStorage.getItem(KEY) ?? '{"schemaVersion":1,"entries":[]}',
  list: () => parse(store.export()).entries,
  add(name: string) {
    const entries = [...store.list(), { name, at: new Date().toISOString() }];
    localStorage.setItem(KEY, JSON.stringify({ schemaVersion: 1, entries }));
  },
  import(text: string) { localStorage.setItem(KEY, JSON.stringify(parse(text))); },
};
