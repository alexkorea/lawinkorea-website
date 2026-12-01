// LAW-JURIS-1201 C (보스 msg 8803) — 올린 서류의 종류를 브라우저 안에서 규칙(제목·핵심 낱말)으로 고르고,
//  종류별로 '후보' 값을 뽑는다. 확정하지 않는다 — 확인표에서 사용자가 맞음/고침/버림을 고른 것만 반영.
//  상태는 문서가 증명하는 단계까지만: 매매계약서만 있으면 '계약'(이전 완료 아님), 예약 확인은 '예약'(이수 아님).
import { normalizeText } from "./parse-judgment";
import { maskSensitive } from "./mask";
import { OFFICES } from "../juris";

export type DocKind =
  | "arc" | "arc_back" | "passport"
  | "judgment" | "summary_order" | "pros_result" | "nonreferral" | "summary_trial" | "fine_receipt"
  | "immig_summons" | "immig_supplement" | "immig_disposition"
  | "edu_cert" | "edu_reservation"
  | "employment" | "business" | "study" | "family_rel" | "child_school"
  | "car_contract" | "car_register" | "insurance" | "settlement" | "volunteer" | "donation"
  | "other";

export const KIND_LABEL: Record<DocKind, string> = {
  arc: "외국인등록증(앞면)", arc_back: "외국인등록증(뒷면 — 체류지)", passport: "여권",
  judgment: "판결문", summary_order: "약식명령", pros_result: "처분결과 통지서·증명서(공소청·옛 검찰청)", nonreferral: "불송치 결정 통지서(수사결과 통지)", summary_trial: "즉결심판 서류", fine_receipt: "벌금 납부 영수증",
  immig_summons: "출입국 출석요구서", immig_supplement: "출입국 보완(추가 서류) 요청서", immig_disposition: "출입국 처분서(결정서)",
  edu_cert: "교육 이수 확인서·이수증", edu_reservation: "교육 예약·신청 확인",
  employment: "재직증명서", business: "사업자등록증명", study: "본인 재학증명서", family_rel: "가족관계증명서", child_school: "자녀 재학(원)증명서",
  car_contract: "자동차 매매계약서", car_register: "자동차등록원부", insurance: "보험금 지급 확인", settlement: "합의서", volunteer: "자원봉사 확인서", donation: "기부금 영수증·기부 확인서",
  other: "그 밖의 서류",
};
/** 화면 고르기 순서 */
export const KIND_ORDER: DocKind[] = ["arc", "arc_back", "passport", "judgment", "summary_order", "pros_result", "nonreferral", "summary_trial", "fine_receipt", "immig_summons", "immig_supplement", "immig_disposition", "edu_cert", "edu_reservation", "employment", "business", "study", "family_rel", "child_school", "car_contract", "car_register", "insurance", "settlement", "volunteer", "donation", "other"];
/** 신분증 묶음(장별 결과를 하나의 확인표로 합친다) */
export const ID_KINDS: DocKind[] = ["arc", "arc_back", "passport"];
/** 여러 장·여러 PDF 를 올린 순서대로 이어 붙여 한 문서로 읽는 종류 */
export const MERGE_KINDS: DocKind[] = ["judgment", "summary_order", "pros_result", "nonreferral", "summary_trial", "immig_summons", "immig_supplement", "immig_disposition"];

// 결과 '필요서류 목록'에서 '보유(올림)'으로 체크할 서류 id(rules.yaml docs)
export const KIND_DOCS: Record<DocKind, string[]> = {
  arc: ["passport_arc"], arc_back: ["passport_arc"], passport: ["passport_arc"],
  judgment: ["judgment_copy"], summary_order: ["summary_order_copy"], pros_result: ["pros_result_doc"], nonreferral: ["police_nonreferral_doc"], summary_trial: ["summary_trial_doc"], fine_receipt: ["fine_paid"],
  immig_summons: ["notice_copy"], immig_supplement: ["notice_copy"], immig_disposition: ["notice_copy"],
  edu_cert: ["edu_cert", "pros_edu_cert"], edu_reservation: ["edu_reservation"],
  employment: ["employment_cert"], business: ["business_cert"], study: ["study_cert"], family_rel: ["family_relation", "child_relation"], child_school: ["child_school_cert"],
  car_contract: ["car_sale_contract"], car_register: [], insurance: ["insurance_doc"], settlement: ["settlement_doc"], volunteer: ["volunteer_cert"], donation: ["donation_receipt"],
  other: [],
};

