"use client";
import { useState } from "react";
import { RULES, STATUS_LABEL, optLabel, type Question, type PrepState } from "../../lib/review-prep/rules";
import type { Doc } from "../../lib/review-prep/doc-model";
import { isForeign, dateKo } from "../../lib/review-prep/doc-model";
const dateL = (iso?: unknown) => (getLang() === "ko" ? dateKo(iso) : String(iso || ""));
import { COMPANY } from "../../lib/constants";
import { t, getLang, langPath } from "../../lib/review-prep/i18n";
import { ExampleBox } from "./Example";
import { prepEx } from "../../lib/review-prep/examples";

export function Field({ id, q, value, onChange }: { id: string; q: Question; value: unknown; onChange: (v: unknown) => void }) {
  const fid = `rp-${id}`;
  const opts = q.type === "status" ? RULES.status_options : q.options || [];
  if (q.type === "single" || q.type === "status" || q.type === "yesno")
    return (
      <fieldset className="rp-q" style={{ border: 0, padding: 0, margin: "14px 0" }} data-q={id}>
        <legend className="rp-ql" style={{ fontWeight: 600, marginBottom: 6 }}>{q.label}</legend>
        {q.help && <p className="rp-help">{q.help}</p>}
        <div className="rp-opts">
          {opts.map((o) => (
            <label key={o.v} className="rp-opt">
              <input type="radio" name={fid} value={o.v} checked={value === o.v} onChange={() => onChange(o.v)} />
              <span>{o.label}</span>
            </label>
          ))}
        </div>
      </fieldset>
    );
  if (q.type === "multi") {
    const list = Array.isArray(value) ? (value as string[]) : [];
    return (
      <fieldset className="rp-q" style={{ border: 0, padding: 0, margin: "14px 0" }} data-q={id}>
        <legend className="rp-ql" style={{ fontWeight: 600, marginBottom: 6 }}>{q.label}</legend>
        {q.help && <p className="rp-help">{q.help}</p>}
        <div className="rp-opts">
          {opts.map((o) => (
            <label key={o.v} className="rp-opt">
              <input type="checkbox" value={o.v} checked={list.includes(o.v)} onChange={(e) => onChange(e.target.checked ? [...list, o.v] : list.filter((x) => x !== o.v))} />
              <span>{o.label}</span>
            </label>
          ))}
        </div>
      </fieldset>
    );
  }
  return (
    <div className="rp-q" data-q={id}>
      <label htmlFor={fid}>{q.label}</label>
      {q.help && <p className="rp-help">{q.help}</p>}
      {q.type === "longtext" ? (
        <textarea id={fid} rows={2} style={{ minHeight: 64 }} placeholder={q.ph} value={String(value ?? "")} onChange={(e) => onChange(e.target.value)} />
      ) : (
        <input id={fid} type={q.type === "date" ? "date" : "text"} placeholder={q.type === "date" ? undefined : q.ph} value={String(value ?? "")} onChange={(e) => onChange(e.target.value)} />
      )}
      {getLang() === "ko" && typeof value === "string" && value && q.type !== "date" && isForeign(value) && <p className="rp-help">한국어가 아닌 글은 제출 문서에 〔번역 필요〕로 표시됩니다.</p>}
      {q.type !== "date" && <ExampleBox id={id} list={prepEx(id)} value={value} onInsert={(tx) => onChange(tx)} />}
    </div>
  );
}

export function StatusSelect({ value, onChange, label }: { value?: string; onChange: (v: string) => void; label: string }) {
  return (
    <label className="rp-status" style={{ display: "block", marginTop: 8 }}>
      <span className="rp-small">{label} </span>
      <select value={value || ""} onChange={(e) => onChange(e.target.value)} aria-label={label}>
        <option value="">{t("준비 필요")}</option>
        {value === "held" && <option value="held">{t("보유(올림)")}</option>}
        {RULES.status_options.map((o) => <option key={o.v} value={o.v}>{o.label}</option>)}
      </select>
    </label>
  );
}

