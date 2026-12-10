import { type Field, signature, limit } from "./model";
import type { PDFDocumentProxy } from "pdfjs-dist";
import type { Worker } from "tesseract.js";
export async function readPrivate(
  file: File,
  onProgress: (v: number) => void,
  signal: AbortSignal,
) {
  if (file.size > limit) throw Error("size");
  const data = new Uint8Array(await file.arrayBuffer()),
    mime = signature(data);
  if (!mime) throw Error("invalid");
  let worker: Worker | undefined, pdf: PDFDocumentProxy | undefined;
  const stop = () => {
    if (worker) {
      void worker.terminate();
      worker = undefined;
    }
  };
  signal.addEventListener("abort", stop, { once: true });
  async function recognize(image: File | HTMLCanvasElement) {
    signal.throwIfAborted();
    if (!worker) {
      const { createWorker } = await import("tesseract.js");
      worker = await createWorker(["eng", "sin", "tam"], 1, {
        workerPath: "/ocr/worker.min.js",
        corePath: "/ocr",
        langPath: "/ocr",
        cacheMethod: "none",
        workerBlobURL: false,
      });
    }
    signal.throwIfAborted();
    return (await worker.recognize(image)).data.text;
  }
  try {
    if (mime !== "application/pdf") return await recognize(file);
    const path = "/pdf/pdf.mjs";
    const lib: typeof import("pdfjs-dist") = await import(
      /* webpackIgnore: true */ path
    );
    lib.GlobalWorkerOptions.workerSrc = "/pdf/pdf.worker.min.mjs";
    pdf = await lib.getDocument({
      data,
      useSystemFonts: true,
      cMapUrl: "/pdf/cmaps/",
      cMapPacked: true,
      standardFontDataUrl: "/pdf/standard_fonts/",
      wasmUrl: "/pdf/wasm/",
    }).promise;
    const pages = [];
    for (let n = 1; n <= pdf.numPages; n++) {
      signal.throwIfAborted();
      onProgress(n);
      const page = await pdf.getPage(n);
      const content = await page.getTextContent();
      let text = content.items
        .map((item) =>
          "str" in item ? item.str + (item.hasEOL ? "\n" : " ") : "",
        )
        .join("");
      if (text.trim().length < 20) {
        const base = page.getViewport({ scale: 1 }),
          viewport = page.getViewport({
            scale: Math.min(2.3, 2400 / Math.max(base.width, base.height)),
          });
        const canvas = document.createElement("canvas");
        canvas.width = viewport.width;
        canvas.height = viewport.height;
        try {
          await page.render({ canvas, viewport }).promise;
          text = await recognize(canvas);
        } finally {
          canvas.width = 0;
          canvas.height = 0;
        }
      }
      pages.push(text);
      page.cleanup();
    }
    return pages.join("\n");
  } finally {
    signal.removeEventListener("abort", stop);
    stop();
    await pdf?.loadingTask.destroy();
  }
}
function readableDate(value: string) {
  const iso = value.match(/\b(\d{4})[.\/-](\d{1,2})[.\/-](\d{1,2})\b/);
  const dmy = value.match(/\b(\d{1,2})[.\/-](\d{1,2})[.\/-](\d{4})\b/);
  const parts = iso
    ? [iso[1], iso[2], iso[3]]
    : dmy
      ? [dmy[3], dmy[2], dmy[1]]
      : null;
  return parts
    ? parts.map((p, i) => (i ? p.padStart(2, "0") : p)).join("-")
    : "";
}
export function propose(text: string, fields: Field[]) {
  const lines = text
    .split(/\r?\n/)
    .map((s) => s.trim())
    .filter(Boolean);
  const mrz = lines
    .map((s) => s.replace(/\s/g, ""))
    .find((s) => /^P<[A-Z]{3}[A-Z<]+<<[A-Z<]+/.test(s));
  const names = mrz
    ?.slice(5)
    .split("<<")
    .map((s) => s.replace(/</g, " ").trim());
  const terms: Record<string, string[]> = {
    fullName: ["full name", "name in full", "සම්පූර්ණ නම", "முழுப் பெயர்"],
    givenNames: ["given names", "given name"],
    surname: ["surname", "family name"],
    birthDate: ["date of birth", "dob", "උපන් දිනය", "பிறந்த தேதி"],
    nic: ["identity card no", "nic no", "identity number"],
    passport: ["passport no", "passport number"],
    address: ["address", "ලිපිනය", "முகவரி"],
    nationality: ["nationality", "ජාතිකත්වය", "தேசியம்"],
  };
  return fields.map((f) => {
    let value = "";
    if (f.identity === "nic")
      value = text.match(/\b(?:\d{12}|\d{9}[vVxX])\b/)?.[0] || "";
    if (names && f.identity === "surname") value = names[0];
    if (names && f.identity === "givenNames") value = names[1] || "";
    const labels = [f.original, ...(terms[f.identity] || [])]
      .filter(Boolean)
      .sort((a, b) => b.length - a.length);
    for (let i = 0; !value && i < lines.length; i++) {
      for (const label of labels) {
        if (!lines[i].toLowerCase().startsWith(label.toLowerCase())) continue;
        const rest = lines[i].slice(label.length);
        if (rest && !/^[\s:.#–-]/.test(rest)) continue;
        value = rest.replace(/^[\s:.#–-]+/, "").trim() || lines[i + 1] || "";
        break;
      }
    }
    if (f.kind === "choice") return "";
    if (f.kind === "date") value = readableDate(value);
    return value.slice(0, 1000);
  });
}