const sp = (w: string) => w.split("").map((c) => c.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")).join("\\s*");
const has = (t: string, ...ws: string[]) => ws.some((w) => new RegExp(sp(w)).test(t));

type Rule = { kind: DocKind; score: (t: string, top: string) => number };
// top = 앞 400자(제목 자리). 제목에 있으면 점수가 크다.
const R: Rule[] = [
  { kind: "passport", score: (t) => (/P<[A-Z<]{3}/.test(t.replace(/\s/g, "")) ? 10 : 0) + (/PASSPORT/i.test(t) ? 3 : 0) },
  { kind: "arc", score: (t) => (/외\s*국\s*인\s*등\s*록\s*증|RESIDENCE\s*CARD/i.test(t) ? 6 : 0) + (/\d{6}\s*-\s*[5-8]\d{6}/.test(t) ? 3 : 0) - (has(t, "체류지", "신고일") && !/\d{6}\s*-\s*[5-8]\d{6}/.test(t) ? 6 : 0) },
  { kind: "arc_back", score: (t) => (has(t, "체류지 변경", "체류지변경") ? 7 : 0) + (has(t, "신고일") && has(t, "체류지") ? 5 : 0) + (/(신고일|체류지)[\s\S]{0,40}(Address|Date)/i.test(t) ? 2 : 0) + (has(t, "허가일자", "체류기간 연장") ? 1 : 0) },
  { kind: "judgment", score: (t, top) => (/판\s*결(?!\s*확\s*정\s*증\s*명)/.test(top) ? 6 : 0) + (has(t, "주 문") ? 2 : 0) + (has(t, "이 유", "범죄사실") ? 2 : 0) + (/\d{4}\s*고\s*(단|합|정)\s*\d+/.test(t) ? 3 : 0) - (has(top, "약식명령") ? 5 : 0) },
  { kind: "summary_order", score: (t, top) => (has(top, "약식명령") ? 9 : has(t, "약식명령") ? 3 : 0) + (/\d{4}\s*고\s*약\s*\d+/.test(t) ? 4 : 0) },
  { kind: "pros_result", score: (t, top) => (has(top, "처분결과 통지", "사건처분결과 증명", "사건결정결과 증명", "처분결과통지") ? 9 : 0) + (has(t, "기소유예", "혐의없음", "죄가안됨", "공소권없음") ? 3 : 0) + (has(t, "공소청", "검찰청") ? 2 : 0) + (/\d{4}\s*형\s*제?\s*\d+/.test(t) ? 2 : 0) - (has(t, "불송치") ? 4 : 0) },
  { kind: "nonreferral", score: (t, top) => (has(t, "불송치") ? 6 : 0) + (has(top, "수사결과 통지") ? 4 : 0) + (has(t, "경찰서") ? 1 : 0) },
  { kind: "summary_trial", score: (t, top) => (has(top, "즉결심판") ? 9 : has(t, "즉결심판") ? 3 : 0) },
  { kind: "fine_receipt", score: (t, top) => (has(top, "영수증") && has(t, "벌금") ? 8 : 0) + (has(t, "납부") && has(t, "벌금") ? 2 : 0) },
  { kind: "immig_summons", score: (t, top) => (has(top, "출석요구서", "출석 요구서", "출석통지", "출석 통지") ? 7 : 0) + (has(t, "출입국") ? 3 : 0) - (has(t, "경찰서") && !has(t, "출입국") ? 6 : 0) },
  { kind: "immig_supplement", score: (t, top) => (has(top, "보완요청", "보완 요청", "자료제출 요구", "서류보완", "보정요구") ? 7 : 0) + (has(t, "출입국") ? 3 : 0) },
  { kind: "immig_disposition", score: (t, top) => (has(top, "출국명령서", "강제퇴거명령서", "출국권고서", "처분서", "통고처분", "불허가 통지", "결정서") ? 7 : 0) + (has(t, "출입국") ? 3 : 0) + (has(t, "출국기한", "출국 기한") ? 2 : 0) - (has(top, "판결") ? 5 : 0) },
  { kind: "edu_cert", score: (t, top) => (has(top, "이수증", "수료증", "이수 확인서", "이수확인서", "수강 확인", "교육 이수") ? 8 : 0) + (has(t, "이수", "수료") ? 2 : 0) + (has(t, "교육") ? 1 : 0) - (has(t, "예약") ? 2 : 0) },
  { kind: "edu_reservation", score: (t, top) => (has(top, "예약 확인", "예약확인", "신청 확인", "접수 확인", "예약내역", "신청내역") ? 7 : 0) + (has(t, "교육") ? 2 : 0) + (has(t, "예약", "신청") ? 1 : 0) },
  { kind: "employment", score: (t, top) => (has(top, "재직증명서", "경력증명서", "근로소득 원천징수영수증") ? 9 : 0) + (has(t, "재직기간", "입사일") ? 2 : 0) },
  { kind: "business", score: (t, top) => (has(top, "사업자등록증명", "사업자등록증", "납세증명서") ? 9 : 0) },
  { kind: "study", score: (t, top) => (has(top, "재학증명서", "성적증명서") ? 6 : 0) + (has(t, "대학교", "대학원", "어학원", "한국어학당") ? 2 : 0) - (has(t, "초등학교", "중학교", "고등학교", "유치원", "어린이집") ? 4 : 0) },
  { kind: "child_school", score: (t, top) => (has(top, "재학증명서", "재원증명서", "재원확인서", "재원 확인서") ? 5 : 0) + (has(t, "초등학교", "중학교", "고등학교", "유치원", "어린이집") ? 4 : 0) },
  { kind: "family_rel", score: (t, top) => (has(top, "가족관계증명서", "가족관계 증명서", "출생증명서", "혼인관계증명서", "친족관계") ? 9 : 0) },
  { kind: "car_contract", score: (t, top) => (has(top, "자동차 양도증명서", "자동차양도증명서", "매매계약서") ? 7 : 0) + (has(t, "자동차", "차량", "차대번호") ? 2 : 0) + (has(t, "매도인", "양도인") ? 1 : 0) },
  { kind: "car_register", score: (t, top) => (has(top, "자동차등록원부", "자동차 등록원부", "말소사실증명", "자동차말소등록") ? 9 : 0) + (has(t, "등록번호") && has(t, "차대번호") ? 1 : 0) },
  { kind: "insurance", score: (t, top) => (has(t, "보험금") ? 4 : 0) + (has(top, "지급 내역", "지급내역", "지급 확인", "지급결의", "보험금 지급") ? 5 : 0) + (has(t, "손해사정", "대인", "대물") ? 1 : 0) },
  { kind: "settlement", score: (t, top) => (has(top, "합의서", "합 의 서") ? 9 : 0) + (has(t, "처벌을 원하지", "처벌불원") ? 3 : 0) },
  { kind: "volunteer", score: (t, top) => (has(top, "자원봉사", "봉사활동") ? 8 : 0) + (has(t, "실적", "봉사시간", "1365", "VMS") ? 2 : 0) },
  { kind: "donation", score: (t, top) => (has(top, "기부금 영수증", "기부금영수증", "기부 확인", "후원금 영수증") ? 9 : 0) + (has(t, "기부") ? 1 : 0) },
];

export type Classified = { kind: DocKind; sure: boolean; ranked: { kind: DocKind; score: number }[] };
export function classify(raw: string): Classified {
  const t = normalizeText(raw);
  const top = t.slice(0, 400);
  const ranked = R.map((r) => ({ kind: r.kind, score: r.score(t, top) })).filter((x) => x.score > 0).sort((a, b) => b.score - a.score);
  if (!ranked.length) return { kind: "other", sure: false, ranked };
  const [a, b] = ranked;
  // 점수가 낮거나 1·2위가 가까우면 사용자에게 고르게 한다
  const sure = a.score >= 6 && (!b || a.score - b.score >= 3);
  return { kind: a.kind, sure, ranked: ranked.slice(0, 4) };
}

// ── 종류별 후보 ──────────────────────────────────────────────────────────────
export type KCand = { key: string; label: string; value: string; note?: string; long?: boolean; secret?: "arc" | "passport" };
const DT = "(\\d{4})\\s*[.\\-/년]\\s*(\\d{1,2})\\s*[.\\-/월]\\s*(\\d{1,2})";
const fmt = (y: string, m: string, d: string) => `${+y}-${String(+m).padStart(2, "0")}-${String(+d).padStart(2, "0")}`;
function dateAfter(t: string, ...labels: string[]): string {
  for (const l of labels) {
    const m = new RegExp(`${sp(l)}[^\\n\\d]{0,20}${DT}`).exec(t);
    if (m) return fmt(m[1], m[2], m[3]);
  }
  return "";
}
/** 문서 끝쪽(작성·발송일 자리)의 마지막 날짜 */
function lastDate(t: string): string { const all = [...t.slice(-400).matchAll(new RegExp(DT, "g"))]; const m = all[all.length - 1]; return m ? fmt(m[1], m[2], m[3]) : ""; }
const trimP = (s: string) => s.replace(/^[\s.,·|:;\-—]+/, "").trim();
/** 통지서를 보낸 관서(제목 아래 관서명) — 관할 판단에 주소보다 확실하다 */
function issuer(t: string): string {
  const n = t.replace(/출입국\s*[-·ㆍ.]\s*외국인/g, "출입국·외국인").replace(/\s+/g, "");
  // 출장소 이름이 들어 있으면 출장소를 먼저
  const hit = [...OFFICES].sort((a, b) => b.name.length - a.name.length).find((o) => n.includes(o.name.replace(/\s+/g, "")));
  return hit?.id || "";
}
const firstLine = (t: string) => t.split("\n").map((l) => l.trim()).find((l) => /[가-힣]{2,}/.test(l)) || "";

/** 외국인등록증 뒷면 — 체류지 변경 기재란에서 가장 최근(마지막) 주소. 번지 이하는 버리고 시·도~구까지만 돌려준다. */
export function parseArcBack(raw: string): { latest: string; rows: number } {
  const t = normalizeText(raw);
  const rows: { at: string; addr: string; i: number }[] = [];
  const lines = t.split("\n");
  lines.forEach((l, i) => {
    const m = new RegExp(DT).exec(l);
    const addrM = /((?:서울|부산|대구|인천|광주|대전|울산|세종|경기|강원|충청|충북|충남|전라|전북|전남|경상|경북|경남|제주)[가-힣]*\s+[가-힣]{1,6}[시군구](?:\s+[가-힣]{1,4}구)?)/.exec(l)
      || /(?:^|\s)([가-힣]{1,6}[시군]\s+[가-힣]{1,4}구|[가-힣]{2,6}[시군구])(?=\s+[가-힣0-9])/.exec(l);
    if (addrM) rows.push({ at: m ? fmt(m[1], m[2], m[3]) : "", addr: addrM[1].trim(), i });
  });
  if (!rows.length) return { latest: "", rows: 0 };
  // 날짜가 있으면 가장 늦은 날짜, 같으면 아래 줄. 날짜가 없으면 마지막 줄.
  const best = rows.slice().sort((a, b) => (a.at === b.at ? a.i - b.i : a.at < b.at ? -1 : 1)).pop()!;
  return { latest: best.addr, rows: rows.length };
}

export function stageFromOrder(order: string): string {
  const o = order.replace(/\s+/g, "");
  if (/선고를유예/.test(o)) return "sentence_suspended";
  if (/(징역|금고).*집행을유예/.test(o)) return "probation";
  if (/징역|금고/.test(o)) return "prison";
  if (/벌금/.test(o)) return "fine";
  return "";
}

/** 종류별로 질문 답 후보(key = 질문 id, 또는 _ 로 시작하는 특수 칸) */
export function kindCands(kind: DocKind, raw: string): KCand[] {
  const t = normalizeText(raw);
  const out: KCand[] = [];
  const add = (key: string, label: string, value: string, note?: string, long?: boolean) => { if (value) out.push({ key, label, value, note, long }); };
  const oneLine = (s: string) => s.replace(/\s+/g, " ").trim();
  switch (kind) {
    case "pros_result": {
      const sus = has(t, "기소유예");
      const nc = has(t, "혐의없음") ? "no_suspicion" : has(t, "죄가안됨") ? "no_crime" : has(t, "공소권없음") ? "no_right" : "";
      add("stage", "형사절차 결과", sus ? "suspended_prosecution" : nc ? "no_charge" : "", "처분결과 서류에 적힌 처분");
      if (nc && !sus) add("no_charge_kind", "불기소 이유", nc);
      if (sus) add("pros_edu_cond", "교육이수조건부 여부", has(t, "교육이수조건부", "조건부 기소유예", "교육 이수 조건") ? "yes" : "", "조건 문구가 있을 때만");
      add("outcome_date", "처분일", dateAfter(t, "처분일", "처분일자", "결정일", "처분 일자"));
      break;
    }
    case "nonreferral":
      add("stage", "형사절차 결과", "police_closed", "불송치 결정 통지");
      add("police_end", "경찰 단계 종결 방식", "non_referral");
      add("outcome_date", "결정일", dateAfter(t, "결정일", "결정 일자", "통지일"));
      break;
    case "summary_trial":
      add("stage", "형사절차 결과", "police_closed", "즉결심판");
      add("police_end", "경찰 단계 종결 방식", "summary_trial");
      add("outcome_date", "선고일", dateAfter(t, "선고일", "심판일"));
      break;
    case "summary_order":
      add("stage", "형사절차 결과", "fine", "약식명령");
      add("fine_route", "벌금이 정해진 방식", "summary_order");
      add("outcome_date", "약식명령일(확정일을 알면 고침)", dateAfter(t, "확정", "발령일", "명령일"));
      break;
    case "immig_summons": {
      add("_situation", "지금 상황", "summons", "출석요구서");
      add("notice_title", "통지서 제목", oneLine(firstLine(t)).slice(0, 40));
      add("notice_attend", "출석하라고 적힌 날", dateAfter(t, "출석일시", "출석 일시", "출석일", "일시"));
      add("notice_received", "통지서 날짜(받은 날과 다르면 고침)", dateAfter(t, "발송일", "작성일", "통지일") || lastDate(t));
      add("_office", "통지서를 보낸 관서(제출처 후보)", issuer(t));
      break;
    }
    case "immig_supplement":
      add("_situation", "지금 상황", "supplement", "보완 요청서");
      add("notice_title", "통지서 제목", oneLine(firstLine(t)).slice(0, 40));
      add("_office", "통지서를 보낸 관서(제출처 후보)", issuer(t));
      add("notice_supplement_due", "서류 보완 기한", dateAfter(t, "제출기한", "제출 기한", "보완기한", "보완 기한", "기한"));
      break;
    case "immig_disposition": {
      add("_situation", "지금 상황", "disposition", "처분서");
      const dn = has(t, "강제퇴거") ? "deportation" : has(t, "출국명령") ? "departure_order" : has(t, "출국권고") ? "recommendation" : has(t, "연장") && has(t, "불허") ? "ext_denied" : has(t, "허가") && has(t, "취소") ? "permit_cancel" : has(t, "통고처분", "범칙금") ? "notice_fine" : "";
      add("disp_name", "처분 이름", dn);
      add("_office", "처분서를 보낸 관서(제출처 후보)", issuer(t));
      add("disp_deadline", "처분서에 적힌 기한", dateAfter(t, "출국기한", "출국 기한", "납부기한", "납부 기한", "기한"));
      add("notice_title", "처분서 제목", oneLine(firstLine(t)).slice(0, 40));
      break;
    }
    case "edu_cert":
      add("_edu", "교육 이행 상태", "done_cert", "이수증·확인서 — '이수함 · 확인서 있음'");
      add("_edu_name", "과정명", trimP(oneLine((/(?:과정명|교육명|교육과정|과\s*정)\s*:?\s*([^\n]{2,40})/.exec(t) || [])[1] || "")));
      add("_edu_date", "이수일", dateAfter(t, "이수일", "수료일", "교육기간", "교육일"));
      break;
    case "edu_reservation":
      add("_edu", "교육 이행 상태", "reserved", "예약·신청 확인 — 이수한 것이 아님");
      add("_edu_name", "과정명", trimP(oneLine((/(?:과정명|교육명|교육과정)\s*:?\s*([^\n]{2,40})/.exec(t) || [])[1] || "")));
      add("_edu_date", "예약일", dateAfter(t, "교육일", "예약일", "교육일시", "일시"));
      break;
    case "employment": add("_need", "체류 사정", "job", "재직증명서"); break;
    case "business": add("_need", "체류 사정", "business", "사업자등록증명"); break;
    case "study": add("_need", "체류 사정", "study", "재학증명서(본인)"); break;
    case "child_school": add("_need", "체류 사정", "child", "자녀 재학(원)증명서"); break;
    case "family_rel": add("_need", "체류 사정", "spouse", "가족관계증명서 — 배우자가 아니면 버림"); break;
    case "car_contract":
      add("veh_sale", "본인 차 처리 상태", "contract", "매매계약서만으로는 이전 완료가 아닙니다");
      add("veh_transfer_date", "인도·이전등록 예정일", dateAfter(t, "인도일", "잔금일", "이전등록"));
      break;
    case "car_register": {
      const v = has(t, "말소") ? "scrapped" : has(t, "소유권이전", "이전등록") ? "transferred" : "";
      add("veh_sale", "본인 차 처리 상태", v, v ? "등록원부에 적힌 기록 그대로" : "");
      break;
    }
    case "insurance":
      add("insurance_filed", "보험 접수", "yes");
      add("insurance_paid", "보험금 지급", has(t, "지급완료", "지급 완료", "지급일", "지급하였") ? "full" : "", "지급 완료 문구가 있을 때만");
      break;
    case "settlement": add("settlement", "피해자와 합의", "done", "합의서 작성 — 합의금 이행은 따로 확인"); break;
    case "volunteer":
      add("volunteer", "자원봉사 경력", "yes");
      add("volunteer_org", "봉사 기관", oneLine((/(?:기관명|봉사처|수요처|활동기관)\s*:?\s*([^\n]{2,30})/.exec(t) || [])[1] || ""));
      break;
    case "donation":
      add("donation", "기부 기록", "yes");
      add("donation_org", "기부처", oneLine((/(?:기부처|단체명|기부금\s*단체|법인명)\s*:?\s*([^\n]{2,30})/.exec(t) || [])[1] || ""));
      break;
    case "fine_receipt": case "other": default: break;
  }
  // 이름·번호·주소 같은 남의 정보가 값에 섞이지 않게 한 번 더 가린다(제목·과정명·기관명 칸)
  return out.map((c) => (/^(notice_title|_edu_name|volunteer_org|donation_org)$/.test(c.key) ? { ...c, value: maskSensitive(c.value).text } : c));
}

/** 질문 값 → 화면 라벨(확인표용) */
export const VALUE_LABEL: Record<string, Record<string, string>> = {
  stage: { no_charge: "무혐의·불기소", suspended_prosecution: "기소유예", fine: "벌금(약식명령 포함)", sentence_suspended: "선고유예", probation: "집행유예", prison: "실형", police_closed: "경찰 단계에서 끝남" },
  no_charge_kind: { no_suspicion: "혐의없음", no_crime: "죄가안됨", no_right: "공소권없음" },
  pros_edu_cond: { yes: "교육이수조건부 기소유예" },
  police_end: { non_referral: "불송치 결정", summary_trial: "즉결심판" },
  fine_route: { summary_order: "약식명령", court: "정식재판 판결" },
  _situation: { summons: "출석 요구(출석 통지)를 받음", supplement: "추가 서류 제출 요청을 받음", disposition: "처분서(결정서)를 받음" },
  disp_name: { departure_order: "출국명령", deportation: "강제퇴거명령", recommendation: "출국권고", ext_denied: "체류기간 연장 불허가", permit_cancel: "체류허가 취소", notice_fine: "통고처분(범칙금)" },
  _edu: { done_cert: "이수함 · 이수증·확인서 있음", reserved: "예약·신청만 함(아직 안 받음)" },
  _need: { job: "직장", business: "사업", study: "학업", child: "자녀 양육", spouse: "배우자" },
  veh_sale: { contract: "매매계약만 함(이전·인도 전)", transferred: "이전등록·인도까지 끝남", scrapped: "폐차하고 말소등록함" },
  insurance_filed: { yes: "접수함" }, insurance_paid: { full: "지급 끝남" },
  settlement: { done: "합의서를 작성함" }, volunteer: { yes: "있음" }, donation: { yes: "있음" },
};
export const showValue = (key: string, v: string) => VALUE_LABEL[key]?.[v] || v;
