import { N_ } from "../i18n";
// LAW-UPLOAD-1201 — 여권(MRZ)·외국인등록증 앞면 글자에서 본인 정보 후보를 뽑는다(브라우저 안).
//  여권은 MRZ 두 줄(TD3, 44자)을 먼저 읽고 검사 숫자로 확인한다. 등록증은 앞면 글자 표지로 찾는다.
//  결과는 후보일 뿐 — 확인표에서 사용자가 맞음/고침을 고른 값만 문서에 들어간다. 서버로 보내지 않는다.

export type IdKey = "nameEn" | "nameKo" | "nationality" | "birth" | "sex" | "arcNo" | "passportNo" | "stayStatus" | "stayPeriod";
export type IdCandidate = { key: IdKey; label: string; value: string; note?: string };
export const ID_LABEL: Record<IdKey, string> = {
  nameEn: N_("성명(영문)"), nameKo: N_("성명(한글)"), nationality: N_("국적"), birth: N_("생년월일"), sex: N_("성별"),
  arcNo: N_("외국인등록번호"), passportNo: N_("여권번호"), stayStatus: N_("체류자격"), stayPeriod: N_("체류기간"),
};

// ICAO 3자리 → 한국어 국명 / 영문 국명(등록증 표기)
//  LAW-TR-1202: 값은 한국어 국명 그대로 저장·제출(외국어 화면은 표시할 때만 t() — N_ 는 번역 목록 추출용)
const NAT: [string, string, string][] = [
  ["VNM", N_("베트남"), "VIETNAM|VIET NAM"], ["CHN", N_("중국"), "CHINA"], ["PHL", N_("필리핀"), "PHILIPPINES"], ["THA", N_("태국"), "THAILAND"],
  ["IDN", N_("인도네시아"), "INDONESIA"], ["UZB", N_("우즈베키스탄"), "UZBEKISTAN"], ["KHM", N_("캄보디아"), "CAMBODIA"], ["NPL", N_("네팔"), "NEPAL"],
  ["MMR", N_("미얀마"), "MYANMAR"], ["MNG", N_("몽골"), "MONGOLIA"], ["LKA", N_("스리랑카"), "SRI LANKA"], ["BGD", N_("방글라데시"), "BANGLADESH"],
  ["PAK", N_("파키스탄"), "PAKISTAN"], ["IND", N_("인도"), "INDIA"], ["KAZ", N_("카자흐스탄"), "KAZAKHSTAN"], ["KGZ", N_("키르기스스탄"), "KYRGYZSTAN|KYRGYZ"],
  ["RUS", N_("러시아"), "RUSSIA|RUSSIAN FEDERATION"], ["UKR", N_("우크라이나"), "UKRAINE"], ["USA", N_("미국"), "UNITED STATES|USA"], ["CAN", N_("캐나다"), "CANADA"],
  ["JPN", N_("일본"), "JAPAN"], ["TWN", N_("대만"), "TAIWAN"], ["LAO", N_("라오스"), "LAOS|LAO"], ["TLS", N_("동티모르"), "TIMOR-LESTE|TIMOR LESTE"],
  ["AUS", N_("호주"), "AUSTRALIA"], ["GBR", N_("영국"), "UNITED KINGDOM"], ["FRA", N_("프랑스"), "FRANCE"], ["DEU", N_("독일"), "GERMANY"],
  ["NGA", N_("나이지리아"), "NIGERIA"], ["GHA", N_("가나"), "GHANA"], ["EGY", N_("이집트"), "EGYPT"], ["TUR", N_("튀르키예"), "TURKIYE|TURKEY"],
  ["BRA", N_("브라질"), "BRAZIL"], ["PER", N_("페루"), "PERU"], ["MYS", N_("말레이시아"), "MALAYSIA"], ["SGP", N_("싱가포르"), "SINGAPORE"],
  ["HKG", N_("홍콩"), "HONG KONG"], ["TJK", N_("타지키스탄"), "TAJIKISTAN"], ["TKM", N_("투르크메니스탄"), "TURKMENISTAN"], ["AZE", N_("아제르바이잔"), "AZERBAIJAN"],
];
export const natFromCode = (c: string) => NAT.find((n) => n[0] === c)?.[1] || "";
const natFromEn = (s: string) => NAT.find((n) => new RegExp(`^(?:${n[2]})$`).test(s.trim()))?.[1] || "";

