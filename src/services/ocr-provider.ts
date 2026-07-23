import { createCanvas } from "@napi-rs/canvas";
import spanishData from "@tesseract.js-data/spa";
import { createWorker } from "tesseract.js";
import { mkdir } from "node:fs/promises";
import path from "node:path";
import { getEnv } from "@/src/config/env";

export type OcrResult = { text: string; confidence: number; pages: number };

export interface OCRProvider {
  recognize(buffer: Buffer, mimeType: string): Promise<OcrResult>;
}

async function createSpanishWorker() {
  const cachePath = path.resolve(getEnv().STORAGE_PATH, "ocr-cache");
  const langPath = path.resolve(
    process.cwd(),
    "node_modules",
    "@tesseract.js-data",
    "spa",
    "4.0.0",
  );
  await mkdir(cachePath, { recursive: true });
  return createWorker(spanishData.code, undefined, {
    langPath,
    gzip: spanishData.gzip,
    cachePath,
  });
}

async function recognizeImage(input: Buffer): Promise<OcrResult> {
  const worker = await createSpanishWorker();
  try {
    const { data } = await worker.recognize(input);
    return {
      text: data.text.trim(),
      confidence: Math.max(0, Math.min(100, Math.round(data.confidence))),
      pages: 1,
    };
  } finally {
    await worker.terminate();
  }
}

async function recognizePdf(buffer: Buffer): Promise<OcrResult> {
  const pdfjs = await import("pdfjs-dist/legacy/build/pdf.mjs");
  const pdf = await pdfjs.getDocument({
    data: new Uint8Array(buffer),
    useSystemFonts: true,
  }).promise;
  if (pdf.numPages > 25) throw new Error("El PDF supera el límite de 25 páginas para OCR.");

  const embeddedPages: string[] = [];
  for (let pageNumber = 1; pageNumber <= pdf.numPages; pageNumber += 1) {
    const page = await pdf.getPage(pageNumber);
    const content = await page.getTextContent();
    embeddedPages.push(content.items
      .map((item) => ("str" in item ? item.str : ""))
      .join(" ")
      .trim());
  }
  const embeddedText = embeddedPages.join("\n").trim();
  if (embeddedText.replace(/\s/g, "").length >= 40) {
    return { text: embeddedText, confidence: 97, pages: pdf.numPages };
  }

  const worker = await createSpanishWorker();
  try {
    const texts: string[] = [];
    const confidences: number[] = [];
    for (let pageNumber = 1; pageNumber <= pdf.numPages; pageNumber += 1) {
      const page = await pdf.getPage(pageNumber);
      const viewport = page.getViewport({ scale: 2 });
      const canvas = createCanvas(Math.ceil(viewport.width), Math.ceil(viewport.height));
      const context = canvas.getContext("2d");
      await page.render({
        canvas: canvas as unknown as HTMLCanvasElement,
        canvasContext: context as unknown as CanvasRenderingContext2D,
        viewport,
      }).promise;
      const { data } = await worker.recognize(canvas.toBuffer("image/png"));
      texts.push(data.text.trim());
      confidences.push(data.confidence);
      page.cleanup();
    }
    return {
      text: texts.join("\n").trim(),
      confidence: Math.round(confidences.reduce((sum, value) => sum + value, 0) / Math.max(confidences.length, 1)),
      pages: pdf.numPages,
    };
  } finally {
    await worker.terminate();
    await pdf.cleanup();
  }
}

export class TesseractOCRProvider implements OCRProvider {
  recognize(buffer: Buffer, mimeType: string) {
    return mimeType === "application/pdf" ? recognizePdf(buffer) : recognizeImage(buffer);
  }
}

export const ocrProvider: OCRProvider = new TesseractOCRProvider();
