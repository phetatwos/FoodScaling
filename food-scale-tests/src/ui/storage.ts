import { $ } from './common';
import { store } from '../core/store';
const say = (t: string) => { $('storage-page-status').textContent = t; };
function attempt(task: () => void) { try { task(); render(); } catch (e) { say(`Failed: ${(e as Error).message}`); } }
function render() {
  $('storage-page-list').replaceChildren(...store.list().map(e => {
    const li = document.createElement('li');
    li.dataset.ui = 'storage-page-list-row'; li.dataset.key = e.at;
    li.textContent = `${e.name} (${new Date(e.at).toLocaleString()})`;
    return li;
  }));
}
const name = $<HTMLInputElement>('storage-page-name');
$('storage-page-add').onclick = () => attempt(() => { store.add(name.value || 'Test'); name.value = ''; say('Saved'); });
$('storage-page-export').onclick = () => {
  const a = document.createElement('a');
  a.href = URL.createObjectURL(new Blob([store.export()], { type: 'application/json' }));
  a.download = 'food-scale-backup.json'; a.click();
};
const file = $<HTMLInputElement>('storage-page-import');
file.onchange = async () => {
  const text = await file.files?.[0]?.text();
  if (text) attempt(() => { store.import(text); say('Restored'); });
  file.value = '';
};
attempt(() => {});
