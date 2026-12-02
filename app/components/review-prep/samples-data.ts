// LAW-SAMPLE-1202(보스 msg 9100·9103) — 사범심사 도구 '완성 견본' 이미지 목록·문구(5개 언어).
//  · 이미지: public/review-prep/samples/<id>.<언어>.p<쪽>.webp(1000px) · <id>.<언어>.t.webp(썸네일 360px)
//  · 만든 방법: 도구의 실제 조립 코드(compose.ts)·번역본 조립(translate-doc.ts)·PDF(pdf.ts)로 가상의 일반 사례를 문서로 만든 뒤
//    pdf.js 로 쪽을 그려 webp 로 바꿨다(생성기 ~/work/law-sample-1202/gen, 입력 = content/review-prep/examples.yaml 예시).
//    가상의 사례 — 실명·실제 사건 없음, 이름은 ○○○, 모든 쪽에 '견본 · SAMPLE' 워터마크.
//  · 이 파일은 서버 렌더(/review-prep/samples)와 도구 화면이 함께 쓴다 — i18n.ts(사전 4개)를 import 하지 않는다(서버 번들 25MiB 한도).
export type SLang = "ko" | "en" | "zh" | "ja" | "vi";
export type SampleId = "statement-dui" | "statement-overstay" | "petition-coworker" | "petition-parent" | "checklist-dui";
type L5 = Record<SLang, string>;

/** 쪽 수(한국어 제출본·번역본). 필요서류 목록은 첫 쪽만 */
export const PAGES: Record<SampleId, number> = { "statement-dui": 2, "statement-overstay": 2, "petition-coworker": 2, "petition-parent": 2, "checklist-dui": 1 };
export const SAMPLE_IDS = Object.keys(PAGES) as SampleId[];
export const IMG_W = 1000, IMG_H = 1414, TH_W = 360, TH_H = 509;
export const DIR = "/review-prep/samples";

