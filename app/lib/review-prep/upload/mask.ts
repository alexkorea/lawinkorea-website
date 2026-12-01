// LAW-UPLOAD-1201 — 불러온 판결문·결정서 글자에서 남의 개인정보를 가린다(브라우저 안에서만 실행).
//  · 주민·외국인등록번호, 여권번호, 전화, 메일, 주소(주거·등록기준지 줄 + 문장 속 도로명·지번)
//  · 피해자·증인·고소인·참고인·목격자·공범·다른 피고인 이름 → ○○○ (한 번 찾은 이름은 글 전체에서 가림)
//  · 이미 가명(A·B·갑·을·김○○·홍**)인 것은 그대로 둔다.
export const MASK = "○○○";

const ROLE = "(?:피\\s*해\\s*자|증\\s*인|고\\s*소\\s*인|참\\s*고\\s*인|목\\s*격\\s*자|신\\s*고\\s*자|공\\s*범|공\\s*동\\s*피\\s*고\\s*인|상\\s*피\\s*고\\s*인|피\\s*해\\s*아\\s*동)";
// 역할어 뒤에 와도 이름이 아닌 말
const NOT_NAME = new Set(["본인", "측", "가족", "회사", "주식회사", "법인", "소유", "명의", "운영", "차량", "일행", "들", "등", "및", "에게", "으로", "으로부터", "에게서", "과", "와", "의", "은", "는", "이", "가", "을", "를", "로", "모두", "전원", "각각", "들과", "들이", "들은", "들의", "들에게", "신문", "진술", "작성", "명의의", "소유의", "운영의", "증언", "중", "외", "등이", "등은", "등의", "들을", "에", "에서", "한", "인", "겸", "측의", "측과", "측이"]);
const PARTICLE = /^(?:에게서|으로부터|에게|에서|으로|이고|이며|이다|와의|과의|님|씨|은|는|이|가|을|를|의|과|와|도|만|로|에|\s|[()（）,.，、·:;'"「」]|$)/;
const ANON = /^(?:[A-ZＡ-Ｚ]{1,2}|[갑을병정무]|[가-힣][○○*＊xX]{1,3}|[○○*＊]+)$/;

export type MaskStats = { ids: number; phones: number; mails: number; addrs: number; names: string[] };

function pickName(after: string): string | null {
  // 3글자 → 2글자 → 4글자 순으로, 뒤가 조사·문장부호·공백이면 이름으로 본다
  for (const n of [3, 2, 4]) {
    const c = after.slice(0, n);
    if (c.length < n || !/^[가-힣]+$/.test(c)) continue;
    if (NOT_NAME.has(c) || ANON.test(c)) return null;
    if (PARTICLE.test(after.slice(n))) return c;
  }
  return null;
}

/** 이름 후보 모으기(역할어 + 공백 + 이름). 영문 대문자 이름(외국인 피해자·증인)도 */
export function findOtherNames(text: string): string[] {
  const out = new Set<string>();
  const re = new RegExp(ROLE + "(?:\\s*\\d+\\.)?\\s+", "g");
  let m: RegExpExecArray | null;
  while ((m = re.exec(text))) {
    const rest = text.slice(m.index + m[0].length, m.index + m[0].length + 60);
    const en = /^([A-Z][A-Z'-]+(?:\s[A-Z][A-Z'-]+){1,3})(?=[\s(,.]|$)/.exec(rest);
    if (en && !ANON.test(en[1])) { out.add(en[1]); continue; }
    const n = pickName(rest);
    if (n) out.add(n);
  }
  return [...out];
}

/** 머리말의 피고인 이름들(여럿이면 공동 피고인) */
export function findDefendants(text: string): string[] {
  const head = text.slice(0, 1500);
  const out: string[] = [];
  const re = /피\s*고\s*인\s*(?:\d\s*\.\s*)?(?:[:：]\s*)?([가-힣]{2,4}|[A-Z][A-Z'-]+(?:\s[A-Z][A-Z'-]+){1,3})(?=[\s(,]|$)/g;
  let m: RegExpExecArray | null;
  while ((m = re.exec(head))) {
    const n = m[1];
    if (["을", "은", "는", "이", "에게", "에", "의"].some((p) => n === p) || NOT_NAME.has(n) || /^(?:을|은|는|이|의|에)/.test(n)) continue;
    if (!out.includes(n)) out.push(n);
  }
  // 줄 머리 번호 매김(2. 김철수 …)도 피고인 칸 안이면 잡는다
  const blk = /피\s*고\s*인\s*([\s\S]{0,400}?)(?:\n\s*(?:검\s*사|변\s*호\s*인|판\s*결\s*선\s*고|주\s*문)\b)/.exec(head);
  if (blk) for (const mm of blk[1].matchAll(/(?:^|\n)\s*\d\s*\.\s*([가-힣]{2,4})(?=[\s(,]|$)/g)) if (!out.includes(mm[1])) out.push(mm[1]);
  return out;
}

const RE_ID = /\d{6}\s*[-–—]\s*[1-8](?:\s*[\d*＊xX○]){6}/g;
const RE_ID_NOHYPHEN = /(?<!\d)\d{6}[1-8]\d{6}(?!\d)/g;
const RE_PASSPORT = /\b[A-Z]{1,2}\d{7,8}\b/g;
const RE_PHONE = /(?:\+?82[-\s]?)?0?1[016789][-\s.)]?\d{3,4}[-\s.]?\d{4}|0\d{1,2}[-\s.)]\d{3,4}[-\s.]\d{4}/g;
const RE_MAIL = /[\w.+-]+@[\w-]+\.[\w.-]+/g;
const RE_ADDR_LINE = /^(\s*(?:주\s*거|주\s*소|거\s*소|등\s*록\s*기\s*준\s*지|본\s*적|송\s*달\s*장\s*소|실\s*거\s*주\s*지|직\s*업\s*및\s*주\s*거)\s*[:：]?\s*)(.+)$/gm;
const SIDO = "(?:서울|부산|대구|인천|광주|대전|울산|세종|경기|강원|충청남도|충청북도|충남|충북|전라남도|전라북도|전북|전남|경상남도|경상북도|경남|경북|제주)";
const RE_ADDR_INLINE = new RegExp(SIDO + "[가-힣]*\\s+[가-힣0-9\\s\\-]{1,40}?(?:로|길|동|읍|면|리|가)\\s*\\d+(?:[-\\s]?\\d+)?(?:\\s*,?\\s*[가-힣A-Za-z0-9]*\\s*\\d+\\s*동)?(?:\\s*\\d+\\s*호)?", "g");

export function maskSensitive(text: string, o: { selfName?: string } = {}): { text: string; stats: MaskStats } {
  const st: MaskStats = { ids: 0, phones: 0, mails: 0, addrs: 0, names: [] };
  let t = text
    .replace(RE_ID, () => { st.ids++; return "○○○○○○-○○○○○○○"; })
    .replace(RE_ID_NOHYPHEN, () => { st.ids++; return "○○○○○○○○○○○○○"; })
    .replace(RE_PASSPORT, () => { st.ids++; return "(여권번호 가림)"; })
    .replace(RE_MAIL, () => { st.mails++; return "(메일 가림)"; })
    .replace(RE_PHONE, () => { st.phones++; return "(연락처 가림)"; })
    .replace(RE_ADDR_LINE, (_m, lab: string) => { st.addrs++; return `${lab}(주소 가림)`; })
    .replace(RE_ADDR_INLINE, () => { st.addrs++; return "(주소 가림)"; });
  const self = (o.selfName || "").trim();
  const defs = findDefendants(t);
  // 공동 피고인: 본인 이름과 다른 피고인. 본인 이름을 모르면 첫 번째를 본인으로 보고 나머지를 가린다
  const selfDef = defs.find((d) => self && (d === self || self.includes(d) || d.includes(self))) || (self ? "" : defs[0] || "");
  const others = [...findOtherNames(t), ...defs.filter((d) => d !== selfDef)].filter((n) => n && n !== self && n !== selfDef);
  for (const n of [...new Set(others)].sort((a, b) => b.length - a.length)) {
    if (!t.includes(n)) continue;
    t = t.split(n).join(MASK);
    st.names.push(n);
  }
  return { text: t, stats: st };
}

/** 화면 미리보기용 뒷자리 가림 */
export function maskTail(v: string, kind: "arc" | "passport"): string {
  const s = (v || "").trim();
  if (!s) return s;
  if (kind === "arc") {
    const m = /^(\d{6})\s*-?\s*(\d)(\d{6})$/.exec(s);
    return m ? `${m[1]}-${m[2]}******` : s.slice(0, Math.min(6, s.length - 1)) + "*".repeat(Math.max(1, s.length - 6));
  }
  return s.length <= 3 ? "*".repeat(s.length) : s.slice(0, 3) + "*".repeat(s.length - 3);
}
