"use client";
import { useEffect, useRef, useState, useMemo } from "react";
import { createTranslator } from "next-intl";
import {
  ScanText,
  FileText,
  Languages,
  ArrowRight,
  ArrowUpFromLine,
  ShieldCheck,
  BookOpen,
  ClipboardCheck,
  MessagesSquare,
  PenLine,
  Download,
  ChevronRight,
  LogOut,
  Check,
  FolderOpen,
  LockKeyhole,
  X,
} from "lucide-react";
import { type Guide, type Lang, limit, signature } from "../lib/model";
import { words, type Key } from "../lib/words";
import { demo } from "../lib/demo";
import PrivateImport from "../components/PrivateImport";
import ThemeToggle from "../components/ThemeToggle";
import Letter, { emptyLetter } from "../components/Letter";
type Snip = { text: string; sources: { title: string; url: string }[] };
type Tab = "prepare" | "guidance" | "ask" | "letter" | "review";
const tabs = [
  ["prepare", PenLine],
  ["guidance", ClipboardCheck],
  ["ask", MessagesSquare],
  ["letter", FileText],
  ["review", Download],
] as const;
const accept = ".pdf,.jpg,.jpeg,.png";
function base64(file: File): Promise<string> {
  return new Promise((ok, fail) => {
    const reader = new FileReader();
    reader.onerror = () => fail(Error("invalid"));
    reader.onload = () => ok(String(reader.result).split(",")[1]);
    reader.readAsDataURL(file);
  });
}
async function call(data: unknown, signal: AbortSignal) {
  const res = await fetch("/api/assistant", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(data),
    signal,
    cache: "no-store",
  });
  const body = await res.json();
  if (!res.ok) throw Error(body.error || "provider");
  return body;
}
function errorKey(e: unknown): Key {
  return e instanceof Error && Object.hasOwn(words, e.message)
    ? (e.message as Key)
    : "provider";
}
export default function Page() {
  const [lang, L] = useState<Lang>("en"),
    [g, G] = useState<Guide | null>(null),
    [file, F] = useState<File | null>(null),
    [consent, C] = useState(false),
    [drag, D] = useState(false),
    [busy, B] = useState(false),
    [error, E] = useState<Key | null>(null),
    [localReason, setLocalReason] = useState<Key | null>(null),
    [tab, T] = useState<Tab>("prepare"),
    [idx, I] = useState(0),
    [answers, A] = useState<Record<number, string>>({}),
    [checked, K] = useState<number[]>([]),
    [names, N] = useState<string[]>([]),
    [q, Q] = useState(""),
    [search, S] = useState(false),
    [chat, H] = useState<{ q: string; s: Snip[] }[]>([]),
    [letter, V] = useState(emptyLetter),
    [preview, P] = useState<{ url: string; name: string } | null>(null);
  const req = useRef<AbortController | null>(null),
    picker = useRef<HTMLInputElement>(null);
  const t = useMemo(
    () =>
      createTranslator({
        locale: lang,
        messages: Object.fromEntries(
          Object.entries(words).map(([k, v]) => [k, v[lang]]),
        ),
      }),
    [lang],
  );
  const f = g?.fields[idx];
  useEffect(() => {
    document.documentElement.lang = lang;
  }, [lang]);
  useEffect(
    () => () => {
      if (preview) URL.revokeObjectURL(preview.url);
    },
    [preview],
  );
  useEffect(() => {
    const back = (e: PageTransitionEvent) => {
      if (e.persisted) window.location.reload();
    };
    window.addEventListener("pageshow", back);
    return () => {
      window.removeEventListener("pageshow", back);
      req.current?.abort();
    };
  }, []);
  function end() {
    req.current?.abort();
    window.location.reload();
  }
  async function task(fn: (signal: AbortSignal) => Promise<void>) {
    req.current?.abort();
    const c = new AbortController();
    req.current = c;
    B(true);
    E(null);
    try {
      await fn(c.signal);
    } catch (e) {
      if (!c.signal.aborted) E(errorKey(e));
    } finally {
      if (req.current === c) B(false);
    }
  }
  function cancel() {
    req.current?.abort();
    req.current = null;
    B(false);
  }
  function choose(next: File) {
    cancel();
    C(false);
    E(null);
    F(null);
    if (next.size > limit) {
      E("size");
      return;
    }
    F(next);
  }
  async function analyze() {
    if (!file || !consent) return;
    await task(async (signal) => {
      const mime = signature(
        new Uint8Array(await file.slice(0, 8).arrayBuffer()),
      );
      if (!mime) throw Error("invalid");
      const { pdfTextFields, localGuide } = await import("../lib/downloads");
      const fields = mime === "application/pdf" ? await pdfTextFields(file) : [];
      const keys = fields.map(field => field.name);
      signal.throwIfAborted();
      let result;
      try {
        result = await call(
        {
          action: "analyze",
          consent: true,
          data: await base64(file),
          pdfNames: keys,
        },
        signal,
        );
      } catch (failure) {
        signal.throwIfAborted();
        const reason = errorKey(failure);
        if (!fields.length || !["overload", "connection", "quota", "provider", "key", "unknownModel", "incomplete"].includes(reason)) throw failure;
        result = { guide: localGuide(fields) };
        setLocalReason(reason);
      }
      if (!result.guide?.readable) throw Error("incomplete");
      N(keys);
      G(result.guide);
      T(result.guide.fields.length ? "prepare" : "guidance");
    });
  }
  const value = (i: number) => {
    const entry = answers[i] || "";
    return g?.fields[i]?.kind === "choice" && entry !== ""
      ? g.fields[i].options[Number(entry)]?.[lang] || ""
      : entry;
  };
  const count = g?.fields.filter((_, i) => value(i).trim()).length || 0;
  const completed =
    g?.fields.flatMap((field, i) =>
      value(i).trim()
        ? [
            {
              name: field.pdfName,
              value:
                field.kind === "choice"
                  ? field.options[Number(answers[i])]?.en || value(i)
                  : value(i),
            },
          ]
        : [],
    ) || [];
  const canFill =
    file &&
    completed.length > 0 &&
    completed.every((row) => names.includes(row.name)) &&
    new Set(completed.map((row) => row.name)).size === completed.length;
  function show(blob: Blob, name: string) {
    P({ url: URL.createObjectURL(blob), name: "GovLens-" + name + ".pdf" });
  }
  function buildPdf(mode: "sheet" | "letter" | "original") {
    if (!g) return;
    void task(async (signal) => {
      const engine = await import("../lib/downloads");
      let blob;
      if (mode === "original" && file) {
        try {
          blob = await engine.filledForm(file, completed);
        } catch {
          throw Error("fallback");
        }
      } else if (mode === "letter") {
        blob = await engine.sheet(t("letter"), [letter.draft]);
      } else {
        blob = await engine.sheet(g.title[lang], [
          t("reviewHint"),
          "",
          ...g.fields.flatMap((v, i) => [
            t("page") +
              " " +
              v.page +
              " · " +
              v.original +
              (v.original !== v.label[lang] ? " / " + v.label[lang] : ""),
            value(i) || t(v.required ? "missing" : "empty"),
            "",
          ]),
        ]);
      }
      signal.throwIfAborted();
      show(blob, mode);
    });
  }
  async function ask() {
    if (!g || !q.trim()) return;
    await task(async (signal) => {
      const context = JSON.stringify({
        title: g.title[lang],
        summary: g.summary[lang],
        fields: g.fields.map((v) => [
          v.page,
          v.original,
          v.label[lang],
          v.hint[lang],
        ]),
        attachments: g.attachments.map((v) => [v.page, v.text[lang]]),
        steps: g.steps.map((v) => [v.page, v.text[lang]]),
        uncertainties: g.uncertainties.map((v) => v[lang]),
      });
      const r = await call(
        {
          action: "ask",
          consent: true,
          lang,
          question: q.trim(),
          context: context.slice(0, 90000),
          search,
        },
        signal,
      );
      H((old) => [
        ...old,
        {
          q: q.trim(),
          s: r.snippets.length
            ? r.snippets
            : [{ text: t("noEvidence"), sources: [] }],
        },
      ]);
      Q("");
    });
  }
  function navigate(tab: Tab) {
    E(null);
    T(tab);
  }
  return (
    <>
      <header>
        <div className="wrap header">
          <div className="brand">
            <span className="brandIcon">
              <ScanText />
            </span>
            GovLens <small>AI</small>
          </div>
          <div className="headTools">
            <ThemeToggle lang={lang} />
            <Languages size={18} />
            <select
              aria-label="Language / භාෂාව / மொழி"
              value={lang}
              onChange={(e) => L(e.target.value as Lang)}
            >
              <option value="en">English</option>
              <option value="si">සිංහල</option>
              <option value="ta">தமிழ்</option>
            </select>
            {(g || file) && (
              <button className="end" onClick={end}>
                <LogOut size={16} />
                {t("end")}
              </button>
            )}
          </div>
        </div>
      </header>
      <main className="wrap">
        <div className="crumb">
          <FolderOpen size={16} />
          {t("session")}
          <ChevronRight size={13} />
          {t("brand")}
        </div>
        {!g ? (
          <>
            <section className="hero">
              <div>
                <div className="heroLabel">
                  <ScanText size={16} />
                  GovLens AI
                </div>
                <h1>{t("title")}</h1>
                <p>{t("intro")}</p>
              </div>
              <div className="art" aria-hidden="true">
                <div className="gridArt" />
                <div className="paper back" />
                <div className="paper front">
                  <div className="binding" />
                  <div className="stamp">
                    <FileText />
                  </div>
                  <i />
                  <i />
                  <div className="artRow">
                    <b /> <i />
                  </div>
                  <div className="artRow">
                    <b /> <i />
                  </div>
                </div>
                <div className="lens">
                  <Check />
                </div>
              </div>
            </section>
            <div className="landing">
              <section className="panel uploadPanel">
                <div className="sectionHead">
                  <div className="iconTile">
                    <ArrowUpFromLine />
                  </div>
                  <h2>{t("start")}</h2>
                </div>
                <input
                  ref={picker}
                  hidden
                  aria-label={t("upload")}
                  type="file"
                  accept={accept}
                  onChange={(e) => {
                    const next = e.target.files?.[0];
                    e.target.value = "";
                    if (next) choose(next);
                  }}
                />
                <div
                  className={"drop " + (drag ? "drag" : "")}
                  onDragOver={(e) => {
                    e.preventDefault();
                    D(true);
                  }}
                  onDragLeave={() => D(false)}
                  onDrop={(e) => {
                    e.preventDefault();
                    D(false);
                    const next = e.dataTransfer.files[0];
                    if (next) choose(next);
                  }}
                >
                  <div className="uploadIcon">
                    <FileText size={32} />
                  </div>
                  {file ? <strong>{file.name}</strong> : null}
                  <button
                    className={file ? "secondary" : "primary"}
                    onClick={() => picker.current?.click()}
                  >
                    {t(file ? "switch" : "upload")}
                    <ArrowRight size={16} />
                  </button>
                  {!file && <span>{t("drop")}</span>}
                  <small>{t("formats")}</small>
                </div>
                {file && (
                  <>
                    <label className="check">
                      <input
                        type="checkbox"
                        checked={consent}
                        onChange={(e) => C(e.target.checked)}
                      />
                      {t("consent")}
                    </label>
                    <button
                      className="primary"
                      disabled={busy || !consent}
                      onClick={analyze}
                    >
                      {t(busy ? "busy" : "analyze")}
                    </button>
                    {busy && (
                      <button className="secondary" onClick={cancel}>
                        {t("cancel")}
                      </button>
                    )}
                  </>
                )}
                {error && (
                  <p role="alert" className="alert">
                    {t(error)}
                  </p>
                )}
                <button
                  className="sample"
                  onClick={() => {
                    cancel();
                    F(null);
                    G(demo);
                    E(null);
                  }}
                >
                  <BookOpen size={17} />
                  {t("sample")}
                  <ArrowRight size={15} />
                </button>
              </section>
              <aside>
                <section className="panel">
                  <h2>{t("flow")}</h2>
                  {(["start", "prepare", "review"] as const).map((k, i) => (
                    <div className="flow" key={k}>
                      <span>{i + 1}</span>
                      {t(k)}
                    </div>
                  ))}
                </section>
                <section className="privacy">
                  <ShieldCheck size={22} />
                  <div>
                    <h3>{t("privacy")}</h3>
                    <p>{t("safe")}</p>
                  </div>
                </section>
              </aside>
            </div>
          </>
        ) : (
          <>
            <section className="workHead">
              <div>
                <div className="heroLabel">
                  <FileText size={15} />
                  {t(file ? "brand" : "demo")}
                </div>
                <h1>{g.title[lang]}</h1>
                <p>{g.summary[lang]}</p>
              </div>
              <div className="progressBox">
                <b>
                  {count} / {g.fields.length}
                </b>
                <small>{t("answered")}</small>
                <progress value={count} max={g.fields.length || 1} />
              </div>
            </section>
            {localReason && file && (
              <div className="alert" role="status">
                <p>{t(localReason)} {t("localFields")}</p>
                <button className="secondary" onClick={() => show(file.slice(0, file.size, "application/pdf"), "original-blank")}>{t("viewBlank")}</button>
              </div>
            )}
            <div className="workGrid">
              <nav aria-label={t("brand")}>
                {tabs.map(([k, Icon]) => (
                  <button
                    key={k}
                    className={tab === k ? "active" : ""}
                    aria-current={tab === k ? "page" : undefined}
                    onClick={() => navigate(k)}
                  >
                    <Icon size={19} />
                    {t(k)}
                  </button>
                ))}
              </nav>
              <div className="content min-w-0">
                {tab === "prepare" && (
                  <>
                    <section className="panel">
                      {f ? (
                        <>
                          <div className="meta">
                            {t("field")} {idx + 1} / {g.fields.length} ·{" "}
                            {t("page")} {f.page}
                          </div>
                          <h2>{f.question[lang]}</h2>
                          <p>{f.hint[lang]}</p>
                          <label>
                            {f.original}{" "}
                            {f.required && <small> · {t("required")}</small>}
                            {f.kind === "choice" ? (
                              <select
                                value={answers[idx] || ""}
                                onChange={(e) =>
                                  A({ ...answers, [idx]: e.target.value })
                                }
                              >
                                <option value="">—</option>
                                {f.options.map((v, i) => (
                                  <option value={i} key={i}>
                                    {v[lang]}
                                  </option>
                                ))}
                              </select>
                            ) : f.kind === "multiline" ? (
                              <textarea
                                rows={3}
                                value={answers[idx] || ""}
                                onChange={(e) =>
                                  A({ ...answers, [idx]: e.target.value })
                                }
                              />
                            ) : (
                              <input
                                type={f.kind}
                                value={answers[idx] || ""}
                                onChange={(e) =>
                                  A({ ...answers, [idx]: e.target.value })
                                }
                                autoComplete="off"
                              />
                            )}
                          </label>
                          <div className="actions">
                            <button
                              className="secondary"
                              disabled={!idx}
                              onClick={() => I(idx - 1)}
                            >
                              {t("previous")}
                            </button>
                            <button
                              className="primary"
                              onClick={() =>
                                idx < g.fields.length - 1
                                  ? I(idx + 1)
                                  : navigate("review")
                              }
                            >
                              {t(idx < g.fields.length - 1 ? "next" : "review")}
                              <ArrowRight size={16} />
                            </button>
                          </div>
                        </>
                      ) : (
                        <p>{t("noFields")}</p>
                      )}
                    </section>
                    {g.fields.length > 0 && (
                      <PrivateImport
                        fields={g.fields}
                        lang={lang}
                        apply={(values) => A({ ...answers, ...values })}
                      />
                    )}
                  </>
                )}
                {tab === "guidance" && (
                  <section className="panel">
                    {(["attachments", "steps"] as const).map((k) => (
                      <section key={k}>
                        <h2>{t(k)}</h2>
                        {g[k].length ? (
                          g[k].map((v, i) => (
                            <div className="item" key={i}>
                              {k === "attachments" ? (
                                <label className="check">
                                  <input
                                    type="checkbox"
                                    checked={checked.includes(i)}
                                    onChange={(e) =>
                                      K(
                                        e.target.checked
                                          ? [...checked, i]
                                          : checked.filter((x) => x !== i),
                                      )
                                    }
                                  />
                                  {v.text[lang]}
                                </label>
                              ) : (
                                <p>{v.text[lang]}</p>
                              )}
                              <small>
                                {t("page")} {v.page}
                              </small>
                            </div>
                          ))
                        ) : (
                          <p>{localReason ? g.summary[lang] : t("noEvidence")}</p>
                        )}
                      </section>
                    ))}
                    {g.uncertainties.length > 0 && (
                      <>
                        <h3>{t("unclear")}</h3>
                        {g.uncertainties.map((v, i) => (
                          <p key={i}>{v[lang]}</p>
                        ))}
                      </>
                    )}
                    <a
                      href="https://gic.gov.lk/"
                      target="_blank"
                      rel="noreferrer"
                    >
                      {t("official")} ↗
                    </a>
                  </section>
                )}
                {tab === "ask" && (
                  <section className="panel">
                    <h2>{t("ask")}</h2>
                    {chat.map((c, i) => (
                      <div className="chat" key={i}>
                        <b>{c.q}</b>
                        {c.s.map((s, j) => (
                          <div key={j}>
                            <p>{s.text}</p>
                            {s.sources.map((ref, k) => (
                              <a
                                href={ref.url}
                                key={k}
                                target="_blank"
                                rel="noreferrer"
                              >
                                {ref.title} ↗{" "}
                              </a>
                            ))}
                          </div>
                        ))}
                      </div>
                    ))}
                    <label>
                      {t("askHint")}
                      <textarea
                        rows={3}
                        maxLength={1200}
                        value={q}
                        onChange={(e) => Q(e.target.value)}
                      />
                    </label>
                    <label className="check">
                      <input
                        type="checkbox"
                        checked={search}
                        onChange={(e) => S(e.target.checked)}
                      />
                      {t("search")}
                    </label>
                    <button
                      className="primary"
                      disabled={!q.trim() || busy}
                      onClick={ask}
                    >
                      {t(busy ? "busy" : "send")}
                      <ArrowRight size={16} />
                    </button>
                  </section>
                )}
                {tab === "letter" && (
                  <Letter
                    lang={lang}
                    title={g.title[lang]}
                    data={letter}
                    change={V}
                    preview={() => buildPdf("letter")}
                  />
                )}
                {tab === "review" && (
                  <section className="panel">
                    <h2>{t("review")}</h2>
                    <p>{t("reviewHint")}</p>
                    {g.fields.map((v, i) => (
                      <div className="reviewRow" key={i}>
                        <div>
                          <small>
                            {t("page")} {v.page} · {v.label[lang]}
                          </small>
                          <b>
                            {value(i) || t(v.required ? "missing" : "empty")}
                          </b>
                        </div>
                        <button
                          className="textButton"
                          onClick={() => {
                            I(i);
                            navigate("prepare");
                          }}
                        >
                          {t("edit")}
                        </button>
                      </div>
                    ))}
                    <div className="actions">
                      {canFill && (
                        <button
                          disabled={busy}
                          className="secondary"
                          onClick={() => buildPdf("original")}
                        >
                          {t("original")}
                        </button>
                      )}
                      <button
                        className="primary"
                        disabled={busy}
                        onClick={() => buildPdf("sheet")}
                      >
                        <Download size={17} />
                        {t("sheet")}
                      </button>
                    </div>
                  </section>
                )}
                {error && (
                  <p role="alert" className="alert">
                    {t(error)}
                  </p>
                )}
              </div>
            </div>
          </>
        )}
      </main>
      <footer className="wrap">
        <span>
          <ShieldCheck size={16} />
          {t("independent")}
        </span>
        <span>
          <LockKeyhole size={15} />
          {t("sessionHint")}
        </span>
      </footer>
      {preview && (
        <dialog
          ref={(d) => {
            if (d && !d.open) d.showModal();
          }}
          onCancel={() => P(null)}
        >
          <div className="dialogHead">
            <h2>{t("preview")}</h2>
            <button aria-label={t("close")} onClick={() => P(null)}>
              <X />
            </button>
          </div>
          <iframe title={t("preview")} src={preview.url} />
          <a className="primary" href={preview.url} download={preview.name}>
            <Download size={17} />
            {t("save")}
          </a>
        </dialog>
      )}
    </>
  );
}
