// LAW-INTRO-1201(보스 msg 8823·8824) — 사범심사 준비 도구 상단 소개 블록.
// LAW-I18N-1201: 다른 언어는 t()로 번역(ko 는 원문 그대로 — t 는 한국어를 바꾸지 않는다).
// 제목·본문 두 문단은 보스 원문 그대로(글자 수정 금지).
// LAW-PAY-1202(보스 9073·9074): 필요서류 안내는 무료가 아님 — 반성문·탄원서 결제에 한 묶음으로 포함(무료 문구·배지 삭제). 가격 표시는 이 도구 3쪽에만(사이트 공통 가격 금지 규칙의 보스 승인 예외).
import { t, N_ } from "../../lib/review-prep/i18n";
export const INTRO_TITLE = N_("출입국 사범심사 전문 행정사의 실무 노하우를 AI에 담았습니다.");
export const INTRO_P1 = N_("저는 출입국 사범심사를 전문으로 다루는 행정사로서, 그동안 다양한 사건을 맡으며 쌓은 경험을 AI의 질문과 작성 기준에 반영했습니다. 사건 유형과 본인의 상황을 입력하면 어떤 서류를 준비해야 하는지, 반성문과 탄원서에 어떤 사실을 담아야 하는지 구체적으로 안내합니다.");
export const INTRO_P2 = N_("실제로 한 피해 회복과 재발 방지 노력, 한국에 계속 체류해야 하는 사정이 출입국 담당자에게 구체적으로 전달되도록, 본인의 이야기와 이를 뒷받침하는 자료를 연결해 반성문과 탄원서 초안을 작성해 드립니다.");

const I = { width: 22, height: 22, viewBox: "0 0 24 24", fill: "none", stroke: "currentColor", strokeWidth: 1.8, strokeLinecap: "round" as const, strokeLinejoin: "round" as const, "aria-hidden": true };
const IconList = () => <svg {...I}><rect x="5" y="3" width="14" height="18" rx="2" /><path d="M9 8h6M9 12h6M9 16h4" /></svg>;
const IconPen = () => <svg {...I}><path d="M4 20h4L19 9l-4-4L4 16v4z" /><path d="M13.5 6.5l4 4" /></svg>;
const IconPeople = () => <svg {...I}><circle cx="9" cy="8" r="3" /><circle cx="17" cy="9" r="2.5" /><path d="M3 20c0-3.3 2.7-6 6-6s6 2.7 6 6M15 14.2c.6-.1 1.3-.2 2-.2 2.5 0 4 1.8 4 4.5" /></svg>;

export default function Intro() {
  return (
    <section className="rp-intro" data-rp="intro" aria-labelledby="rp-intro-t">
      <p className="rp-intro-t" id="rp-intro-t" data-rp="intro-title">{t(INTRO_TITLE)}</p>
      <div className="rp-intro-price" data-rp="intro-price">
        <span className="lbl">{t("필요서류 안내 + 반성문·탄원서 작성 = 한 묶음")}</span>
        <b className="amt">{t("문서 1장 11,000원")} <span>{t("(부가세 포함)")}</span></b>
      </div>
      <p className="rp-intro-note" data-rp="intro-note">{t("반성문 1장 · 탄원서는 작성자 1명당 1장 · 내 상황 필요서류 목록은 반성문·탄원서와 함께 제공 · 외국어 이용 시 확인용 번역본 함께 제공")}</p>
      <ul className="rp-intro-ben" data-rp="intro-benefits">
        <li data-rp="intro-docs"><IconList /><span>{t("내 사건·상황에 맞는 필요서류 목록")} <small>{t("(반성문·탄원서와 함께 제공)")}</small></span></li>
        <li><IconPen /><span>{t("반성문 초안")}</span></li>
        <li><IconPeople /><span>{t("가족·동료 탄원서 초안")}</span></li>
      </ul>
      <p className="rp-intro-p" data-rp="intro-p1">{t(INTRO_P1)}</p>
      <p className="rp-intro-p" data-rp="intro-p2">{t(INTRO_P2)}</p>
    </section>
  );
}
