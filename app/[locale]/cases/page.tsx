import { notFound } from "next/navigation";
import type { Metadata } from "next";
import { pageMetadata } from "../../lib/seo";
import { breadcrumbSchema } from "../../lib/schema";
import { codeWrapPage } from "../../lib/visa-code"; // CODEWRAP-1124
import { UI as SITUATION_UI } from "../../lib/situations";

const VALID_LOCALES = ["ko", "en", "ja", "zh", "vi"] as const;
type L = (typeof VALID_LOCALES)[number];

export async function generateStaticParams() {
  return VALID_LOCALES.map((locale) => ({ locale }));
}

const FIELD_LABELS: Record<L, { situation: string; issue: string; prepare: string; check: string }> = {
  ko: { situation: "상황", issue: "확인 항목", prepare: "준비 자료", check: "알아둘 점" },
  en: { situation: "Situation", issue: "Points to check", prepare: "Documents", check: "Good to know" },
  zh: { situation: "情形", issue: "确认事项", prepare: "准备材料", check: "须知" },
  ja: { situation: "状況", issue: "確認項目", prepare: "準備資料", check: "知っておく点" },
  vi: { situation: "Tình huống", issue: "Cần kiểm tra", prepare: "Hồ sơ", check: "Lưu ý" },
};

// QA-1206-FIX 1(맥7 2026-12-06, 맥6 실측 7회 연속 FAIL): 유형마다 주제 사진 1장. CASE-CLAIM-SWEEP-1223: 근거 기록이 없는 결과·처리 서술은 삭제(점검 항목).
// Pexels 원본에서 16:9 가운데 자르기·축소만(640/1280/1720w webp). ID grep(used-pexels·~/sites) 0, 전 사이트 dHash 최소 12~18.
// 순서 = CONTENT.cases 순서(5언어 같음). 사진은 같은 쪽의 다른 언어판에서만 같이 쓴다.
const CASE_PHOTOS: { file: string; alt: Record<L, string> }[] = [
  { file: "/cards/cases/case-dui-1791897", alt: { ko: "술잔 옆 탁자에 놓인 자동차 열쇠와 휴대전화", en: "Car keys and a phone on a table next to drinks", zh: "酒杯旁桌上放着的汽车钥匙和手机", ja: "グラスの横のテーブルに置かれた車の鍵とスマートフォン", vi: "Chìa khóa ô tô và điện thoại trên bàn cạnh ly rượu" } },
  { file: "/cards/cases/case-criminal-7715268", alt: { ko: "순찰차 안에서 보고서를 작성하는 경찰관의 손", en: "A police officer writing a report in a patrol car", zh: "在警车里填写报告的警察", ja: "パトカーの中で報告書を書く警察官の手", vi: "Cảnh sát viết biên bản trong xe tuần tra" } },
  { file: "/cards/cases/case-employment-15426303", alt: { ko: "식당 주방에서 고기를 손질하는 작업자", en: "A worker preparing meat in a restaurant kitchen", zh: "在餐厅厨房处理肉类的工作人员", ja: "飲食店の厨房で肉をさばく作業者", vi: "Người lao động sơ chế thịt trong bếp nhà hàng" } },
  { file: "/cards/cases/case-overstay-3943882", alt: { ko: "공항 출국장에서 여행 가방에 앉아 기다리는 사람", en: "A traveler waiting on a suitcase in an airport departure hall", zh: "在机场出境大厅坐在行李箱上等待的旅客", ja: "空港の出発ロビーでスーツケースに座って待つ人", vi: "Hành khách ngồi chờ trên vali tại sảnh khởi hành sân bay" } },
];

// LAWCASES-LINK-0102: 카드마다 자세한 쪽 1개(같은 언어). 순서 = CONTENT.cases 순서.
const CASE_LINKS: { path: string; label: Record<L, string> }[] = [
  { path: "/offenses/dui", label: { ko: "음주운전 자세히 보기", en: "More on DUI", zh: "查看酒驾详情", ja: "飲酒運転を詳しく見る", vi: "Xem chi tiết về lái xe say rượu" } },
  { path: "/offenses", label: { ko: "사건 유형별로 보기", en: "See offense types", zh: "按违规类型查看", ja: "違反の種類別に見る", vi: "Xem theo loại vi phạm" } },
  { path: "/offenses/unauthorized-employment", label: { ko: "허가 외 취업 자세히 보기", en: "More on unauthorized work", zh: "查看超出许可范围就业详情", ja: "許可外就労を詳しく見る", vi: "Xem chi tiết về làm việc ngoài phạm vi cho phép" } },
  { path: "/offenses/overstay", label: { ko: "체류기간 초과 자세히 보기", en: "More on overstay", zh: "查看超期滞留详情", ja: "在留期間超過を詳しく見る", vi: "Xem chi tiết về ở quá hạn" } },
];

