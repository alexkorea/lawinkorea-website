"use client";
// LAW-PAY-1202(보스 msg 9078) — 입력 칸마다 [작성 예시 보기] → [예시 넣기]. 회색 placeholder 와 별개로, 펼쳐 보고 바로 채운다.
//  · 외국어 화면: 그 언어 예시(넣기 대상) + 한국어 제출본 예시(원고 한국어 그대로)
//  · 넣은 뒤 그대로 두면 칸 아래에 '예시 그대로' 경고 — 본인 사실로 고치게 한다.
import { t, getLang } from "../../lib/review-prep/i18n";
import { EX_GUIDE, type Ex } from "../../lib/review-prep/examples";

const norm = (s: string) => s.replace(/\s+/g, " ").trim();
/** 칸 값이 예시 문장(한국어 원문 또는 번역) 그대로인지 */
export function isExampleText(list: Ex[], v: unknown): boolean {
  const vals = Array.isArray(v) ? v.map((x) => (x && typeof x === "object" ? String((x as { text?: string }).text || "") : String(x || ""))) : [String(v ?? "")];
  return vals.some((s) => !!norm(s) && list.some((e) => norm(e.text) === norm(s) || norm(t(e.text)) === norm(s)));
}

export function ExampleBox({ list, value, onInsert, id }: { list: Ex[]; value: unknown; onInsert: (text: string, ex: Ex) => void; id: string }) {
  if (!list.length) return null;
  const L = getLang();
  const cur = typeof value === "string" ? value.trim() : "";
  return (
    <>
      {isExampleText(list, value) && <p className="rp-help rp-ex-left" data-rp="ex-left">{t("예시 문장이 그대로 남아 있습니다 — 본인의 실제 사실로 고쳐 주세요.")}</p>}
      <details className="rp-ex" data-rp="ex" data-ex={id}>
        <summary>{t("작성 예시 보기")}</summary>
        {list.map((e, i) => (
          <div key={i} className="rp-ex-item" data-rp="ex-item">
            {e.tag && <span className="rp-chip">{t(e.tag)}</span>}
            <p className="rp-ex-text" data-rp="ex-text">{t(e.text)}</p>
            {L !== "ko" && <p className="rp-small rp-ex-ko" data-rp="ex-ko" lang="ko"><b>{t("한국어 제출본 예시")}</b> {e.text}</p>}
            <button type="button" className="rp-btn sub" data-rp="ex-insert" onClick={() => {
              const text = t(e.text);
              if (cur && cur !== text && !confirm(t("지금 적은 내용을 이 예시로 바꿀까요?"))) return;
              onInsert(text, e);
            }}>{t("예시 넣기")}</button>
          </div>
        ))}
        <p className="rp-small rp-ex-guide" data-rp="ex-guide">{t(EX_GUIDE)}</p>
      </details>
    </>
  );
}
