"use client";
import { useEffect, useRef, useState } from "react";
import { ScanLine, ShieldCheck } from "lucide-react";
import { limit, type Field, type Lang } from "../lib/model";
import { words, type Key } from "../lib/words";
export default function PrivateImport({
  fields,
  lang,
  apply,
}: {
  fields: Field[];
  lang: Lang;
  apply: (values: Record<number, string>) => void;
}) {
  const t = (k: Key) => words[k][lang];
  const [text, setText] = useState(""),
    [values, valuesTo] = useState<string[]>([]),
    [checked, check] = useState<boolean[]>([]),
    [status, setStatus] = useState<Key | null>(null),
    [page, setPage] = useState(0),
    [busy, setBusy] = useState(false);
  const req = useRef<AbortController | null>(null);
  useEffect(() => () => req.current?.abort(), []);
  async function run(file: File) {
    req.current?.abort();
    const controller = new AbortController();
    req.current = controller;
    setBusy(true);
    setStatus(null);
    setText("");
    setPage(0);
    valuesTo([]);
    try {
      if (file.size > limit) throw Error("size");
      const { readPrivate, propose } = await import("../lib/private-reader");
      const raw = await readPrivate(file, setPage, controller.signal);
      controller.signal.throwIfAborted();
      if (!raw.trim()) throw Error("failedId");
      const suggestions = propose(raw, fields);
      setText(raw);
      valuesTo(suggestions);
      check(suggestions.map(Boolean));
    } catch (e) {
      if (!controller.signal.aborted)
        setStatus(
          e instanceof Error && ["size", "invalid"].includes(e.message)
            ? (e.message as Key)
            : "failedId",
        );
    } finally {
      if (!controller.signal.aborted) setBusy(false);
    }
  }
  return (
    <details className="privateBox">
      <summary>
        <ScanLine size={21} />
        {t("id")}
      </summary>
      <p>{t("privateHint")}</p>
      <label className="secondary fileLabel">
        <ShieldCheck size={18} />
        {busy ? t("busy") : t("readId")}
        {page > 0 && busy ? " " + page : ""}
        <input
          aria-label={t("readId")}
          type="file"
          accept=".pdf,.png,.jpg,.jpeg"
          disabled={busy}
          onChange={(e) => {
            const f = e.target.files?.[0];
            e.target.value = "";
            if (f) void run(f);
          }}
        />
      </label>
      {status && <p role="alert">{t(status)}</p>}
      {text && (
        <>
          <details>
            <summary>{t("raw")}</summary>
            <pre>{text}</pre>
          </details>
          {fields.map((f, i) => (
            <div className="match" key={i}>
              <input
                aria-label={t("apply") + " " + f.label[lang]}
                type="checkbox"
                checked={checked[i] || false}
                onChange={(e) =>
                  check(checked.map((x, j) => (j === i ? e.target.checked : x)))
                }
              />
              <label>
                {f.label[lang]}
                {f.kind === "choice" ? (
                  <select
                    value={values[i] || ""}
                    onChange={(e) =>
                      valuesTo(
                        values.map((x, j) => (j === i ? e.target.value : x)),
                      )
                    }
                  >
                    <option value="">—</option>
                    {f.options.map((o, n) => (
                      <option key={n} value={n}>
                        {o[lang]}
                      </option>
                    ))}
                  </select>
                ) : (
                  <input
                    type={f.kind === "date" ? "date" : "text"}
                    value={values[i] || ""}
                    onChange={(e) =>
                      valuesTo(
                        values.map((x, j) => (j === i ? e.target.value : x)),
                      )
                    }
                  />
                )}
              </label>
            </div>
          ))}
          <button
            className="primary"
            disabled={!checked.some((v, i) => v && values[i]?.trim())}
            onClick={() => {
              apply(
                Object.fromEntries(
                  values
                    .map((v, i) => [i, v] as const)
                    .filter(([i, v]) => checked[i] && v.trim()),
                ),
              );
              setText("");
              valuesTo([]);
            }}
          >
            {t("apply")}
          </button>
        </>
      )}
    </details>
  );
}
