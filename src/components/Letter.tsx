import { type Lang } from "../lib/model";
import { words, type Key } from "../lib/words";
export type LetterData = {
  recipient: string;
  purpose: string;
  sender: string;
  draft: string;
};
export const emptyLetter: LetterData = {
  recipient: "",
  purpose: "",
  sender: "",
  draft: "",
};
export default function Letter({
  lang,
  title,
  data,
  change,
  preview,
}: {
  lang: Lang;
  title: string;
  data: LetterData;
  change: (d: LetterData) => void;
  preview: (s: string) => void;
}) {
  const t = (k: Key) => words[k][lang];
  const { recipient, purpose, sender, draft } = data;
  function generate() {
    const date = new Date().toLocaleDateString(
      { en: "en-LK", si: "si-LK", ta: "ta-LK" }[lang],
    );
    const body = {
      en: [
        date,
        recipient,
        "Dear Sir or Madam,",
        "Re: " + title,
        purpose,
        "Thank you for considering my request.",
        "Yours faithfully,\n" + sender,
      ],
      si: [
        date,
        recipient,
        "මහත්මයාණෙනි / මහත්මියනි,",
        title + " සම්බන්ධව",
        purpose,
        "මාගේ ඉල්ලීම සලකා බැලීම ගැන ස්තූතියි.",
        "මෙයට විශ්වාසී,\n" + sender,
      ],
      ta: [
        date,
        recipient,
        "மதிப்பிற்குரிய ஐயா / அம்மா,",
        "பொருள்: " + title,
        purpose,
        "எனது கோரிக்கையைப் பரிசீலித்தமைக்கு நன்றி.",
        "தங்கள் உண்மையுள்ள,\n" + sender,
      ],
    }[lang];
    change({ ...data, draft: body.join("\n\n") });
  }
  return (
    <section className="panel">
      <h2>{t("letter")}</h2>
      {(["recipient", "purpose", "sender"] as const).map((k) => (
        <label key={k}>
          {t(k)}
          <input
            value={data[k]}
            onChange={(e) => change({ ...data, [k]: e.target.value })}
          />
        </label>
      ))}
      <button
        className="secondary"
        disabled={!recipient.trim() || !purpose.trim() || !sender.trim()}
        onClick={generate}
      >
        {t("makeLetter")}
      </button>
      {draft && (
        <>
          <label>
            {t("edit")}
            <textarea
              rows={12}
              value={draft}
              onChange={(e) => change({ ...data, draft: e.target.value })}
            />
          </label>
          <button className="primary" onClick={() => preview(draft)}>
            {t("preview")}
          </button>
        </>
      )}
    </section>
  );
}
