import { PDFDocument, PDFTextField } from "pdf-lib";
export async function pdfNames(file: File) {
  try {
    const doc = await PDFDocument.load(await file.arrayBuffer());
    return doc
      .getForm()
      .getFields()
      .filter((f) => f instanceof PDFTextField)
      .map((f) => f.getName());
  } catch {
    return [];
  }
}
export async function filledForm(
  file: File,
  rows: { name: string; value: string }[],
) {
  const doc = await PDFDocument.load(await file.arrayBuffer()),
    form = doc.getForm();
  for (const row of rows) form.getTextField(row.name).setText(row.value);
  form.updateFieldAppearances();
  return new Blob([new Uint8Array(await doc.save())], {
    type: "application/pdf",
  });
}
export async function sheet(title: string, lines: string[]) {
  await document.fonts.ready;
  const doc = await PDFDocument.create(),
    w = 1240,
    h = 1754;
  const canvas = document.createElement("canvas");
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext("2d")!;
  let y = 0;
  const face = '"DM Sans","Noto Sans Sinhala","Noto Sans Tamil",sans-serif';
  function start() {
    ctx.fillStyle = "white";
    ctx.fillRect(0, 0, w, h);
    ctx.fillStyle = "#13594f";
    ctx.font = "bold 36px " + face;
    ctx.fillText("GovLens AI", 85, 100);
    ctx.fillRect(85, 126, w - 170, 3);
    ctx.font = "28px " + face;
    ctx.fillStyle = "#18322e";
    y = 200;
  }
  async function finish() {
    const page = doc.addPage([595.28, 841.89]);
    const img = await doc.embedPng(canvas.toDataURL("image/png"));
    page.drawImage(img, { x: 0, y: 0, width: 595.28, height: 841.89 });
  }
  async function line(s: string) {
    if (y > h - 100) {
      await finish();
      start();
    }
    ctx.fillText(s, 85, y);
    y += 51;
  }
  start();
  for (const para of [title, "", ...lines].flatMap((s) => s.split("\n"))) {
    let buf = "";
    for (const word of para.split(/\s+/)) {
      const next = buf ? buf + " " + word : word;
      if (ctx.measureText(next).width <= w - 170) {
        buf = next;
        continue;
      }
      if (buf) await line(buf);
      buf = "";
      for (const c of word) {
        if (ctx.measureText(buf + c).width > w - 170) {
          await line(buf);
          buf = "";
        }
        buf += c;
      }
    }
    await line(buf);
  }
  await finish();
  canvas.width = 0;
  return new Blob([new Uint8Array(await doc.save())], {
    type: "application/pdf",
  });
}
