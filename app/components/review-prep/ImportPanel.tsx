"use client";
// LAW-UPLOAD-1201 — 판결문·결정서·처분서 / 외국인등록증·여권 사진 불러오기(선택) 공용 패널.
//  원칙(보스 msg 8691·8693·8695):
//  · 파일·추출 글자는 이 브라우저 메모리에서만 다룬다 — fetch·저장소(localStorage·IndexedDB·Cache) 어디에도 넣지 않는다.
//  · 추출 원문은 후보를 뽑자마자 버린다(판결문은 가림 처리한 글자만 화면에 남김).
//  · 후보는 자동으로 확정하지 않는다 — 항목마다 맞음/고침/버림을 고른 것만 onApply 로 넘긴다.
//  · [파일 지우기] = 파일 선택값·미리보기·후보표·가림 글자 모두 메모리에서 해제 + '지웠습니다' 표시.
import { useEffect, useRef, useState } from "react";
import type { Extracted } from "../../lib/review-prep/upload/extract";
import { maskTail } from "../../lib/review-prep/upload/mask";
import { t, N_ } from "../../lib/review-prep/i18n";

export type Cand = { key: string; label: string; value: string; note?: string; long?: boolean; secret?: "arc" | "passport" };
type Choice = "ok" | "edit" | "drop";
type Parsed = { cands: Cand[]; masked?: string; maskInfo?: string; kindLabel?: string };

const ERR: Record<string, string> = {
  too_big: N_("파일이 너무 큽니다(25MB 까지)."),
  bad_type: N_("PDF 또는 사진 파일(JPG·PNG 등)만 불러올 수 있습니다."),
  image_decode: N_("이 사진 형식을 열지 못했습니다. JPG·PNG 로 바꿔 다시 올려 주세요(아이폰 HEIC 는 '호환성 우선'으로 찍거나 스크린샷을 올려 주세요)."),
  ocr_load: N_("글자 인식 도구를 불러오지 못했습니다. 인터넷 연결을 확인하고 다시 시도해 주세요."),
};

