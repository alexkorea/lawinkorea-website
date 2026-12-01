"use client";
// LAW-JURIS-1201 B — 관할 출입국 칸: 현재 후보(서류에서 읽음 표시) + 주소로 찾기(브라우저 안 계산, 저장·전송 없음) + 직접 고르기.
import { useMemo, useState } from "react";
import { findJurisdiction, areaLabel, officeById, OFFICES, UNKNOWN_NOTE } from "../../lib/review-prep/juris";
import { t, getLang } from "../../lib/review-prep/i18n";

const UNKNOWN_HEAD = /^관할 확인 필요 — /; // i18n-ignore (jurisdiction.yaml 문구 앞머리 — 비교용)

export function JurisPicker({ officeId, src, onPick, compact }: { officeId?: string; src?: string; onPick: (id: string, area?: string) => void; compact?: boolean }) {
  const [addr, setAddr] = useState("");
  const [open, setOpen] = useState(!officeId && !compact);
  const res = useMemo(() => (addr.trim() ? findJurisdiction(addr) : null), [addr]);
  const cur = officeById(officeId);
  return (
    <div className="rp-card" data-rp="juris" style={{ background: "#f8fafc" }}>
      <b>{t("관할 출입국·외국인관서")}</b>
      {cur ? (
        <p style={{ margin: "6px 0" }} data-rp="juris-current">
          <span data-rp="juris-name">{t(cur.name)}</span> <span className="rp-small">· {cur.addr} · {cur.tel}</span>
          {src && <span className="rp-chip" data-rp="from-doc-chip" style={{ marginLeft: 6 }}>{t("{src}에서 읽음", { src: t(src) })}</span>}
        </p>
      ) : <p className="rp-help" style={{ margin: "6px 0" }} data-rp="juris-none">{t("아직 정하지 않았습니다. 주소(체류지)로 찾거나 직접 고르세요.")} {getLang() === "ko" ? <>{t("모르면")} {UNKNOWN_NOTE.replace(UNKNOWN_HEAD, "")}</> : t(UNKNOWN_NOTE)}</p>}
      {!open ? <button type="button" className="rp-linkbtn" onClick={() => setOpen(true)} data-rp="juris-open">{cur ? t("다른 관서로 바꾸기") : t("관할 찾기")}</button> : (
        <>
          <div className="rp-q" style={{ margin: "8px 0" }}>
            <label htmlFor="rp-juris-addr">{t("주소로 찾기(시·군·구까지만 적어도 됨 — 저장·전송하지 않음)")}</label>
            <input id="rp-juris-addr" type="text" autoComplete="off" placeholder={t("예: 경기도 안산시 단원구")} value={addr} onChange={(e) => setAddr(e.target.value)} data-rp="juris-addr" />
          </div>
          {res?.status === "ok" && (
            <p className="rp-banner info" data-rp="juris-result">{areaLabel(res.area)} → <b>{t(res.office.name)}</b> <button type="button" className="rp-btn sub" style={{ minHeight: 40, padding: "4px 12px", marginLeft: 6 }} onClick={() => { onPick(res.office.id, areaLabel(res.area)); setAddr(""); setOpen(false); }} data-rp="juris-use">{t("이 관서로")}</button></p>
          )}
          {res?.status === "choose" && (
            <div className="rp-banner warn" data-rp="juris-choose">{t("같은 이름이 두 곳에 있습니다 — 고르세요:")}{" "}
              {res.options.map((o) => <button key={o.office.id} type="button" className="rp-btn sub" style={{ minHeight: 40, padding: "4px 10px", margin: 4 }} onClick={() => { onPick(o.office.id, areaLabel(o.area)); setAddr(""); setOpen(false); }}>{o.area.sido} → {t(o.office.name)}</button>)}
            </div>
          )}
          {res?.status === "unknown" && addr.trim().length > 1 && <p className="rp-banner warn" data-rp="juris-unknown">{res.reason === "no_sido" ? t("시·도를 함께 적어 주세요(예: 경기도 안산시).") + " " : ""}{t(UNKNOWN_NOTE)}</p>}
          <label className="rp-small" style={{ display: "block" }}>{t("또는 직접 고르기")}{" "}
            <select data-rp="juris-select" value={officeId || ""} onChange={(e) => { if (e.target.value) { onPick(e.target.value); setOpen(false); } }}>
              <option value="">{t("— 관서 고르기 —")}</option>
              {OFFICES.map((o) => <option key={o.id} value={o.id}>{t(o.name)}</option>)}
            </select>
          </label>
        </>
      )}
    </div>
  );
}
