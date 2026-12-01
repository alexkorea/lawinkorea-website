"use client";
// LAW-UPLOAD-1201 — 판결문 불러오기 / 신분증 불러오기 (ImportPanel 위에 규칙 해석기를 얹은 것)
import { ImportPanel, type Cand } from "./ImportPanel";
import { parseJudgment } from "../../lib/review-prep/upload/parse-judgment";
import { idCandidates } from "../../lib/review-prep/upload/parse-id";
import { t, N_ } from "../../lib/review-prep/i18n";

export function JudgmentImport({ selfName, onApply, defaultOpen }: { selfName?: string; onApply: (v: Record<string, string>) => string | void; defaultOpen?: boolean }) {
  return (
    <ImportPanel
      id="rp-import"
      mode="judgment"
      title={t("판결문·약식명령·사건처분결과증명서·불송치 결정 통지서 불러오기(선택)")}
      defaultOpen={defaultOpen}
      intro={<>{t("갖고 있는 판결문·약식명령·결정서·처분서(PDF 또는 사진)를 불러오면 사건번호·법원·선고일·죄명·주문·확정 표시와")} <b>{t("판결에서 인정된 사실")}</b>{t("을 찾아 칸 채우기를 돕습니다. 꼭 필요한 것은 아니며, 없으면 직접 적으면 됩니다.")}</>}
      parse={(text) => {
        const r = parseJudgment(text, { selfName });
        const s = r.stats;
        const parts = [s.ids && t("등록번호 {n}곳", { n: s.ids }), s.names.length && t("이름 {n}명", { n: s.names.length }), s.addrs && t("주소 {n}곳", { n: s.addrs }), s.phones && t("연락처 {n}곳", { n: s.phones }), s.mails && t("메일 {n}곳", { n: s.mails })].filter(Boolean);
        const cands: Cand[] = r.fields.map((f) => ({ key: f.key, label: f.label, value: f.value, note: f.note || (f.key === "facts" ? N_("판결이 인정한 사실입니다. 본인이 인정하는 사실과 따로 표시됩니다.") : undefined), long: f.key === "facts" || f.key === "order" }));
        return { cands, masked: r.masked, kindLabel: r.fields.find((f) => f.key === "docType")?.value, maskInfo: parts.length ? t("자동으로 가린 것: {list} (피해자·증인·다른 피고인 이름, 주민·외국인등록번호, 주소, 연락처 → ○○○·(가림))", { list: parts.join(", ") }) : t("가릴 개인정보를 찾지 못했습니다. 사실 칸에 남의 이름·주소가 있으면 ‘고침’으로 지워 주세요.") };
      }}
      onApply={onApply}
    />
  );
}

export function IdImport({ onApply, intro }: { onApply: (v: Record<string, string>) => string | void; intro?: React.ReactNode }) {
  return (
    <ImportPanel
      id="rp-id-import"
      mode="id"
      title={t("외국인등록증·여권 사진 불러오기(선택)")}
      intro={intro || <>{t("외국인등록증 앞면이나 여권 사진면을 찍어 올리면 이름·국적·생년월일 등을 찾아 ‘본인 정보’ 칸을 채웁니다.")} <b>{t("꼭 필요한 것은 아닙니다")}</b> — {t("직접 입력해도 됩니다. 번호는 AI 문장 다듬기에 보내지 않습니다.")}</>}
      parse={(text) => {
        const r = idCandidates(text);
        const cands: Cand[] = r.list.map((c) => ({ ...c, secret: c.key === "arcNo" ? "arc" : c.key === "passportNo" ? "passport" : undefined }));
        return { cands, kindLabel: r.kind === "passport" ? N_("여권") : r.kind === "arc" ? N_("외국인등록증") : "" };
      }}
      onApply={onApply}
    />
  );
}