/** 처분서 수령 — 문서 만들기보다 먼저 보여 준다(완료 기준 7). 입력값을 '확인된 기한'으로 확정하지 않는다. */
export function UrgentPanel({ p }: { p: PrepState }) {
  if (p.situation !== "disposition") return null;
  const a = p.answers;
  return (
    <section className="rp-banner urgent" data-rp="urgent" aria-label={t("처분서 확인")}>
      <p style={{ fontWeight: 700, fontSize: 17, margin: 0 }}>{t("처분서를 받으셨다면 기한부터 확인하세요")}</p>
      <ul style={{ margin: "8px 0", paddingLeft: 20 }}>
        <li>{t("처분 이름:")} <b>{optLabel("disp_name", a.disp_name) || t("입력 안 함")}</b></li>
        <li>{t("받은 날:")} <b>{dateL(a.disp_received) || t("입력 안 함")}</b></li>
        <li>{t("처분서에 적힌 기한:")} <b>{dateL(a.disp_deadline) || t("입력 안 함")}</b></li>
      </ul>
      <p className="rp-small" style={{ color: "#5b1020" }}>{t("위 값은 직접 입력한 내용입니다. 실제 기한·처분 내용은 처분서 원본으로 꼭 다시 확인하세요. 기한이 지나면 할 수 있는 일이 줄어들 수 있습니다.")}</p>
      <div className="rp-btns" style={{ margin: "10px 0 0" }}>
        <a className="rp-btn" href={langPath("/urgent-consultation")}>{t("긴급 상담 안내")}</a>
        <a className="rp-btn sub" href={`tel:${COMPANY.phone.replace(/-/g, "")}`}>{t("전화")} {COMPANY.phone}</a>
      </div>
    </section>
  );
}

export function DocView({ doc, foreignMark = true }: { doc: Doc; foreignMark?: boolean }) {
  // LAW-FILL-1201: 입력이 없어 일반 문장으로 채운 곳 — 미리보기에서만 표시(Word·PDF 에는 표시 없음)
  const anyFilled = doc.blocks.some((b) => b.t === "p" && b.filled);
  return (
    <>
    {anyFilled && <p className="rp-fill-note" data-rp="fill-note"><span className="rp-fill-key" aria-hidden="true">{t("점선 밑줄")}</span> {t("입력하지 않아 일반 문장으로 채웠습니다 — 고치면 더 설득력 있어집니다. (Word·PDF 에는 표시되지 않습니다)")}</p>}
    <div className={doc.watermark ? "rp-doc wm" : "rp-doc"} data-rp="doc" lang={doc.lang === "zh" ? "zh-Hans" : doc.lang || "ko"} data-doc-lang={doc.lang || "ko"} data-watermark={doc.watermark || undefined}>
      {doc.banner && <div className="draft rp-banner-tr" data-rp="tr-banner">【{doc.banner}】</div>}
      {doc.watermark && <div className="rp-wm" aria-hidden="true">{Array.from({ length: 6 }, (_, i) => <span key={i}>{doc.watermark}</span>)}</div>}
      {doc.watermark && <div className="draft" data-rp="wm-note">【{doc.watermark}】</div>}
      {!doc.watermark && doc.draft && <div className="draft">{doc.lang && doc.lang !== "ko" ? t("【초안】 제출 전 내용을 확인하세요.") : "【초안】 제출 전 내용을 확인하세요."}</div>}
      {doc.blocks.map((b, i) => {
        switch (b.t) {
          case "title": return <div key={i} className="t">{b.text}</div>;
          case "to": return <div key={i} className="to">{b.text}</div>;
          case "h": return <div key={i} className="h">{b.text}</div>;
          case "kv": return <div key={i} className="kv"><b>{b.k}:</b> {b.v}</div>;
          case "note": return <div key={i} className="note">{b.text}</div>;
          case "sign": return <div key={i} className="sign">{b.lines.map((l, j) => <div key={j}>{l}</div>)}</div>;
          default: return (
            <div key={i} className={["p", b.check && "chk", b.filled && "filled"].filter(Boolean).join(" ")} data-ai={b.ai ? "1" : undefined} data-check={b.check ? "1" : undefined} data-filled={b.filled ? "1" : undefined} title={b.filled ? "입력하지 않아 일반 문장으로 채웠습니다 — 고치면 더 설득력 있어집니다" : undefined}>
              {foreignMark && b.text.startsWith("〔") ? <mark>{b.text}</mark> : b.text}
              {b.check && <span className="rp-chk" data-rp="check">{t("확인 필요:")} {b.check.map((c) => t(c)).join(" · ")}</span>}
            </div>
          );
        }
      })}
    </div>
    </>
  );
}

function save(blob: Blob, name: string) {
  const u = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = u; a.download = name;
  document.body.appendChild(a); a.click(); a.remove();
  setTimeout(() => URL.revokeObjectURL(u), 4000);
}
const stamp = () => { const d = new Date(); return `${d.getFullYear()}${String(d.getMonth() + 1).padStart(2, "0")}${String(d.getDate()).padStart(2, "0")}`; };

// LAW-STORE-1201: 내려받은 직후 '이 기기에 저장된 입력을 지울까요?'를 한 화면에서 한 번만 묻는다(여러 Downloads 가 있어도)
let askedAfterDl = false;
export type AskClear = { onClear: () => void; note?: string };

