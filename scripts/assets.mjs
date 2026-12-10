import { cp, mkdir, readdir, copyFile } from "node:fs/promises";
const dir = "public/ocr";
await mkdir(dir, { recursive: true });
await mkdir("public/pdf", { recursive: true });
await copyFile(
  "node_modules/tesseract.js/dist/worker.min.js",
  dir + "/worker.min.js",
);
for (const name of await readdir("node_modules/tesseract.js-core"))
  if (name.includes("-lstm.wasm"))
    await copyFile("node_modules/tesseract.js-core/" + name, dir + "/" + name);
for (const lang of ["eng", "sin", "tam"])
  await copyFile(
    "node_modules/@tesseract.js-data/" +
      lang +
      "/4.0.0_best_int/" +
      lang +
      ".traineddata.gz",
    dir + "/" + lang + ".traineddata.gz",
  );
for (const name of ["pdf.mjs", "pdf.worker.min.mjs", "pdf.renderer.min.mjs"])
  await copyFile("node_modules/pdfjs-dist/build/" + name, "public/pdf/" + name);
for (const name of ["cmaps", "standard_fonts", "wasm"])
  await cp("node_modules/pdfjs-dist/" + name, "public/pdf/" + name, {
    recursive: true,
  });