export function ImportPanel(props: {
  id: string;
  mode: "judgment" | "id";
  title: string;
  intro: React.ReactNode;
  parse: (text: string) => Parsed;
  onApply: (picked: Record<string, string>) => string | void;
  defaultOpen?: boolean;
}) {
  const { mode } = props;
  const [open, setOpen] = useState(!!props.defaultOpen);
  const [busy, setBusy] = useState("");
  const [ratio, setRatio] = useState<number | undefined>();
  const [err, setErr] = useState("");
  const [errCode, setErrCode] = useState("");
  const [file, setFile] = useState<{ name: string; size: number; method: Extracted["method"]; pages: number } | null>(null);
  const [preview, setPreview] = useState("");
  const [parsed, setParsed] = useState<Parsed | null>(null);
  const [choice, setChoice] = useState<Record<string, Choice>>({});
  const [edit, setEdit] = useState<Record<string, string>>({});
  const [reveal, setReveal] = useState<Record<string, boolean>>({});
  const [applied, setApplied] = useState("");
  const [wiped, setWiped] = useState(false);
  const inputRef = useRef<HTMLInputElement>(null);
  const cancel = useRef({ cancelled: false });

  useEffect(() => { if (props.defaultOpen) setOpen(true); }, [props.defaultOpen]);
  // 화면을 떠나면 진행 중인 인식을 멈추고 메모리를 놓는다
  useEffect(() => () => { cancel.current.cancelled = true; }, []);

  function wipe(showMsg = true) {
    cancel.current.cancelled = true;
    cancel.current = { cancelled: false };
    if (inputRef.current) inputRef.current.value = "";
    setFile(null); setPreview(""); setParsed(null); setChoice({}); setEdit({}); setReveal({}); setApplied(""); setErr(""); setBusy(""); setRatio(undefined);
    setWiped(showMsg);
  }

  async function onFile(f: File | undefined) {
    if (!f) return;
    wipe(false);
    const sig = cancel.current;
    setBusy(t("파일 여는 중"));
    try {
      const { extractFile } = await import("../../lib/review-prep/upload/extract");
      const ex = await extractFile(f, mode, (m, r) => { if (!sig.cancelled) { setBusy(m); setRatio(r); } }, sig);
      if (sig.cancelled) return;
      let text = ex.text;
      // 개발 서버 전용 진단(프로덕션 빌드에서는 이 줄이 통째로 빠진다)
      if (process.env.NODE_ENV !== "production" && /[?&]ocrdebug=1/.test(location.search)) (window as unknown as { __rpOcr?: string }).__rpOcr = text;
      const p = props.parse(text);
      text = ""; // 원문은 여기서 버린다
      void text;
      setFile({ name: f.name, size: f.size, method: ex.method, pages: ex.pages });
      setPreview(ex.preview || "");
      setParsed(p);
      if (!p.cands.some((c) => c.value)) setErr(mode === "id" ? t("글자를 거의 읽지 못했습니다. 밝은 곳에서 카드·여권 사진면이 화면 가득 들어오게 다시 찍어 주세요. 직접 입력해도 됩니다.") : t("글자를 거의 읽지 못했습니다. 더 선명한 스캔이나 PDF 원본을 올리거나, 아래 칸에 직접 적어 주세요."));
    } catch (e) {
      if (sig.cancelled) return;
      const c = (e as Error).message;
      setErrCode(String(c).slice(0, 80)); // 화면에 보이지 않는 진단용 코드(파일 내용은 담지 않음)
      setErr(ERR[c] ? t(ERR[c]) : t("파일을 읽지 못했습니다. 다른 파일로 다시 시도하거나 직접 입력해 주세요."));
      if (inputRef.current) inputRef.current.value = "";
    } finally {
      if (!sig.cancelled) { setBusy(""); setRatio(undefined); }
    }
  }

  function apply() {
    if (!parsed) return;
    const out: Record<string, string> = {};
    for (const c of parsed.cands) {
      const ch = choice[c.key];
      if (ch === "ok" && c.value) out[c.key] = c.value;
      if (ch === "edit" && (edit[c.key] ?? c.value).trim()) out[c.key] = (edit[c.key] ?? c.value).trim();
    }
    const msg = props.onApply(out);
    setApplied(msg || t("확인한 {n}개 항목을 반영했습니다.", { n: Object.keys(out).length }));
  }

  const decided = parsed ? parsed.cands.filter((c) => choice[c.key]).length : 0;
  const picked = parsed ? parsed.cands.filter((c) => choice[c.key] === "ok" || choice[c.key] === "edit").length : 0;
  // LAW-TR-1202: 국적은 한국어 국명으로 저장·제출 — 외국어 화면에선 표시만 번역
  const show = (c: Cand) => (c.secret && !reveal[c.key] ? maskTail(c.value, c.secret) : c.key === "nationality" ? t(c.value) : c.value);

  return (
    <section className="rp-card rp-imp" id={props.id} data-rp={`import-${mode}`}>
      <h2 style={{ marginTop: 0 }}>{props.title}</h2>
      {!open ? (
        <>
          <div className="rp-help" style={{ margin: 0 }}>{props.intro}</div>
          <button type="button" className="rp-btn sub" onClick={() => setOpen(true)} data-rp={`import-open-${mode}`}>{t("열기")}</button>
        </>
      ) : (
        <>
          <div className="rp-help">{props.intro}</div>
          <p className="rp-banner info" data-rp="local-only">
            <b>{t("파일은 서버로 보내지 않습니다.")}</b> {t("이 기기의 브라우저 안에서만 글자를 읽고, 파일과 읽은 글자는 저장하지 않습니다.")}{" "}
            {t("화면을 닫거나 새로고침하면 사라지며, [파일 지우기]로 바로 지울 수도 있습니다.")}
          </p>
          <label className="rp-btn" style={{ cursor: busy ? "wait" : "pointer" }}>
            {mode === "id" ? t("사진 고르기·찍기") : t("파일 고르기(PDF·사진)")}
            <input ref={inputRef} type="file" data-rp={`file-${mode}`} accept={mode === "id" ? "image/*,application/pdf" : "application/pdf,image/*"} disabled={!!busy} style={{ position: "absolute", width: 1, height: 1, opacity: 0, overflow: "hidden" }} onChange={(e) => onFile(e.target.files?.[0])} />
          </label>
          {busy && (
            <p className="rp-banner info" role="status" data-rp="import-busy">
              {busy}{ratio !== undefined ? ` ${Math.round(ratio * 100)}%` : ""}… <span className="rp-small">{t("(사진·스캔은 기기에서 직접 읽어 1분 안팎 걸릴 수 있습니다)")}</span>
            </p>
          )}
          {err && <p className="rp-banner warn" role="alert" data-rp="import-err" data-code={errCode}>{err}</p>}
          {wiped && !file && <p className="rp-banner ok" role="status" data-rp="wiped">{t("지웠습니다. 파일·미리보기·읽은 글자를 이 화면의 메모리에서 모두 지웠습니다(서버에는 처음부터 보내지 않았습니다).")}</p>}

          {file && (
            <div className="rp-imp-file" data-rp="import-file">
              {preview && <img src={preview} alt={t("불러온 파일 첫 쪽 미리보기")} className={mode === "id" ? "rp-imp-thumb blur" : "rp-imp-thumb"} />}
              <div>
                <b>{file.name}</b>
                <div className="rp-small">{file.method === "pdf-text" ? t("PDF 글자층에서 읽음") : file.method === "image-ocr" ? t("사진에서 글자 인식(OCR)") : file.method === "pdf-ocr" ? t("스캔 PDF 에서 글자 인식(OCR)") : t("PDF 글자층 + 스캔 쪽 글자 인식")} · {t("{n}쪽", { n: file.pages })}{parsed?.kindLabel ? ` · ${t(parsed.kindLabel)}` : ""}</div>
                <button type="button" className="rp-btn warn" onClick={() => wipe(true)} data-rp="wipe-file">{t("파일 지우기")}</button>
              </div>
            </div>
          )}

          {parsed && (
            <div data-rp="confirm-table">
              <h3>{t("불러온 내용 확인")}</h3>
              <p className="rp-help">{t("자동으로 읽은")} <b>{t("후보")}</b>{t("입니다.")} {t("항목마다")} <b>{t("맞음·고침·버림")}</b>{t("을 골라 주세요.")} {t("고르지 않은 항목과 ‘버림’은 문서에 들어가지 않습니다.")}{mode === "id" ? " " + t("번호는 화면에서 뒷자리를 가려 보여 줍니다.") : ""}</p>
              {parsed.maskInfo && <p className="rp-small" data-rp="mask-info">{parsed.maskInfo}</p>}
              <div className="rp-imp-rows">
                {parsed.cands.map((c) => (
                  <div key={c.key} className="rp-imp-row" data-field={c.key} data-choice={choice[c.key] || ""}>
                    <div className="rp-imp-k">{t(c.label)}</div>
                    <div className="rp-imp-v">
                      {c.value ? <span className={c.long ? "long" : ""} data-rp="cand-value">{show(c)}</span> : <span className="rp-small">{t("(찾지 못함)")}</span>}
                      {c.secret && c.value && <button type="button" className="rp-linkbtn" onClick={() => setReveal((r) => ({ ...r, [c.key]: !r[c.key] }))}>{reveal[c.key] ? t("가리기") : t("전체 보기")}</button>}
                      {c.note && <div className="rp-small">{t(c.note)}</div>}
                      {choice[c.key] === "edit" && (c.long
                        ? <textarea aria-label={t("{label} 고치기", { label: t(c.label) })} value={edit[c.key] ?? c.value} onChange={(e) => setEdit((x) => ({ ...x, [c.key]: e.target.value }))} />
                        : <input type="text" aria-label={t("{label} 고치기", { label: t(c.label) })} value={edit[c.key] ?? c.value} onChange={(e) => setEdit((x) => ({ ...x, [c.key]: e.target.value }))} />)}
                    </div>
                    <div className="rp-imp-ch" role="radiogroup" aria-label={t("{label} 확인", { label: t(c.label) })}>
                      {(["ok", "edit", "drop"] as Choice[]).map((k) => (
                        <label key={k} className={"rp-chip" + (k === "ok" && !c.value ? " off" : "")}>
                          <input type="radio" name={`${props.id}-${c.key}`} data-ch={k} disabled={k === "ok" && !c.value} checked={choice[c.key] === k} onChange={() => setChoice((x) => ({ ...x, [c.key]: k }))} />
                          <span>{k === "ok" ? t("맞음") : k === "edit" ? t("고침") : t("버림")}</span>
                        </label>
                      ))}
                    </div>
                  </div>
                ))}
              </div>
              {parsed.masked && (
                <details className="rp-imp-text">
                  <summary>{t("읽은 글자 보기(남의 개인정보는 가림 처리됨)")}</summary>
                  <pre data-rp="masked-text">{parsed.masked}</pre>
                </details>
              )}
              <div className="rp-btns">
                <button type="button" className="rp-btn" onClick={apply} disabled={!picked} data-rp="import-apply">{t("확인한 항목 반영({n}개)", { n: picked })}</button>
                <span className="rp-small" style={{ alignSelf: "center" }}>{t("{done}/{total}개 확인함", { done: decided, total: parsed.cands.length })}</span>
              </div>
              {applied && <p className="rp-banner ok" role="status" data-rp="import-applied">{applied} {t("다 쓰셨으면 [파일 지우기]를 눌러 주세요.")}</p>}
            </div>
          )}
        </>
      )}
    </section>
  );
}