// ── MRZ ─────────────────────────────────────────────────────────────────────
const val = (c: string) => (c === "<" ? 0 : /\d/.test(c) ? +c : c.charCodeAt(0) - 55);
export function checkDigit(s: string): number {
  const w = [7, 3, 1];
  let sum = 0;
  for (let i = 0; i < s.length; i++) sum += val(s[i]) * w[i % 3];
  return sum % 10;
}
const TO_NUM: Record<string, string> = { O: "0", D: "0", Q: "0", U: "0", I: "1", L: "1", T: "1", Z: "2", S: "5", B: "8", G: "6" };
const TO_ALPHA: Record<string, string> = { "0": "O", "1": "I", "2": "Z", "5": "S", "8": "B", "6": "G" };
const num = (s: string) => s.replace(/[A-Z]/g, (c) => TO_NUM[c] || c);
const alpha = (s: string) => s.replace(/\d/g, (c) => TO_ALPHA[c] || c);

/** 문서번호처럼 글자·숫자가 섞이는 칸: 헷갈리는 글자를 바꿔 가며 검사 숫자가 맞는 것을 찾는다 */
function fixAlnum(field: string, cd: string): { v: string; ok: boolean } {
  const want = +num(cd);
  if (checkDigit(field) === want) return { v: field, ok: true };
  const amb = [...field].map((c, i) => ((TO_NUM[c] || TO_ALPHA[c]) ? i : -1)).filter((i) => i >= 0).slice(0, 10);
  for (let mask = 1; mask < 1 << amb.length; mask++) {
    const a = [...field];
    amb.forEach((i, b) => { if (mask & (1 << b)) a[i] = TO_NUM[a[i]] || TO_ALPHA[a[i]] || a[i]; });
    const s = a.join("");
    if (checkDigit(s) === want) return { v: s, ok: true };
  }
  return { v: field, ok: false };
}