const CONTENT: Record<L, {
  title: string;
  sub: string;
  cases: { label: string; situation: string; issue: string; prepare: string; check: string }[];
  note: string;
}> = {
  ko: {
    title: "상황별 확인 항목",
    sub: "사범심사에서 자주 문의되는 상황을 유형별로 나누어, 준비할 자료와 확인할 점을 정리했습니다.",
    cases: [
      { label: "음주운전(DUI) 관련 사범심사", situation: "혈중알코올농도 기준을 넘긴 상태로 운전하다 적발돼 형사 절차와 사범심사를 앞둔 경우", issue: "측정 수치, 측정 거부·사고 여부, 이전 위반 이력, 소명자료 제출 기한", prepare: "약식명령서·판결문, 벌금 납부 확인, 재직·가족관계 서류, 경위서", check: "금고 이상의 형을 선고받고 석방된 사람은 강제퇴거 대상 사유에 해당합니다(출입국관리법 제46조)." },
      { label: "형사사건 입건에 따른 체류자격 영향 검토", situation: "폭행 등 형사사건으로 입건돼 체류자격 유지가 걱정되는 경우", issue: "형사 처분 결과가 정해졌는지, 피해자 유무, 체류 만료일", prepare: "사건 관련 통지서·처분서, 합의서(있는 경우), 체류 이력 자료", check: "형사 절차와 사범심사는 별개이므로, 처분 결과와 체류 만료일을 함께 확인합니다." },
      { label: "허가 외 취업활동에 따른 출국명령 검토", situation: "체류자격에서 허용하지 않는 범위의 취업활동이 적발된 경우", issue: "취업 경위와 기간, 받은 허가의 범위, 위반을 알았는지 여부", prepare: "근로계약서, 급여 입금 내역, 허가 관련 서류, 경위서", check: "체류자격 외 활동은 강제퇴거 대상 사유에 해당할 수 있고, 자기 비용으로 자진 출국하려는 사람에게는 출국명령을 할 수 있습니다(같은 법 제46조·제68조)." },
      { label: "체류기간 초과(오버스테이) 자진출국 검토", situation: "체류기간이 지난 뒤에도 머물러 자진출국을 고민하는 경우", issue: "초과 기간, 자진출국 신고 요건, 재입국 제한 가능성", prepare: "여권, 외국인등록증, 항공권 일정, 초과 경위를 보여 주는 자료", check: "재입국 제한 여부와 기간은 출입국 당국이 사안별로 판단합니다." },
    ],
    note: "위 내용은 상황 유형별 점검 안내이며 특정 사건의 기록이나 처분 결과가 아닙니다. 처분은 사안마다 개별적으로 결정됩니다.",
  },
  en: {
    title: "Checkpoints by Situation",
    sub: "Common situations in immigration offense reviews, grouped by type, with the documents to prepare and the points to check.",
    cases: [
      { label: "DUI-Related Offense Review", situation: "You were caught driving over the legal blood alcohol limit and face criminal proceedings and an offense review", issue: "BAC level, test refusal or accident, earlier violations, deadline for submitting explanations", prepare: "Summary order or judgment, proof of fine payment, employment and family documents, written account", check: "A person released after being sentenced to imprisonment without labor or heavier falls within the grounds for deportation (Immigration Act, Article 46)." },
      { label: "Criminal Case and Status of Stay", situation: "You were booked in a criminal case such as assault and are worried about keeping your status of stay", issue: "Whether the criminal disposition is decided, whether there is a victim, expiry date of stay", prepare: "Notices and disposition documents, settlement letter if any, records of your stay", check: "The criminal case and the offense review are separate, so check the disposition together with your expiry date." },
      { label: "Unauthorized Work and Departure Orders", situation: "Work outside the scope allowed by your status of stay was discovered", issue: "How and how long you worked, the scope of any permission, whether you knew it was a violation", prepare: "Employment contract, salary deposit records, permission documents, written account", check: "Activity outside your status of stay can be a ground for deportation, and a departure order may be issued to a person who intends to leave voluntarily at their own expense (Articles 46 and 68)." },
      { label: "Overstay and Voluntary Departure", situation: "You stayed after your period of stay expired and are considering leaving voluntarily", issue: "Length of overstay, requirements for voluntary departure reporting, possible re-entry restriction", prepare: "Passport, residence card, flight schedule, materials showing why you overstayed", check: "Whether re-entry is restricted, and for how long, is decided by the immigration authorities case by case." },
    ],
    note: "This is a checklist by type of situation. It is not a record of particular cases or outcomes. Each disposition is decided individually.",
  },
  zh: {
    title: "按情形分类的确认事项",
    sub: "按类型整理事犯审查中常见的情形，并列出需准备的材料与需确认的事项。",
    cases: [
      { label: "酒后驾车（DUI）相关事犯审查", situation: "因超过血液酒精浓度标准驾车被查处，面临刑事程序与事犯审查", issue: "检测数值、是否拒测或发生事故、以往违法记录、提交说明材料的期限", prepare: "简易命令书或判决书、罚金缴纳证明、在职与家属关系材料、经过说明", check: "被判处禁锢以上刑罚后获释的人，属于强制驱逐事由（《出入境管理法》第46条）。" },
      { label: "刑事立案对滞留资格的影响", situation: "因斗殴等刑事案件被立案，担心能否维持滞留资格", issue: "刑事处分结果是否确定、有无被害人、滞留期限届满日", prepare: "案件通知书与处分书、和解书（如有）、滞留记录材料", check: "刑事程序与事犯审查相互独立，应同时确认处分结果与滞留期限。" },
      { label: "超出许可范围就业与出境命令", situation: "超出滞留资格许可范围的就业活动被查处", issue: "就业经过与期间、已取得许可的范围、是否知道属于违法", prepare: "劳动合同、工资入账记录、许可相关文件、经过说明", check: "滞留资格外活动可能属于强制驱逐事由；对愿意自费自行出境的人，可下达出境命令（同法第46条、第68条）。" },
      { label: "超期滞留（Overstay）与自愿出境", situation: "滞留期限届满后仍停留，正在考虑自愿出境", issue: "超期时长、自愿出境申报条件、再入境限制的可能性", prepare: "护照、外国人登录证、机票行程、说明超期经过的材料", check: "是否限制再入境及期限，由出入境机关按个案判断。" },
    ],
    note: "以上为按情形分类的检查指南，并非特定案件的记录或处分结果。处分按个案分别决定。",
  },
  ja: {
    title: "状況別の確認項目",
    sub: "事犯審査でよくある状況を類型ごとに分け、準備する資料と確認する点を整理しました。",
    cases: [
      { label: "飲酒運転（DUI）関連の事犯審査", situation: "基準を超える血中アルコール濃度で運転して摘発され、刑事手続きと事犯審査を控えている場合", issue: "測定数値、測定拒否・事故の有無、過去の違反歴、疎明資料の提出期限", prepare: "略式命令書・判決文、罰金の納付確認、在職・家族関係の書類、経緯書", check: "禁錮以上の刑の宣告を受けて釈放された人は、強制退去の事由に当たります（出入国管理法第46条）。" },
      { label: "刑事立件による在留資格への影響", situation: "暴行などの刑事事件で立件され、在留資格を維持できるか不安な場合", issue: "刑事処分の結果が確定したか、被害者の有無、在留期限", prepare: "事件の通知書・処分書、示談書（ある場合）、在留履歴の資料", check: "刑事手続きと事犯審査は別なので、処分結果と在留期限を併せて確認します。" },
      { label: "許可外就労と出国命令", situation: "在留資格で許可されない範囲の就労が摘発された場合", issue: "就労の経緯と期間、受けていた許可の範囲、違反の認識の有無", prepare: "労働契約書、給与の入金記録、許可に関する書類、経緯書", check: "在留資格外の活動は強制退去の事由に当たることがあり、自己の費用で自ら出国しようとする人には出国命令を出すことができます（同法第46条・第68条）。" },
      { label: "在留期間超過（オーバーステイ）と自主出国", situation: "在留期間が過ぎた後も滞在し、自主出国を検討している場合", issue: "超過期間、自主出国申告の要件、再入国制限の可能性", prepare: "旅券、外国人登録証、航空券の日程、超過の経緯を示す資料", check: "再入国が制限されるかどうかと期間は、出入国当局が事案ごとに判断します。" },
    ],
    note: "上記は状況の類型別の点検案内であり、特定の事件の記録や処分結果ではありません。処分は事案ごとに個別に決定されます。",
  },
  vi: {
    title: "Điểm cần kiểm tra theo tình huống",
    sub: "Các tình huống thường gặp khi xem xét vi phạm xuất nhập cảnh, chia theo loại, kèm hồ sơ cần chuẩn bị và điểm cần kiểm tra.",
    cases: [
      { label: "Xem xét vi phạm liên quan đến lái xe say rượu (DUI)", situation: "Bị phát hiện lái xe vượt ngưỡng nồng độ cồn, sắp qua thủ tục hình sự và xem xét vi phạm", issue: "Chỉ số đo, có từ chối đo hoặc tai nạn hay không, tiền sử vi phạm, hạn nộp tài liệu giải trình", prepare: "Lệnh rút gọn hoặc bản án, xác nhận nộp phạt, giấy tờ việc làm và gia đình, bản tường trình", check: "Người được trả tự do sau khi bị tuyên phạt tù giam không lao động (금고) trở lên thuộc căn cứ trục xuất (Luật Quản lý Xuất nhập cảnh, Điều 46)." },
      { label: "Ảnh hưởng của việc bị khởi tố đến tư cách lưu trú", situation: "Bị lập hồ sơ trong vụ hình sự như hành hung và lo về tư cách lưu trú", issue: "Kết quả xử lý hình sự đã có chưa, có người bị hại không, ngày hết hạn lưu trú", prepare: "Thông báo và quyết định liên quan, giấy thỏa thuận (nếu có), tài liệu về quá trình lưu trú", check: "Thủ tục hình sự và việc xem xét xuất nhập cảnh là riêng biệt, nên kiểm tra cả kết quả xử lý lẫn ngày hết hạn." },
      { label: "Làm việc ngoài phạm vi cho phép và lệnh xuất cảnh", situation: "Bị phát hiện làm việc ngoài phạm vi tư cách lưu trú cho phép", issue: "Hoàn cảnh và thời gian làm việc, phạm vi giấy phép, có biết là vi phạm hay không", prepare: "Hợp đồng lao động, sao kê lương, giấy phép liên quan, bản tường trình", check: "Hoạt động ngoài tư cách lưu trú có thể thuộc căn cứ trục xuất; người muốn tự xuất cảnh bằng chi phí của mình có thể được ra lệnh xuất cảnh (Điều 46 và 68)." },
      { label: "Ở quá hạn và xuất cảnh tự nguyện", situation: "Vẫn ở lại sau khi hết hạn lưu trú và đang cân nhắc tự xuất cảnh", issue: "Thời gian quá hạn, điều kiện khai báo xuất cảnh tự nguyện, khả năng bị hạn chế nhập cảnh lại", prepare: "Hộ chiếu, thẻ đăng ký người nước ngoài, lịch bay, tài liệu cho thấy lý do quá hạn", check: "Việc có hạn chế nhập cảnh lại hay không và trong bao lâu do cơ quan xuất nhập cảnh quyết định theo từng trường hợp." },
    ],
    note: "Đây là hướng dẫn kiểm tra theo loại tình huống, không phải hồ sơ hay kết quả xử lý của vụ việc cụ thể nào. Mỗi trường hợp được quyết định riêng.",
  },
};