export const S_TITLE: Record<SampleId, L5> = {
  "statement-dui": { ko: "반성문 — 음주운전", en: "Statement — drunk driving", zh: "反省书 — 酒后驾驶", ja: "反省文 — 飲酒運転", vi: "Bản tường trình — lái xe khi say rượu" },
  "statement-overstay": { ko: "반성문 — 체류기간 초과·허가 없는 취업", en: "Statement — overstay and unauthorized work", zh: "反省书 — 超期滞留·未经许可就业", ja: "反省文 — 在留期間超過・無許可就労", vi: "Bản tường trình — quá hạn lưu trú, làm việc không phép" },
  "petition-coworker": { ko: "탄원서 — 직장동료", en: "Petition letter — co-worker", zh: "请愿书 — 同事", ja: "嘆願書 — 職場の同僚", vi: "Đơn thỉnh nguyện — đồng nghiệp" },
  "petition-parent": { ko: "탄원서 — 부모(어머니)", en: "Petition letter — parent (mother)", zh: "请愿书 — 父母（母亲）", ja: "嘆願書 — 親（母）", vi: "Đơn thỉnh nguyện — cha mẹ (mẹ)" },
  "checklist-dui": { ko: "필요서류 목록 — 음주운전(첫 쪽)", en: "Document checklist — drunk driving (page 1)", zh: "所需材料清单 — 酒后驾驶（第1页）", ja: "必要書類リスト — 飲酒運転（1ページ目）", vi: "Danh sách giấy tờ — lái xe khi say rượu (trang 1)" },
};
/** 그림 설명(alt) — 무엇이 적힌 문서인지 */
const S_ALT: Record<SampleId, L5> = {
  "statement-dui": {
    ko: "음주운전 사건 반성문 완성 견본: 본인 정보, 확인한 사건 경과, 피해·위험에 대한 인식, 차를 판 일, 통근버스 출퇴근, 교통안전교육 계획, 가족 돌봄을 적은 체류 유지 요청과 서명란",
    en: "Finished sample statement for a drunk-driving case: personal details, the facts, awareness of the danger, selling the car, commuting by company bus, a traffic-safety course plan, a request to stay based on family care, and the signature block",
    zh: "酒后驾驶案件反省书完成样本：本人信息、确认的事件经过、对危害的认识、卖掉汽车、乘班车通勤、交通安全教育计划、以照顾家庭为由的继续滞留请求和签名栏",
    ja: "飲酒運転事件の反省文の完成見本：本人情報、確認した事件の経過、危険への認識、車の売却、通勤バスでの通勤、交通安全教育の予定、家族の世話を理由とする在留継続のお願いと署名欄",
    vi: "Bản mẫu tường trình hoàn chỉnh cho vụ lái xe khi say rượu: thông tin cá nhân, diễn biến vụ việc, nhận thức về nguy hiểm, đã bán xe, đi làm bằng xe đưa đón, kế hoạch học an toàn giao thông, đề nghị được tiếp tục lưu trú vì chăm sóc gia đình và phần ký tên",
  },
  "statement-overstay": {
    ko: "체류기간 초과·허가 없는 취업 사건 반성문 완성 견본: 본인 정보, 사건 경과, 체류 질서에 대한 인식, 일을 그만두고 스스로 신고한 일, 만료일 알림 설정, 앞으로의 계획, 어머니 치료·부양을 적은 체류 유지 요청과 서명란",
    en: "Finished sample statement for an overstay and unauthorized-work case: personal details, the facts, awareness of the rules broken, quitting the job and reporting voluntarily, an expiry-date reminder, future plans, a request to stay based on the mother's treatment and support, and the signature block",
    zh: "超期滞留·未经许可就业案件反省书完成样本：本人信息、事件经过、对滞留秩序的认识、辞职并主动申报、设置到期提醒、今后计划、以母亲治疗和赡养为由的继续滞留请求和签名栏",
    ja: "在留期間超過・無許可就労事件の反省文の完成見本：本人情報、事件の経過、在留秩序への認識、仕事を辞めて自ら申告したこと、満了日の通知設定、今後の計画、母の治療・扶養を理由とする在留継続のお願いと署名欄",
    vi: "Bản mẫu tường trình hoàn chỉnh cho vụ quá hạn lưu trú và làm việc không phép: thông tin cá nhân, diễn biến, nhận thức về trật tự lưu trú, đã nghỉ việc và tự khai báo, cài nhắc ngày hết hạn, kế hoạch sắp tới, đề nghị được lưu trú vì chăm sóc mẹ và phần ký tên",
  },
  "petition-coworker": {
    ko: "직장동료가 쓴 탄원서 완성 견본: 탄원인 정보, 신청인과의 관계, 직접 보거나 기록으로 확인한 변화, 신청인이 출국하면 생기는 영향, 출입국에 드리는 부탁과 서명란",
    en: "Finished sample petition letter from a co-worker: writer details, relationship with the applicant, changes seen directly or confirmed by records, the impact if the applicant leaves Korea, the request, and the signature block",
    zh: "同事撰写的请愿书完成样本：请愿人信息、与申请人的关系、亲眼所见或通过记录确认的变化、申请人出境后的影响、对出入境机关的请求和签名栏",
    ja: "職場の同僚が書いた嘆願書の完成見本：嘆願人情報、申請人との関係、直接見たり記録で確認した変化、申請人が出国した場合の影響、出入国当局へのお願いと署名欄",
    vi: "Bản mẫu đơn thỉnh nguyện hoàn chỉnh do đồng nghiệp viết: thông tin người viết, quan hệ với người nộp đơn, những thay đổi tận mắt thấy hoặc xác nhận qua hồ sơ, ảnh hưởng nếu người nộp đơn xuất cảnh, lời đề nghị và phần ký tên",
  },
  "petition-parent": {
    ko: "어머니가 쓴 탄원서 완성 견본: 탄원인 정보, 함께 사는 관계, 사건 뒤 달라진 모습, 장보기·생활비·병원 동행 같은 부양, 출국하면 병원에 함께 갈 사람이 없다는 영향, 부탁과 서명란",
    en: "Finished sample petition letter from the applicant's mother: writer details, living together, changes since the incident, support such as shopping, living costs and hospital visits, the impact of having no one to go to hospital with, the request, and the signature block",
    zh: "母亲撰写的请愿书完成样本：请愿人信息、共同生活的关系、事件后的变化、买菜·生活费·陪同就医等赡养、出境后无人陪同就医的影响、请求和签名栏",
    ja: "母が書いた嘆願書の完成見本：嘆願人情報、同居している関係、事件後の変化、買い物・生活費・通院の付き添いなどの扶養、出国すると通院に付き添う人がいなくなる影響、お願いと署名欄",
    vi: "Bản mẫu đơn thỉnh nguyện hoàn chỉnh do mẹ viết: thông tin người viết, sống cùng nhà, thay đổi sau sự việc, sự chăm sóc như đi chợ, tiền sinh hoạt, đi cùng đến bệnh viện, ảnh hưởng khi không còn ai đưa đi khám, lời đề nghị và phần ký tên",
  },
  "checklist-dui": {
    ko: "음주운전 사건 필요서류 목록 견본 첫 쪽: 통지서에서 요구한 자료, 공통 서류(통지서·여권·외국인등록증·약식명령등본·벌금 납부 영수증)마다 입증할 사실과 발급·확보 방법",
    en: "Sample document checklist for a drunk-driving case, page 1: documents requested in the notice and common documents (notice, passport and registration card, summary order copy, fine receipt), each with the fact it proves and how to get it",
    zh: "酒后驾驶案件所需材料清单样本第1页：通知书要求的材料、共同材料（通知书、护照·外国人登录证、略式命令副本、罚款缴纳收据），各自列出要证明的事实和取得方法",
    ja: "飲酒運転事件の必要書類リスト見本1ページ目：通知書で求められた資料と共通書類（通知書・パスポート・外国人登録証・略式命令謄本・罰金納付領収書）ごとに証明する事実と入手方法",
    vi: "Trang 1 bản mẫu danh sách giấy tờ cho vụ lái xe khi say rượu: giấy tờ được yêu cầu trong thông báo và giấy tờ chung (thông báo, hộ chiếu, thẻ người nước ngoài, bản sao lệnh tóm tắt, biên lai nộp phạt), mỗi loại ghi sự việc cần chứng minh và cách lấy",
  },
};

