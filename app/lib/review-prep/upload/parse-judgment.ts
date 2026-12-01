// LAW-UPLOAD-1201 — 판결문·약식명령·결정서·처분서 글자에서 규칙으로 '후보'만 뽑는다(브라우저 안).
//  확정하지 않는다: 화면의 '불러온 내용 확인' 표에서 사용자가 항목마다 맞음/고침/버림을 골라야 입력에 들어간다.
//  범죄사실은 '판결에서 인정된 사실'로 따로 두고, 가림 처리(maskSensitive)한 글자만 쓴다.
import { maskSensitive, type MaskStats } from "./mask";
import { N_ } from "../i18n";

export type JField = "docType" | "caseNo" | "court" | "date" | "charge" | "order" | "final" | "facts";
export type JCandidate = { key: JField; label: string; value: string; note?: string };
export type JResult = { fields: JCandidate[]; masked: string; stats: MaskStats };

export const J_LABEL: Record<JField, string> = {
  docType: N_("문서 종류"),
  caseNo: N_("사건번호"),
  court: N_("법원·기관"),
  date: N_("선고(결정·처분)일"),
  charge: N_("죄명(공소사실 요지)"),
  order: N_("주문(형량·처분)"),
  final: N_("확정 여부 표시"),
  facts: N_("판결에서 인정된 사실"),
};

const sp = (w: string) => w.split("").map((c) => c.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")).join("\\s*");
const L = (...ws: string[]) => `(?:${ws.map(sp).join("|")})`;

export function normalizeText(raw: string): string {
  return raw
    .replace(/\r\n?/g, "\n")
    .replace(/[　 \t]/g, " ")
    .replace(/[ㆍ・•]/g, "·")
    .replace(/[：]/g, ":")
    .replace(/ {2,}/g, " ")
    .split("\n").map((l) => l.trim()).join("\n")
    .replace(/\n{3,}/g, "\n\n")
    .trim();
}

const DATE = "(\\d{4,5})\\s*[.\\-년/]\\s*(\\d{1,2})\\s*[.\\-월/]\\s*(\\d{1,2})\\s*[.일]?";
/** OCR 이 연도 숫자를 하나 더 읽은 경우(20226) — 한 글자를 빼서 그럴듯한 연도가 되면 그 값(확인 경고 붙임) */
function fixYear(y: string): string {
  if (y.length === 4) return y;
  for (let i = 0; i < y.length; i++) { const c = y.slice(0, i) + y.slice(i + 1); if (+c >= 1980 && +c <= new Date().getFullYear() + 1) return c; }
  return y;
}
const fmtDate = (y: string, m: string, d: string) => `${+fixYear(y)}년 ${+m}월 ${+d}일`;
/** OCR 오인식이 흔한 날짜·연도 — 불가능한 값이면 확인표에 경고 */
const NOW_Y = new Date().getFullYear();
function badDate(y: string, m: string, d: string) { if (y.length !== 4) return true; return +y < 1980 || +y > NOW_Y + 1 || +m < 1 || +m > 12 || +d < 1 || +d > 31; }
const WARN = N_("글자 인식이 숫자를 잘못 읽었을 수 있습니다(연도 자릿수·월·일 범위) — 원본과 대조해 ‘고침’으로 바로잡아 주세요");
const squash = (s: string) => s.replace(/\s+/g, "");

/** 두 표지 사이 덩어리 */
function block(t: string, start: string, ends: string[]): string {
  const s = new RegExp(`(?:^|\\n)\\s*(?:\\d+\\s*\\.\\s*)?${start}\\s*:?\\s*(?:\\n|$)`).exec(t)
    || new RegExp(`(?:^|\\n)\\s*(?:\\d+\\s*\\.\\s*)?${start}\\s*:?\\s*`).exec(t);
  if (!s) return "";
  const rest = t.slice(s.index + s[0].length);
  const e = new RegExp(`(?:^|\\n)\\s*(?:\\d+\\s*\\.\\s*)?(?:${ends.join("|")})\\s*:?`).exec(rest);
  return (e ? rest.slice(0, e.index) : rest.slice(0, 3000)).trim();
}
// 줄 끝이 문장 끝이 아니면 이어 붙인다(PDF·OCR 줄바꿈 정리)
function reflow(s: string): string {
  return s.split(/\n/).reduce((acc, line) => {
    const l = line.trim();
    if (!l) return acc + "\n";
    if (!acc || acc.endsWith("\n")) return acc + l;
    return /[.다]$|[.)]$/.test(acc.trimEnd()) || /^(?:\d+\s*[.)]|[가-하]\s*\.|[-·○□])/.test(l) ? acc + "\n" + l : acc + " " + l;
  }, "").replace(/\n{2,}/g, "\n").trim();
}

