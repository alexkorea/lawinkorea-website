"use client";
// LAW-PAY-1202(보스 msg 9073·9074) — 필요서류 목록 = 반성문·탄원서 결제 묶음의 한 부분.
//  · 결제(입금 확인) 전에는 목록 내용을 보여 주지 않는다(안내만). 필요서류만 따로 받는 무료 경로 없음.
//  · 결제 후에는 반성문·탄원서 화면의 내려받기 묶음 안에 필요서류 목록(Word·PDF)이 함께 있다.
import { composeChecklist } from "../../lib/review-prep/compose";
import { selectedCases, type PrepState } from "../../lib/review-prep/rules";
import type { Doc } from "../../lib/review-prep/doc-model";
import { t, langPath, getLang, LANG_NAME } from "../../lib/review-prep/i18n";
import { Downloads } from "./ui";
import { BundleCard } from "./PayPanel";

type AskClear = { onClear: () => void; note?: string };

/** 필요서류 목록 내려받기(한국어 · 다른 언어 화면이면 한국어 목록 + 확인용 번역 목록) */
export function ChecklistDownloads({ p, askClear }: { p: PrepState; askClear?: AskClear }) {
  const L = getLang();
  if (L === "ko") return <Downloads doc={composeChecklist(p)} label={t("필요서류 목록")} askClear={askClear} />;
  const docKo = composeChecklist(p, "ko");
  const docTr: Doc = { ...composeChecklist(p, L), lang: L, banner: `${t("확인용 번역 — 서류를 낼 때는 한국어 목록을 쓰세요")} (확인용 번역)` }; // i18n-ignore
  return (
    <div className="rp-dl2" data-rp="dl2">
      <div className="rp-card" data-rp="dl-ko"><b>{t("① 한국어 목록 — 상담·서류 발급 때 보여 주는 용")}</b><Downloads doc={docKo} label={t("한국어 목록")} askClear={askClear} /></div>
      <div className="rp-card" data-rp="dl-tr"><b>{t("② {lang} 목록 — 확인용", { lang: LANG_NAME[L] })}</b><Downloads doc={docTr} label={t("{lang} 목록", { lang: LANG_NAME[L] })} askClear={askClear} /></div>
    </div>
  );
}

/** 결제 후 반성문·탄원서 화면의 묶음 카드 — 필요서류 목록이 같은 묶음 안에 */
export function ChecklistBundle({ p }: { p: PrepState }) {
  const has = selectedCases(p).length > 0 || !!p.answers.stage;
  return (
    <div className="rp-card rp-bundle-dl" data-rp="bundle-checklist">
      <h3 style={{ marginTop: 0 }}>{t("묶음에 함께 들어 있는 내 상황 필요서류 목록")}</h3>
      {has ? (
        <>
          <p className="rp-help" style={{ marginTop: 0 }}>{t("반성문·탄원서와 함께 내는 서류를 준비하는 목록입니다. 화면에서 상태(준비 중·확보 등)를 바꾸며 보려면")} <a href={langPath("/review-prep?step=result")} data-rp="bundle-open-list">{t("필요서류 목록 화면")}</a>{t("으로 가세요.")}</p>
          <ChecklistDownloads p={p} />
        </>
      ) : (
        <p className="rp-help" data-rp="bundle-need-prep">{t("필요서류 질문에 아직 답하지 않았습니다.")} <a href={langPath("/review-prep")}>{t("필요서류 질문")}</a>{t("에 답하면 내 상황에 맞는 목록이 이 묶음에 만들어집니다.")}</p>
      )}
    </div>
  );
}

/** 결제 전 필요서류 결과 화면 — 목록 내용 없이 안내만 */
export function ChecklistLocked({ pending }: { pending: boolean }) {
  return (
    <div className="rp-card" data-rp="docs-locked">
      <p className="rp-banner info" style={{ marginTop: 0 }}><b>{t("반성문이나 탄원서를 결제하면 내 상황에 맞는 필요서류 목록도 한 묶음으로 함께 받습니다.")}</b> {t("지금까지 입력한 답은 이 기기에 저장되어 있어, 입금이 확인되면 이 화면에서 바로 목록이 열립니다.")}</p>
      <BundleCard />
      {pending ? (
        <p className="rp-banner warn" data-rp="docs-locked-pending">{t("형사절차가 아직 진행 중이라 지금은 결제할 수 없습니다. 처분·판결이 나온 뒤 반성문이나 탄원서를 결제하면 목록을 함께 받습니다.")}</p>
      ) : (
        <div className="rp-btns">
          <a className="rp-btn" href={langPath("/review-prep/statement#rp-pay")} data-rp="docs-locked-stmt">{t("반성문 작성·결제")}</a>
          <a className="rp-btn sub" href={langPath("/review-prep/petition#rp-pay")} data-rp="docs-locked-pet">{t("탄원서 작성·결제")}</a>
        </div>
      )}
    </div>
  );
}