export const SU: Record<string, L5> = {
  heading: { ko: "완성 견본 보기", en: "See finished samples", zh: "查看完成样本", ja: "完成見本を見る", vi: "Xem bản mẫu hoàn chỉnh" },
  lead: {
    ko: "이 도구로 끝까지 작성하면 이런 문서를 받습니다. 가상의 사례로 만든 견본이며(이름은 ○○○), 같은 결과를 약속하지 않습니다.",
    en: "This is what you receive when you finish the tool. These samples use fictional cases (names shown as ○○○) and do not promise any outcome.",
    zh: "使用本工具填写完成后，您会收到这样的文件。样本使用虚构案例（姓名显示为○○○），不保证任何结果。",
    ja: "このツールで最後まで作成すると、このような文書を受け取れます。架空の事例で作った見本で（氏名は○○○）、同じ結果を約束するものではありません。",
    vi: "Khi hoàn thành công cụ, bạn sẽ nhận được văn bản như thế này. Bản mẫu dùng tình huống giả định (tên ghi là ○○○) và không hứa hẹn kết quả.",
  },
  pair: {
    ko: "",
    en: "Writing in English gives you two files: an English copy for checking (left) and the Korean copy you submit (right).",
    zh: "用中文填写会得到两份文件：仅供确认的中文译本（左）和用于提交的韩文版（右）。",
    ja: "日本語で書くと2つのファイルを受け取れます：確認用の日本語訳（左）と提出用の韓国語版（右）。",
    vi: "Viết bằng tiếng Việt, bạn nhận hai tệp: bản dịch tiếng Việt để kiểm tra (trái) và bản tiếng Hàn để nộp (phải).",
  },
  pairV: {
    ko: "",
    en: "Writing in English gives you two files: an English copy for checking (shown first) and the Korean copy you submit (below it).",
    zh: "用中文填写会得到两份文件：仅供确认的中文译本（上）和用于提交的韩文版（下）。",
    ja: "日本語で書くと2つのファイルを受け取れます：確認用の日本語訳（上）と提出用の韓国語版（下）。",
    vi: "Viết bằng tiếng Việt, bạn nhận hai tệp: bản dịch tiếng Việt để kiểm tra (ở trên) và bản tiếng Hàn để nộp (ở dưới).",
  },
  tr: { ko: "확인용 번역본", en: "English copy (for checking)", zh: "中文译本（仅供确认）", ja: "日本語訳（確認用）", vi: "Bản dịch tiếng Việt (để kiểm tra)" },
  kr: { ko: "한국어 제출본", en: "Korean copy (to submit)", zh: "韩文提交版", ja: "韓国語の提出用", vi: "Bản tiếng Hàn (để nộp)" },
  open: { ko: "크게 보기", en: "View larger", zh: "放大查看", ja: "拡大して見る", vi: "Xem lớn" },
  close: { ko: "닫기", en: "Close", zh: "关闭", ja: "閉じる", vi: "Đóng" },
  prev: { ko: "이전", en: "Previous", zh: "上一张", ja: "前へ", vi: "Trước" },
  next: { ko: "다음", en: "Next", zh: "下一张", ja: "次へ", vi: "Tiếp" },
  page: { ko: "{n}쪽", en: "page {n}", zh: "第{n}页", ja: "{n}ページ", vi: "trang {n}" },
  all: { ko: "견본 모음 전체 보기", en: "See all samples", zh: "查看全部样本", ja: "見本をすべて見る", vi: "Xem tất cả bản mẫu" },
  badge: { ko: "견본", en: "SAMPLE", zh: "样本", ja: "見本", vi: "MẪU" },
  swipe: { ko: "옆으로 넘겨 다음 쪽을 봅니다", en: "Swipe sideways for the next page", zh: "左右滑动查看下一页", ja: "横にスワイプして次のページへ", vi: "Vuốt ngang để xem trang tiếp" },
  // LAW-WALK-1202(보스 9108·9114): 썸네일 대신 큰 그림 + 신청 방법(따라하기) 쪽 연결
  walk: { ko: "처음이세요? 신청 방법 보기", en: "First time? See how to apply", zh: "第一次使用？查看申请方法", ja: "初めてですか？申込み方法を見る", vi: "Lần đầu dùng? Xem cách đăng ký" },
  walkSub: { ko: "실제 화면으로 순서대로 따라 하기(16단계)", en: "Follow the real screens step by step (16 steps)", zh: "用真实画面按顺序跟着做（16步）", ja: "実際の画面で順番どおりに（16ステップ）", vi: "Làm theo màn hình thật từng bước (16 bước)" },
  preview: { ko: "완성까지 미리 보기 →", en: "Preview every step to the finished document →", zh: "预览到完成为止的全过程 →", ja: "完成までの流れを先に見る →", vi: "Xem trước đến khi hoàn thành →" },
  allDocs: { ko: "견본 문서 모두 보기 →", en: "See all sample documents →", zh: "查看全部样本文件 →", ja: "見本文書をすべて見る →", vi: "Xem tất cả văn bản mẫu →" },
  one: { ko: "완성하면 이런 문서를 받습니다 — 가상 사례 견본", en: "What you get when you finish — sample with a fictional case", zh: "完成后会得到这样的文件 — 虚构案例样本", ja: "完成するとこのような文書を受け取れます — 架空事例の見本", vi: "Văn bản bạn nhận khi hoàn thành — bản mẫu tình huống giả định" },
};
export const su = (k: keyof typeof SU, l: SLang, n?: number) => SU[k][l].replace("{n}", String(n ?? ""));

