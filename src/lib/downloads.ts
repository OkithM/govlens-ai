import { PDFDocument, PDFTextField } from "pdf-lib";
import { tri, type Guide } from "./model";

export async function pdfTextFields(file: File) {
  try {
    const doc = await PDFDocument.load(await file.arrayBuffer());
    const pages = doc.getPages();
    return doc.getForm().getFields().flatMap((field) => {
      if (!(field instanceof PDFTextField) || field.isReadOnly()) return [];
      const widget = field.acroField.getWidgets()[0];
      if (!widget) return [];
      const ref = doc.context.getObjectRef(widget.dict);
      const page = pages.find(p => p.ref === widget.P()) ??
        (ref && doc.findPageForAnnotationRef(ref));
      if (!page) return [];
      const pos = widget.getRectangle();
      return [{ name: field.getName(), page: pages.indexOf(page) + 1, x: pos.x, y: pos.y, multiline: field.isMultiline() }];
    }).sort((a,b) => a.page-b.page || b.y-a.y || a.x-b.x);
  } catch {
    return [];
  }
}
export function localGuide(fields: Awaited<ReturnType<typeof pdfTextFields>>): Guide {
  return {
    title: tri("Fillable PDF", "පිරවිය හැකි PDF පෝරමය", "நிரப்பக்கூடிய PDF"),
    summary: tri("Showing the PDF’s built-in text fields. Check the original pages for checkboxes, signatures, attachments and submission instructions.", "PDF පෝරමයේ ඇති පෙළ කොටස් මෙහි දැක්වේ. සලකුණු කළ යුතු කොටු, අත්සන්, ඇමුණුම් හා භාරදීමේ උපදෙස් සඳහා මුල් පිටු බලන්න.", "PDF இன் உரைப் புலங்கள் காட்டப்படுகின்றன. தேர்வுப் பெட்டிகள், கையொப்பங்கள், இணைப்புகள் மற்றும் சமர்ப்பிக்கும் வழிமுறைகளுக்கு மூலப் பக்கங்களைப் பார்க்கவும்."),
    readable: true, attachments: [], steps: [], uncertainties: [],
    fields: fields.map(({ name, page, multiline }) => ({
      original: name, pdfName: name, page, label: tri(name, name, name),
      question: tri("Enter the value for “" + name + "”", "“" + name + "” සඳහා අගය ඇතුළත් කරන්න", "“" + name + "” புலத்திற்கான விடையை உள்ளிடவும்"),
      hint: tri("", "", ""), kind: multiline ? "multiline" : "text",
      identity: "other", required: false, options: [],
    })),
  };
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
