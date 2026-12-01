// LAW-I18N-1201(보스 msg 8758) — 사범심사 도구 쪽 제목·설명(언어별). ko 는 LAW-PUB-1201 공개 값 그대로.
// 다국어 쪽(en·zh·ja·vi)은 프리뷰 검수 전이라 noindex·사이트맵 제외·hreflang 미연결(공개 여부는 보스 승인 후).
import type { Metadata } from "next";
import { alternatesFor, brandTitle, ogFor } from "../../lib/seo";

export const RP_LOCALES = ["ko", "en", "zh", "ja", "vi"] as const;
export type RpLocale = (typeof RP_LOCALES)[number];
export const rpParams = () => RP_LOCALES.map((locale) => ({ locale }));
export const isRpLocale = (l: string): l is RpLocale => (RP_LOCALES as readonly string[]).includes(l);

type Page = "index" | "statement" | "petition" | "write";
const PATH: Record<Page, string> = { index: "/review-prep", statement: "/review-prep/statement", petition: "/review-prep/petition", write: "/review-prep/write" };
const T: Record<Page, Record<RpLocale, [string, string]>> = {
  index: {
    ko: ["사범심사 준비 도구 — 필요서류 확인", "출입국 사범심사를 앞두고 내 상황과 사건 유형에 맞춰 준비할 서류를 정리하고, 반성문과 탄원서를 한국어 문서로 만드는 도구입니다."],
    en: ["Immigration Offense Review Prep Tool — Document Checklist", "Before an immigration offense review (사범심사) in Korea, list the documents to prepare for your situation and case, and write your statement and petition letters in your own language — you get a Korean submission copy and a translation for your reference."],
    zh: ["出入境违法审查准备工具 — 所需材料确认", "在韩国出入境违法审查（사범심사）之前，按您的情况和案件类型整理需要准备的材料，并用您的语言撰写反省书和请愿书——生成韩文提交版和仅供确认的中文译本。"],
    ja: ["出入国違反審査 準備ツール — 必要書類の確認", "韓国の出入国違反審査（사범심사）を前に、状況と事件の種類に合わせて準備する書類を整理し、反省文と嘆願書をご自身の言語で作成します。韓国語の提出用と確認用の日本語訳ができます。"],
    vi: ["Công cụ chuẩn bị thẩm tra vi phạm xuất nhập cảnh — Danh sách giấy tờ", "Trước buổi thẩm tra vi phạm xuất nhập cảnh (사범심사) tại Hàn Quốc, hãy lập danh sách giấy tờ cần chuẩn bị theo hoàn cảnh và loại vụ việc, rồi viết bản tường trình và đơn thỉnh nguyện bằng tiếng Việt — bạn nhận bản nộp tiếng Hàn và bản dịch tiếng Việt để tham khảo."],
  },
  statement: {
    ko: ["사범심사 반성문 쓰기", "필요서류 확인에서 입력한 사실을 가져와 확인·수정한 뒤 한국어 반성문을 Word·PDF 로 내려받습니다."],
    en: ["Write Your Statement for the Immigration Offense Review", "Write in your own language. You get a Korean statement for submission and an English translation for your reference, as Word and PDF."],
    zh: ["撰写出入境违法审查反省书", "用您的语言填写。生成韩文提交版反省书和仅供确认的中文译本（Word·PDF）。"],
    ja: ["出入国違反審査の反省文を書く", "ご自身の言語で入力します。韓国語の提出用反省文と確認用の日本語訳を Word・PDF で受け取れます。"],
    vi: ["Viết bản tường trình cho thẩm tra vi phạm xuất nhập cảnh", "Nhập bằng tiếng Việt. Bạn nhận bản tường trình tiếng Hàn để nộp và bản dịch tiếng Việt để tham khảo (Word, PDF)."],
  },
  petition: {
    ko: ["사범심사 탄원서 요청", "부모·배우자·직장동료·고용주·친구 등 작성자별 링크를 만들어 탄원서를 부탁하고, 작성자가 확인한 문서를 내려받습니다."],
    en: ["Request Petition Letters for the Immigration Offense Review", "Create a link for each writer (parent, spouse, co-worker, employer, friend) to ask for a petition letter. Writers can write in their own language."],
    zh: ["请求出入境违法审查请愿书", "为父母、配偶、同事、雇主、朋友等每位写信人生成链接，请他们写请愿书。写信人可用自己的语言填写。"],
    ja: ["出入国違反審査の嘆願書を依頼する", "親・配偶者・同僚・雇用主・友人など書き手ごとにリンクを作って嘆願書を依頼します。書き手は自分の言語で書けます。"],
    vi: ["Nhờ viết đơn thỉnh nguyện cho thẩm tra vi phạm xuất nhập cảnh", "Tạo đường dẫn cho từng người viết (cha mẹ, vợ/chồng, đồng nghiệp, chủ sử dụng lao động, bạn bè) để nhờ viết đơn thỉnh nguyện. Người viết có thể viết bằng ngôn ngữ của mình."],
  },
  write: {
    ko: ["탄원서 작성", "요청받은 탄원서를 작성하고 확인해 신청인에게 공유합니다."],
    en: ["Write a Petition Letter", "Write the requested petition letter in your language, check it and share it with the applicant."],
    zh: ["撰写请愿书", "用您的语言撰写被请求的请愿书，确认后分享给申请人。"],
    ja: ["嘆願書を書く", "依頼された嘆願書をご自身の言語で書き、確認して申請人に共有します。"],
    vi: ["Viết đơn thỉnh nguyện", "Viết đơn thỉnh nguyện được nhờ bằng ngôn ngữ của bạn, kiểm tra và chia sẻ với người nộp đơn."],
  },
};

export function rpMetadata(page: Page, locale: string): Metadata {
  const l: RpLocale = isRpLocale(locale) ? locale : "ko";
  const [title, description] = T[page][l];
  if (page === "write") return { title: brandTitle(title), description, robots: { index: false, follow: false } };
  if (l === "ko")
    return {
      title: brandTitle(title),
      description,
      alternates: alternatesFor("ko", PATH[page], ["ko"]),
      openGraph: ogFor("ko", PATH[page], { title: `${title} · Law in Korea`, description }),
    };
  // 다국어 쪽: 검수·공개 승인 전 — 색인 안 함
  return { title: brandTitle(title), description, robots: { index: false, follow: true } };
}