export type Slide = { src: string; alt: string; cap: string; id: SampleId };
/** 한 견본의 쪽들 — 외국어는 번역본·한국어 제출본을 쪽마다 번갈아(넓은 화면에선 두 장씩 나란히) */
export function slidesOf(id: SampleId, l: SLang): Slide[] {
  const out: Slide[] = [];
  const n = PAGES[id];
  const title = S_TITLE[id][l];
  for (let p = 1; p <= n; p++) {
    const pg = su("page", l, p);
    if (l !== "ko") out.push({ id, src: `${DIR}/${id}.${l}.p${p}.webp`, cap: `${title} · ${su("tr", l)} · ${pg}`, alt: `${S_ALT[id][l]} — ${su("tr", l)}, ${pg}` });
    out.push({ id, src: `${DIR}/${id}.ko.p${p}.webp`, cap: `${title} · ${su("kr", l)} · ${pg}`, alt: `${S_ALT[id][l]} — ${su("kr", l)}, ${pg}` });
  }
  return out;
}
export const thumbOf = (id: SampleId, lang: SLang) => `${DIR}/${id}.${lang}.t.webp`;
export const altOf = (id: SampleId, l: SLang, which: "tr" | "kr") => `${S_ALT[id][l]} — ${su(which, l)}`;
export const isSLang = (x: unknown): x is SLang => typeof x === "string" && ["ko", "en", "zh", "ja", "vi"].includes(x);
