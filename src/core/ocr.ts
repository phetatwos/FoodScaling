import type { Line } from './label';
export type Reader = (image: HTMLCanvasElement) => Promise<Line[]>;

export async function createReader(engine: string): Promise<Reader> {
  if (engine === 'tesseract') {
    const { createWorker } = await import('tesseract.js');
    const worker = await createWorker('eng');
    return async image => {
      const { data } = await worker.recognize(image, {}, { blocks: true });
      return (data.blocks ?? []).flatMap(b => b.paragraphs).flatMap(p => p.lines)
        .map(l => ({ text: l.text.trim(), x: l.bbox.x0, y: (l.bbox.y0 + l.bbox.y1) / 2, h: l.bbox.y1 - l.bbox.y0 }));
    };
  }
  const { PaddleOCR } = await import('@paddleocr/paddleocr-js');
  const ocr = await PaddleOCR.create({
    lang: 'en', ocrVersion: 'PP-OCRv5', worker: true,
    ortOptions: { backend: 'wasm', numThreads: 1, wasmPaths: 'https://cdn.jsdelivr.net/npm/onnxruntime-web@1.31.1/dist/' },
  });
  return async image => {
    const [result] = await ocr.predict(image);
    return result.items.map(i => {
      const points = i.poly as unknown as [number, number][];
      const xs = points.map(p => p[0]), ys = points.map(p => p[1]);
      const top = Math.min(...ys), bottom = Math.max(...ys);
      return { text: i.text, x: Math.min(...xs), y: (top + bottom) / 2, h: bottom - top };
    });
  };
}