/** beforeDl: 내려받기 직전 확인(환불 불가 고지·이용권 사용 기록) — false 면 내려받지 않는다(LAW-PAY-1201) */
/** label: 버튼 앞 이름(예: "한국어 제출본") — 두 문서를 나란히 내려받을 때 */
export function Downloads({ doc, disabled, note, onDone, askClear, beforeDl, label }: { doc: Doc; disabled?: boolean; note?: string; onDone?: (kind: "docx" | "pdf") => void; askClear?: AskClear; beforeDl?: () => Promise<boolean>; label?: string }) {
  const [busy, setBusy] = useState<string>("");
  const [msg, setMsg] = useState<string>("");
  const [ask, setAsk] = useState<"" | "ask" | "done">("");
  const afterDl = () => { if (askClear && !askedAfterDl) { askedAfterDl = true; setAsk("ask"); } };
  const base = doc.lang && doc.lang !== "ko" ? `${doc.fileBase}_${doc.lang}_${stamp()}` : `${doc.fileBase}_${doc.watermark ? "미리보기초안" : doc.draft ? "초안" : "최종본"}_${stamp()}`;
  async function word() {
    if (beforeDl && !(await beforeDl())) return;
    setBusy("docx"); setMsg("");
    try {
      const { buildDocx } = await import("../../lib/review-prep/docx");
      const { loadChain } = await import("../../lib/review-prep/docfonts");
      let font: Awaited<ReturnType<typeof loadChain>> | null = null;
      try { font = await loadChain(doc.lang || "ko"); } catch { setMsg(t("글꼴을 받지 못해 글꼴 없이 만들었습니다(한글은 컴퓨터 기본 글꼴로 보입니다).")); }
      save(await buildDocx(doc, font), base + ".docx");
      onDone?.("docx"); afterDl();
    } catch { setMsg(t("Word 파일을 만들지 못했습니다. 작성 내용은 그대로 남아 있으니 다시 눌러 주세요.")); }
    setBusy("");
  }
  async function pdf() {
    if (beforeDl && !(await beforeDl())) return;
    setBusy("pdf"); setMsg("");
    try {
      const { buildPdf } = await import("../../lib/review-prep/pdf");
      save(await buildPdf(doc), base + ".pdf");
      onDone?.("pdf"); afterDl();
    } catch { setMsg(t("PDF 를 만들지 못했습니다. 작성 내용은 그대로 남아 있으니 다시 누르거나 Word 로 내려받아 주세요.")); }
    setBusy("");
  }
  return (
    <div>
      <div className="rp-btns">
        <button type="button" className="rp-btn" onClick={word} disabled={disabled || !!busy} data-rp="dl-docx">{busy === "docx" ? t("만드는 중…") : label ? t("{x} Word", { x: label }) : t("Word 내려받기")}</button>
        <button type="button" className="rp-btn sub" onClick={pdf} disabled={disabled || !!busy} data-rp="dl-pdf">{busy === "pdf" ? t("만드는 중…") : label ? t("{x} PDF", { x: label }) : t("PDF 내려받기")}</button>
      </div>
      {note && <p className="rp-small">{note}</p>}
      {msg && <p className="rp-banner warn" role="status">{msg}</p>}
      {ask === "ask" && askClear && (
        <div className="rp-card rp-askclear" data-rp="ask-clear" role="alertdialog" aria-labelledby="rp-ask-h">
          <b id="rp-ask-h">{t("이 기기에 저장된 입력을 지울까요?")}</b>
          <p className="rp-help" style={{ margin: "4px 0 0" }}>{t("내려받은 파일은 그대로 남습니다. 다른 사람과 함께 쓰는 기기라면 지우는 것이 안전합니다.")}{askClear.note ? ` ${askClear.note}` : ""}</p>
          <div className="rp-btns">
            <button type="button" className="rp-btn warn" data-rp="ask-clear-yes" onClick={() => { askClear.onClear(); setAsk("done"); }}>{t("지우기")}</button>
            <button type="button" className="rp-btn sub" data-rp="ask-clear-later" onClick={() => setAsk("")}>{t("나중에")}</button>
          </div>
        </div>
      )}
      {ask === "done" && <p className="rp-banner ok" data-rp="ask-clear-done" role="status">{t("이 기기에 저장된 입력을 지웠습니다. 지금 화면의 내용은 새로고침하거나 닫으면 사라지며, 이 화면에서 더 고쳐도 기기에 저장하지 않습니다.")}</p>}
    </div>
  );
}

export function statusText(v?: string) { return v ? STATUS_LABEL[v] || v : t("준비 필요"); }