const cleanMrz = (l: string) => l.toUpperCase().replace(/[«‹(\[{]/g, "<").replace(/\s+/g, "").replace(/[^A-Z0-9<]/g, "");

export type MrzResult = { nameEn: string; surname: string; given: string; nationality: string; natCode: string; birth: string; sex: string; passportNo: string; expiry: string; checks: { doc: boolean; birth: boolean; expiry: boolean } };

export function parseMRZ(text: string): MrzResult | null {
  const lines = text.split(/\n/).map(cleanMrz).filter((l) => l.length >= 30 && (l.match(/</g) || []).length >= 2);
  for (let i = 0; i < lines.length; i++) {
    let l1 = lines[i];
    const l2raw = lines[i + 1];
    if (!l2raw || !/^P/.test(l1)) continue;
    l1 = (l1 + "<".repeat(44)).slice(0, 44);
    const l2 = (l2raw + "<".repeat(44)).slice(0, 44);
    const doc = fixAlnum(l2.slice(0, 9), l2[9]);
    const birthRaw = num(l2.slice(13, 19));
    const expRaw = num(l2.slice(21, 27));
    const natCode = alpha(l2.slice(10, 13)).replace(/</g, "");
    const sexC = l2[20] === "M" || l2[20] === "F" ? l2[20] : alpha(l2[20]) === "F" ? "F" : l2[20] === "N" ? "M" : "";
    const nm = l1.slice(5).replace(/[KC<]{4,}$/, "").replace(/<+$/, "");
    const [sur, giv = ""] = nm.split(/<<+/);
    const clean = (s: string) => alpha(s).replace(/</g, " ").replace(/\s+/g, " ").trim();
    const yy = +birthRaw.slice(0, 2);
    const nowYY = new Date().getFullYear() % 100;
    const birth = /^\d{6}$/.test(birthRaw) ? `${yy > nowYY ? 1900 + yy : 2000 + yy}년 ${+birthRaw.slice(2, 4)}월 ${+birthRaw.slice(4, 6)}일` : "";
    // MRZ 이름 칸에는 검사 숫자가 없다 — 사진면(VIZ)에 같은 길이·한 글자 차이 낱말이 있으면 그 글자를 쓴다
    const viz = new Set((text.toUpperCase().match(/[A-Z]{2,}/g) || []).filter((w) => !lines.some((l) => l.includes(w) && l.includes("<"))));
    const fixTok = (tok: string) => {
      if (viz.has(tok)) return tok;
      for (const w of viz) if (w.length === tok.length && [...w].filter((c, k) => c !== tok[k]).length === 1) return w;
      return tok;
    };
    const fixName = (s: string) => s.split(" ").map(fixTok).join(" ");
    return {
      nameEn: [fixName(clean(sur)), fixName(clean(giv))].filter(Boolean).join(" "), surname: fixName(clean(sur)), given: fixName(clean(giv)),
      natCode, nationality: natFromCode(natCode) || natCode, birth, sex: sexC === "M" ? "남" : sexC === "F" ? "여" : "",
      passportNo: doc.v.replace(/</g, ""), expiry: expRaw,
      checks: { doc: doc.ok, birth: checkDigit(birthRaw) === +num(l2[19]), expiry: checkDigit(expRaw) === +num(l2[27]) },
    };
  }
  return null;
}

// ── 외국인등록증 앞면 ────────────────────────────────────────────────────────
export type ArcResult = Partial<Record<IdKey, string>>;
// 외국인등록번호 끝자리 검증식은 2020-10 이후 발급분에 맞지 않아 쓰지 않는다(한 자리씩 대조 안내).
const DT = "(\\d{4})\\s*[.\\-/년]\\s*(\\d{1,2})\\s*[.\\-/월]\\s*(\\d{1,2})";
const fmt = (y: string, m: string, d: string) => `${+y}년 ${+m}월 ${+d}일`;

export function parseARC(text: string): ArcResult {
  const t = text.replace(/[：]/g, ":").replace(/[–—]/g, "-");
  const r: ArcResult = {};
  const no = /(\d{6})\s*-\s*([5-8]\d{6})/.exec(t) || /(?<!\d)(\d{6})\s?([5-8]\d{6})(?!\d)/.exec(t);
  if (no) {
    r.arcNo = `${no[1]}-${no[2]}`;
    const c = +no[2][0];
    const y = (c <= 6 ? 1900 : 2000) + +no[1].slice(0, 2);
    const mo = +no[1].slice(2, 4), d = +no[1].slice(4, 6);
    if (mo >= 1 && mo <= 12 && d >= 1 && d <= 31) r.birth = `${y}년 ${mo}월 ${d}일`;
    r.sex = c % 2 === 1 ? "남" : "여";
  }
  const name = /(?:성\s*명|Name)[^\nA-Z]{0,12}([A-Z][A-Z ,.'-]{2,50})/.exec(t);
  if (name) r.nameEn = name[1].replace(/[,.]+$/, "").replace(/\s+/g, " ").trim();
  const ko = /성\s*명\s*:?\s*([가-힣]{2,5})(?:\s|$)/.exec(t);
  if (ko && !["영문", "한글"].includes(ko[1])) r.nameKo = ko[1];
  // 국적: 표지가 있는 줄에서 아는 나라 이름(영문·한글)을 찾고, 없으면 그 줄 마지막 대문자 낱말
  const natLine = t.split("\n").find((l) => /국\s*가\s*\/?\s*지\s*역|국\s*적|Country|Nationality/i.test(l));
  if (natLine) {
    const known = NAT.find((n) => new RegExp(`\\b(?:${n[2]})\\b`).test(natLine.toUpperCase()) || natLine.includes(n[1]));
    if (known) r.nationality = known[1];
    else { const caps = natLine.match(/\b[A-Z]{3,}(?:\s[A-Z]{3,})?\b/g)?.filter((w) => !/^(?:COUNTRY|REGION|NATIONALITY)$/.test(w)); if (caps?.length) r.nationality = caps[caps.length - 1]; }
  }
  const status = /(?:체\s*류\s*자\s*격|Status)[^\n]{0,30}?([A-H])\s*-\s*(\d{1,2})(?:\s*-\s*(\d{1,2}))?/.exec(t) || /\b([A-H])\s*-\s*(\d{1,2})(?:\s*-\s*(\d{1,2}))?\b/.exec(t);
  if (status) r.stayStatus = `${status[1]}-${status[2]}${status[3] ? "-" + status[3] : ""}`;
  const per = new RegExp(`(?:체\\s*류\\s*기\\s*간|허\\s*가\\s*기\\s*간|Period\\s*of\\s*Sojourn|만\\s*료\\s*일|Expiry)[^\\n]{0,30}?${DT}(?:\\s*[~\\-]\\s*${DT})?`).exec(t);
  if (per) r.stayPeriod = per[4] ? `${fmt(per[1], per[2], per[3])} ~ ${fmt(per[4], per[5], per[6])}` : `${fmt(per[1], per[2], per[3])}까지`;
  const sx = /(?:성\s*별|Sex)\s*:?\s*(M|F|남|여)\b/.exec(t);
  if (sx) r.sex = sx[1] === "M" || sx[1] === "남" ? "남" : "여";
  return r;
}

/** 여권 MRZ + 등록증 글자를 합쳐 후보표를 만든다(MRZ 값이 우선, 검사 숫자 결과를 메모로) */
export function idCandidates(text: string): { list: IdCandidate[]; kind: "passport" | "arc" | "unknown" } {
  const mrz = parseMRZ(text);
  const arc = parseARC(text);
  const kind = mrz ? "passport" : arc.arcNo || /외\s*국\s*인\s*등\s*록\s*증|RESIDENCE\s*CARD/i.test(text) ? "arc" : "unknown";
  const out: IdCandidate[] = [];
  const add = (key: IdKey, value?: string, note?: string) => { if (value) out.push({ key, label: ID_LABEL[key], value, note }); };
  if (mrz) {
    add("nameEn", mrz.nameEn, N_("여권 MRZ"));
    add("nationality", mrz.nationality, `여권 MRZ(${mrz.natCode})`);
    add("birth", mrz.birth, mrz.checks.birth ? N_("MRZ 검사 숫자 맞음") : N_("MRZ 검사 숫자 안 맞음 — 꼭 확인"));
    add("sex", mrz.sex, N_("여권 MRZ"));
    add("passportNo", mrz.passportNo, mrz.checks.doc ? N_("MRZ 검사 숫자 맞음") : N_("MRZ 검사 숫자 안 맞음 — 꼭 확인"));
  }
  if (!mrz || arc.arcNo) {
    add("nameEn", mrz ? "" : arc.nameEn, N_("등록증 글자"));
    add("nameKo", arc.nameKo, N_("등록증 글자"));
    add("nationality", mrz ? "" : arc.nationality, N_("등록증 글자"));
    add("birth", mrz ? "" : arc.birth, N_("등록번호 앞 6자리에서 계산"));
    add("sex", mrz ? "" : arc.sex, N_("등록번호 7번째 자리에서 계산"));
    add("arcNo", arc.arcNo, N_("등록증 글자 — 카드와 한 자리씩 대조"));
  }
  add("stayStatus", arc.stayStatus, N_("등록증 글자"));
  add("stayPeriod", arc.stayPeriod, N_("등록증 글자"));
  return { list: out, kind };
}
