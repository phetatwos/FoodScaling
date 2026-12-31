import { $ } from './common';
import { FIELDS, read, Votes, type Field } from '../core/label';
import { createReader, type Reader } from '../core/ocr';
const video = $<HTMLVideoElement>('scanner-page-video');
const engine = $<HTMLSelectElement>('scanner-page-engine');
const start = $<HTMLButtonElement>('scanner-page-start');
const say = (t: string) => { $('scanner-page-status').textContent = t; };
const votes = new Votes();
const readers: Record<string, Promise<Reader>> = {};
let run = 0, busy = false;

function render() {
  $('scanner-page-fields').replaceChildren(...(Object.keys(FIELDS) as Field[]).map(k => {
    const li = document.createElement('li'), b = votes.best(k);
    li.dataset.ui = `scanner-page-fields-${k}`;
    li.textContent = `${k}: ${b ? `${b.value} ${b.locked ? '✓' : `(${b.count} of 3)`}` : '—'}`;
    li.onclick = () => { votes.clear(k); render(); };
    return li;
  }));
}

async function process(image: HTMLCanvasElement) {
  busy = true;
  try {
    const name = engine.value;
    say(`Reading with ${name} (the first time downloads it)…`);
    const reader = await (readers[name] ??= createReader(name).catch(e => { delete readers[name]; throw e; }));
    const t = performance.now();
    const lines = await reader(image);
    say(`Read took ${((performance.now() - t) / 1000).toFixed(1)} s`);
    $('scanner-page-raw').textContent = lines.map(l => l.text).join('\n');
    votes.add(read(lines)); render();
  } finally { busy = false; }
}

function grab(source: CanvasImageSource, x: number, y: number, w: number, h: number) {
  const canvas = document.createElement('canvas');
  const s = Math.min(1, 1280 / Math.max(w, h));
  canvas.width = w * s; canvas.height = h * s;
  canvas.getContext('2d')!.drawImage(source, x, y, w, h, 0, 0, canvas.width, canvas.height);
  return canvas;
}

function stop() {
  run++;
  (video.srcObject as MediaStream | null)?.getTracks().forEach(t => t.stop());
  video.srcObject = null; start.textContent = 'Start camera';
}

start.onclick = async () => {
  if (video.srcObject) return stop();
  const mine = ++run;
  try {
    video.srcObject = await navigator.mediaDevices.getUserMedia({ video: { facingMode: 'environment', width: { ideal: 1920 }, height: { ideal: 1080 } } });
    await video.play(); start.textContent = 'Stop camera';
    while (mine === run) {
      const { videoWidth: w, videoHeight: h } = video;
      if (!busy && w) await process(grab(video, w * 0.05, h * 0.35, w * 0.9, h * 0.3));
      await new Promise(r => setTimeout(r, 200));
    }
  } catch (e) { stop(); say(`Failed: ${(e as Error).message}`); }
};
const photo = $<HTMLInputElement>('scanner-page-photo');
photo.onchange = async () => {
  const file = photo.files?.[0];
  if (!file || busy) return;
  stop();
  try {
    const bitmap = await createImageBitmap(file);
    await process(grab(bitmap, 0, 0, bitmap.width, bitmap.height));
  } catch (e) { say(`Failed: ${(e as Error).message}`); }
  photo.value = '';
};
render();
