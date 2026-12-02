// LAW-SAMPLE-1202(보스 msg 9100·9103) — 사범심사 도구 '완성 견본' 모음 쪽(5개 언어, 색인 허용·hreflang — 보스 홍보 링크용).
// 서버에서 그린다(견본 썸네일·설명·alt 가 HTML 에 그대로). 확대 보기만 브라우저에서.
import { notFound } from "next/navigation";
import type { Metadata } from "next";
import { rpMetadata, rpParams, isRpLocale, type RpLocale } from "../meta";
import SampleGallery from "../../../components/review-prep/SampleGallery";

export const dynamicParams = false;
export function generateStaticParams() {
  return rpParams();
}
export async function generateMetadata({ params }: { params: Promise<{ locale: string }> }): Promise<Metadata> {
  return rpMetadata("samples", (await params).locale);
}

const C: Record<RpLocale, { crumb: [string, string]; h1: string; lead: string; notes: string[]; cta: [string, string, string] }> = {
  ko: {
    crumb: ["홈", "사범심사 준비 도구"],
    h1: "사범심사 반성문·탄원서 완성 견본",
    lead: "사범심사 준비 도구로 끝까지 작성하면 받는 문서를 그림으로 보여 드립니다. 반성문 2종(음주운전, 체류기간 초과·허가 없는 취업), 탄원서 2종(직장동료, 부모), 필요서류 목록(음주운전) 견본입니다. 그림을 누르면 크게 볼 수 있습니다.",
    notes: [
      "모두 가상의 사례로 만든 견본입니다. 이름은 ○○○로 가렸고 실제 사람·사건이 아닙니다.",
      "견본 문장을 그대로 베끼지 마세요. 날짜·장소·한 일은 반드시 본인의 실제 사실로 적어야 합니다.",
      "견본은 문서의 모양을 보여 줄 뿐, 사범심사 결과를 약속하지 않습니다.",
    ],
    cta: ["필요서류 확인부터 시작", "반성문 쓰기", "탄원서 요청"],
  },
  en: {
    crumb: ["Home", "Review prep tool"],
    h1: "Finished samples: statement and petition letters for the immigration offense review",
    lead: "These images show what you receive when you finish the review prep tool: two statements (drunk driving; overstay and unauthorized work), two petition letters (co-worker; parent) and a document checklist (drunk driving). Each sample shows the English copy for checking next to the Korean copy you submit. Tap an image to view it larger.",
    notes: [
      "All samples use fictional cases. Names are hidden as ○○○; they are not real people or cases.",
      "Do not copy the sample sentences. Dates, places and what you did must be your own real facts.",
      "The samples only show what the documents look like. They do not promise any result of the review.",
    ],
    cta: ["Start with the document checklist", "Write a statement", "Request petition letters"],
  },
  zh: {
    crumb: ["首页", "违法审查准备工具"],
    h1: "出入境违法审查 反省书·请愿书 完成样本",
    lead: "用图片展示使用准备工具填写完成后收到的文件：反省书2种（酒后驾驶；超期滞留·未经许可就业）、请愿书2种（同事；父母）以及所需材料清单（酒后驾驶）。每个样本并列显示仅供确认的中文译本和用于提交的韩文版。点击图片可放大查看。",
    notes: [
      "所有样本均为虚构案例，姓名以○○○遮挡，并非真实人物或案件。",
      "请不要照抄样本句子。日期、地点和所做的事情必须写您本人的真实情况。",
      "样本只展示文件的样子，不保证审查结果。",
    ],
    cta: ["从确认所需材料开始", "撰写反省书", "请求请愿书"],
  },
  ja: {
    crumb: ["ホーム", "違反審査 準備ツール"],
    h1: "出入国違反審査 反省文・嘆願書の完成見本",
    lead: "準備ツールで最後まで作成すると受け取れる文書を画像でお見せします。反省文2種（飲酒運転、在留期間超過・無許可就労）、嘆願書2種（職場の同僚、親）、必要書類リスト（飲酒運転）の見本です。確認用の日本語訳と提出用の韓国語版を並べて表示します。画像を押すと拡大できます。",
    notes: [
      "すべて架空の事例で作った見本です。氏名は○○○で伏せており、実在の人物・事件ではありません。",
      "見本の文章をそのまま写さないでください。日付・場所・したことは必ずご自身の実際の事実を書いてください。",
      "見本は文書の形を示すだけで、審査の結果を約束するものではありません。",
    ],
    cta: ["必要書類の確認から始める", "反省文を書く", "嘆願書を依頼する"],
  },
  vi: {
    crumb: ["Trang chủ", "Công cụ chuẩn bị thẩm tra"],
    h1: "Bản mẫu hoàn chỉnh: bản tường trình và đơn thỉnh nguyện cho thẩm tra vi phạm xuất nhập cảnh",
    lead: "Hình ảnh cho thấy văn bản bạn nhận được khi hoàn thành công cụ: 2 bản tường trình (lái xe khi say rượu; quá hạn lưu trú và làm việc không phép), 2 đơn thỉnh nguyện (đồng nghiệp; cha mẹ) và danh sách giấy tờ (lái xe khi say rượu). Mỗi mẫu hiển thị bản dịch tiếng Việt để kiểm tra bên cạnh bản tiếng Hàn để nộp. Chạm vào hình để xem lớn.",
    notes: [
      "Tất cả bản mẫu đều dùng tình huống giả định. Tên được che bằng ○○○, không phải người hay vụ việc có thật.",
      "Đừng chép nguyên câu trong bản mẫu. Ngày, nơi chốn và việc bạn đã làm phải là sự thật của chính bạn.",
      "Bản mẫu chỉ cho thấy hình thức văn bản, không hứa hẹn kết quả thẩm tra.",
    ],
    cta: ["Bắt đầu với danh sách giấy tờ", "Viết bản tường trình", "Nhờ viết đơn thỉnh nguyện"],
  },
};

export default async function Page({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  if (!isRpLocale(locale)) notFound();
  const c = C[locale];
  const base = `/${locale}/review-prep`;
  return (
    <main className="rp-smp-page" data-rp="samples-page">
      <nav className="crumb"><a href={`/${locale}`}>{c.crumb[0]}</a> &gt; <a href={base}>{c.crumb[1]}</a></nav>
      <h1>{c.h1}</h1>
      <p className="lead">{c.lead}</p>
      <SampleGallery lang={locale} variant="all" heading={false} />
      <ul className="notes">{c.notes.map((n) => <li key={n}>{n}</li>)}</ul>
      <p className="cta">
        <a href={base} data-rp="samples-cta">{c.cta[0]}</a>
        <a className="sub" href={`${base}/statement`}>{c.cta[1]}</a>
        <a className="sub" href={`${base}/petition`}>{c.cta[2]}</a>
      </p>
    </main>
  );
}