export async function generateMetadata({ params }: { params: Promise<{ locale: string }> }): Promise<Metadata> {
  const { locale } = await params;
  return pageMetadata(locale, "cases", "/cases");
}

async function Page({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  if (!VALID_LOCALES.includes(locale as L)) notFound();
  const l = locale as L;
  const c = CONTENT[l];
  const fl = FIELD_LABELS[l];
  const cta = SITUATION_UI[l];

  return (
    <main style={{ maxWidth: 860, margin: "0 auto", padding: "64px 24px" }}>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{
          __html: JSON.stringify(breadcrumbSchema(l, [{ name: c.title, path: "/cases" }])),
        }}
      />
      <h1 style={{ fontSize: 36, fontWeight: 700, color: "#0a1628", marginBottom: 12 }}>{c.title}</h1>
      <p style={{ color: "#64748b", fontSize: 17, lineHeight: 1.7, marginBottom: 48 }}>{c.sub}</p>

      <div style={{ display: "grid", gap: 24 }}>
        {c.cases.map((item, i) => (
          <div key={i} data-case={i + 1} style={{
            border: "1px solid #e2e8f0",
            borderRadius: 10,
            padding: "0 28px 24px",
            background: "#fff",
            overflow: "hidden",
          }}>
            {CASE_PHOTOS[i] && (
              <div style={{ margin: "0 -28px 20px", aspectRatio: "16 / 9", overflow: "hidden", background: "#e2e8f0" }}>
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={`${CASE_PHOTOS[i].file}-1280.webp`}
                srcSet={`${CASE_PHOTOS[i].file}-640.webp 640w, ${CASE_PHOTOS[i].file}-1280.webp 1280w, ${CASE_PHOTOS[i].file}-1720.webp 1720w`}
                sizes="(max-width: 860px) calc(100vw - 48px), 812px"
                alt={CASE_PHOTOS[i].alt[l]}
                width={1280}
                height={720}
                loading={i === 0 ? "eager" : "lazy"}
                decoding="async"
                data-case-photo
                style={{ display: "block", width: "100%", height: "100%", objectFit: "cover" }}
              />
              </div>
            )}
            <div style={{ display: "flex", alignItems: "baseline", gap: 10, marginBottom: 14 }}>
              <div style={{ fontWeight: 700, fontSize: 17, color: "#0a1628" }}>{item.label}</div>
            </div>
            <div style={{ display: "grid", gap: 10 }}>
              {[
                [fl.situation, item.situation],
                [fl.issue, item.issue],
                [fl.prepare, item.prepare],
                [fl.check, item.check],
              ].map(([k, v]) => (
                <div key={k} style={{ display: "flex", flexWrap: "wrap", gap: 4, columnGap: 12 }}>
                  <div style={{ flexShrink: 0, minWidth: 36, fontWeight: 700, fontSize: 13, color: "#1e4a8a" }}>{k}</div>
                  <p style={{ flex: 1, minWidth: 200, color: "#475569", fontSize: 15, lineHeight: 1.7, margin: 0, wordBreak: l === "ja" || l === "zh" ? "normal" : undefined }}>{v}</p>
                </div>
              ))}
            </div>
            <a
              href={`/${l}${CASE_LINKS[i].path}`}
              data-case-link
              style={{ display: "inline-flex", alignItems: "center", minHeight: 44, marginTop: 10, color: "#0056b3", fontSize: 15, fontWeight: 600, textDecoration: "none" }}
            >
              {CASE_LINKS[i].label[l]} →
            </a>
          </div>
        ))}
      </div>

      <div style={{
        marginTop: 48,
        background: "#f0f7ff",
        border: "1px solid #bdd7f7",
        borderRadius: 10,
        padding: "20px 24px",
        color: "#1e4a8a",
        fontSize: 15,
        lineHeight: 1.7,
      }}>
        {c.note}
      </div>

      {/* 상담 단추 — situations/[slug] 와 같은 모양·문구 */}
      <div style={{ marginTop: 28, background: "#0056b3", color: "#fff", borderRadius: 10, padding: "24px 28px", display: "flex", alignItems: "center", justifyContent: "space-between", flexWrap: "wrap", gap: 16 }}>
        <div style={{ fontSize: 15, lineHeight: 1.6, opacity: 0.95, flex: "1 1 280px", minWidth: 0, wordBreak: l === "ja" || l === "zh" ? "normal" : undefined }}>{cta.ctaLead}</div>
        <a href={`/${l}/contact`} data-case-cta style={{ background: "#fff", color: "#0056b3", padding: "11px 24px", borderRadius: 6, fontWeight: 700, fontSize: 14, textDecoration: "none", whiteSpace: "nowrap" }}>{cta.cta}</a>
      </div>
    </main>
  );
}

// CODEWRAP-1124: 쪽 안 글자의 체류자격 코드를 nowrap 스팬으로(app/lib/visa-code.tsx)
export default codeWrapPage(Page);