export function parseJudgment(raw: string, o: { selfName?: string } = {}): JResult {
  const t = normalizeText(raw);
  const { text: m, stats } = maskSensitive(t, o);
  const head = m.slice(0, 1800);
  const fields: JCandidate[] = [];
  const add = (key: JField, value: string, note?: string) => fields.push({ key, label: J_LABEL[key], value: value.trim(), note });

  // 문서 종류
  const kinds: [RegExp, string][] = [
    [new RegExp(L("약식명령")), "약식명령"],
    [new RegExp(L("사건처분결과증명", "사건결정결과증명")), "사건처분결과증명서(공소청, 옛 검찰청)"],
    [new RegExp(L("불기소결정서", "불기소이유통지", "처분결과통지")), "공소청(옛 검찰청) 처분 통지서"],
    [new RegExp(L("불송치")), "불송치 결정 통지서"],
    [new RegExp(L("판결확정증명", "형사재판확정증명")), "판결 확정 증명"],
    [new RegExp(L("출국명령서", "강제퇴거명령서", "보호명령서", "처분통지서", "통고처분서")), "출입국 처분서"],
    [new RegExp(`(?:^|\\n)\\s*${L("결정")}\\s*(?:\\n|$)`), "결정서"],
    [new RegExp(`(?:^|\\n)\\s*${L("판결")}\\s*(?:\\n|$)`), "판결문"],
  ];
  const kind = kinds.find(([re]) => re.test(head))?.[1] || (/판\s*결\s*선\s*고/.test(head) ? "판결문" : "");
  add("docType", kind, kind ? undefined : N_("찾지 못함"));

  // 사건번호 + 같은 줄의 죄명
  const caseRe = /((?:19|20)\d{2})\s*([가-힣]{1,4})\s*(\d{1,7})/;
  const caseLine = new RegExp(`${L("사건번호", "사건")}\\s*:?\\s*((?:19|20)\\d{2}\\s*[가-힣]{1,4}\\s*\\d{1,7})(?:\\s*[,，]\\s*(?:19|20)\\d{2}\\s*[가-힣]{1,4}\\s*\\d{1,7})*\\s*(?:\\([^)]{0,20}\\))?\\s*([^\\n]*)`).exec(head);
  const cm = caseLine ? caseRe.exec(caseLine[1]) : caseRe.exec(head);
  add("caseNo", cm ? `${cm[1]}${cm[2]}${cm[3]}` : "", !cm ? N_("찾지 못함") : +cm[1] > NOW_Y + 1 || +cm[1] < 1980 ? N_("사건 연도가 맞지 않습니다 — 원본과 대조해 고쳐 주세요") : undefined);

  // 죄명: '죄명' 표지 > 사건번호 줄 나머지
  const chargeLab = new RegExp(`${L("죄명")}\\s*:?\\s*([^\\n]{2,120})`).exec(head);
  let charge = (chargeLab?.[1] || caseLine?.[2] || "").replace(/^[\s·,]+|[\s·,]+$/g, "");
  if (/^(?:피\s*고\s*인|피\s*의\s*자)/.test(charge)) charge = "";
  add("charge", charge, charge ? undefined : N_("찾지 못함"));

  // 법원·기관
  const court =
    /((?:[가-힣]\s*){2,14}(?:지\s*방\s*법\s*원|고\s*등\s*법\s*원|가\s*정\s*법\s*원|행\s*정\s*법\s*원|대\s*법\s*원)(?:\s*(?:[가-힣]\s*){1,6}지\s*원)?)/.exec(head) ||
    /((?:[가-힣]\s*){2,12}(?:지\s*방\s*검\s*찰\s*청|검\s*찰\s*청)(?:\s*(?:[가-힣]\s*){1,6}지\s*청)?)/.exec(head) ||
    /((?:[가-힣]\s*){2,10}출\s*입\s*국\s*[·.]?\s*외\s*국\s*인\s*(?:청|사\s*무\s*소|지\s*청|출\s*장\s*소)(?:\s*(?:[가-힣]\s*){1,8}출\s*장\s*소)?)/.exec(head) ||
    /((?:[가-힣]\s*){2,10}경\s*찰\s*서)/.exec(head);
  let courtV = court ? squash(court[1]) : "";
  courtV = courtV.replace(/^(?:판결|결정|약식명령|사건)/, "");
  add("court", courtV, courtV ? undefined : N_("찾지 못함"));

  // 선고·결정·발령·처분일
  const dLab = new RegExp(`${L("판결선고", "선고일", "선고", "결정일", "발령일", "고지일", "처분일자", "처분일")}\\s*:?\\s*${DATE}`).exec(m);
  add("date", dLab ? fmtDate(dLab[1], dLab[2], dLab[3]) : "", !dLab ? N_("찾지 못함") : badDate(dLab[1], dLab[2], dLab[3]) ? WARN : undefined);

  // 주문 / 주형과 부수처분 / 처분 결과
  const ENDS = [L("이유"), L("범죄사실"), L("공소사실"), L("피의사실"), L("범죄사실의요지"), L("이 유"), L("판사"), L("재판장")];
  let order = block(m, L("주문", "주형과부수처분"), ENDS);
  if (!order) {
    const pr = new RegExp(`${L("처분결과", "처분내용", "처분의내용")}\\s*:?\\s*([^\\n]{2,200})`).exec(m);
    order = pr?.[1] || "";
  }
  if (!order) { const pm = /(피고인을[^\n]{2,120}처한다\.?)/.exec(m); order = pm?.[1] || ""; }
  order = reflow(order).slice(0, 600);
  add("order", order, order ? undefined : N_("찾지 못함"));

  // 확정 표시 — '이 판결 확정일로부터'(집행유예 기간 문구)는 확정 표시가 아니다
  const finals: string[] = [];
  const fRe = new RegExp(`(?:${L("확정일자", "확정일")}\\s*:?\\s*${DATE})|(?:${DATE}\\s*${L("확정")})|(?:${L("확정")}\\s*(?:되었|됨|하였))`, "g");
  let fm: RegExpExecArray | null;
  while ((fm = fRe.exec(m))) {
    const ctx = m.slice(Math.max(0, fm.index - 12), fm.index + fm[0].length + 6);
    if (/확\s*정\s*일\s*(?:로|부)\s*터/.test(ctx) || /확정\s*판결|확정된\s*(?:형|판결)/.test(ctx)) continue;
    const y = fm[1] || fm[4];
    const mo = fm[2] || fm[5], dd = fm[3] || fm[6];
    finals.push(y ? `확정 표시 있음(${fmtDate(y, mo, dd)})` + (badDate(y, mo, dd) ? "\u0000" : "") : "확정 표시 있음(날짜 없음)");
  }
  const fBad = !!finals[0]?.endsWith("\u0000");
  add("final", (finals[0] || "").replace("\u0000", ""), !finals.length ? N_("확정 표시를 찾지 못함 — 확정증명원으로 확인하세요") : fBad ? WARN : undefined);

  // 범죄사실(판결에서 인정된 사실) — 가림 처리된 글자
  const facts = reflow(block(m, L("범죄사실", "공소사실", "피의사실", "범죄사실의요지"), [L("증거의요지", "중거의요지", "증거의요시"), L("법령의적용", "법령의직용"), L("양형의이유"), L("유죄의이유"), L("무죄부분"), L("배상명령"), L("증거", "중거"), L("판사"), L("재판장")])).slice(0, 2000);
  add("facts", facts, facts ? undefined : N_("찾지 못함"));

  return { fields, masked: m, stats };
}
