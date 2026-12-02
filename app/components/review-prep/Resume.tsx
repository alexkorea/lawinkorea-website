"use client";
// LAW-STORE-1201(보스 8705·8707) — 다시 들어왔을 때 '이어서 쓰기 / 새로 시작' 선택, 7일 지난 저장분 자동 삭제 안내.
import { useEffect, useState } from "react";
import { t } from "../../lib/review-prep/i18n";
import { purgeExpired, sessionChosen, markChosen, loadOwner, KEEP_DAYS } from "../../lib/review-prep/store";

const fmt = (ms: number) => { const d = new Date(ms); const z = (n: number) => String(n).padStart(2, "0"); return `${d.getFullYear()}-${z(d.getMonth() + 1)}-${z(d.getDate())} ${z(d.getHours())}:${z(d.getMinutes())}`; };

// scope: "app"(신청인 — 필요서류·반성문·탄원 요청 공통) 또는 "pet:<초대id>"(탄원인).
// savedAt(): 저장분 마지막 수정 시각(없으면 0). onNew(): 이 기기 저장분 지우기.
// 앱의 불러오기 effect 보다 먼저 선언해야 한다(만료분을 먼저 지운 뒤 불러오도록).
export function useResume(scope: string | null, savedAt: () => number, onNew: () => void, extraNote?: string) {
  const [at, setAt] = useState(0);
  const [ownerNote, setOwnerNote] = useState(false);
  const [purged, setPurged] = useState("");
  useEffect(() => {
    if (!scope) return;
    const r = purgeExpired();
    if (scope === "app" ? r.app : r.pets > 0) setPurged(t("마지막 수정 후 {n}일이 지나 이 기기에 저장돼 있던 입력을 자동으로 지웠습니다.", { n: KEEP_DAYS }));
    if (sessionChosen(scope)) return;
    const ts = savedAt();
    if (ts) { setAt(ts); setOwnerNote(scope === "app" && !!loadOwner()); } else markChosen(scope);
  }, [scope]); // eslint-disable-line react-hooks/exhaustive-deps

  const gate = at ? (
    <section className="rp-card rp-resume" data-rp="resume" role="dialog" aria-labelledby="rp-resume-h">
      <h2 id="rp-resume-h" style={{ marginTop: 0 }}>{t("이전에 쓰던 내용이 이 기기에 있습니다")}</h2>
      <p className="rp-help">{t("마지막 수정: {at}. 이어서 쓰거나, 이 기기에 저장된 내용을 지우고 새로 시작할 수 있습니다. 마지막 수정 후 {n}일이 지나면 자동으로 지워집니다.", { at: fmt(at), n: KEEP_DAYS })}</p>
      {extraNote && <p className="rp-small">{t(extraNote)}</p>}
      {ownerNote && <p className="rp-small" data-rp="resume-owner-note">{t("새로 시작하면 이 기기에 있던 탄원 링크 관리 기록도 지워져 이 기기에서 링크 목록을 다시 볼 수 없습니다. 서버에 있는 링크·탄원서는 14일 뒤 자동으로 지워집니다. 지금 바로 지우려면 [이어서 쓰기]를 누른 뒤 탄원서 요청 화면에서 [지금 모두 삭제]를 눌러 주세요.")}</p>}
      <div className="rp-btns">
        <button type="button" className="rp-btn" data-rp="resume-continue" onClick={() => { if (scope) markChosen(scope); setAt(0); }}>{t("이전에 쓰던 내용 이어서 쓰기")}</button>
        <button type="button" className="rp-btn warn" data-rp="resume-new" onClick={() => { onNew(); if (scope) markChosen(scope); location.reload(); }}>{t("새로 시작(이 기기 저장분 지움)")}</button>
      </div>
    </section>
  ) : null;
  const note = purged ? <p className="rp-banner info" data-rp="purged" role="status">{purged}</p> : null;
  return { gate, note };
}
