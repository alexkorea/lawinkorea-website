// LAW-SOON-1220(맥7 w20261220) — 외국어 허브 본문 원고. 'Content coming soon.' 자리표시를 없애고
// ko 원문(app/[locale]/offenses/page.tsx ko 분기·immigration-offense-review zh 단락)을 사실 변경 없이 옮긴 것.
// 링크 대상(/<l>/offenses/<slug>·/<l>/fines 등)은 5로캘 모두 본문 있는 쪽(sitemap detailHubs).

export type HubLocale = "en" | "ja" | "zh" | "vi";

type Card = { t: string; d: string; slug: string };

export type OffensesHubText = {
  lead: string;
  lead2: string;
  whyH2: string;
  whyBody: string;
  splitH2: string;
  criminalLabel: string;
  criminalBody: string;
  immLabel: string;
  immBody: string;
  splitNote: string;
  criminalH2: string;
  criminal: Card[];
  immH2: string;
  imm: Card[];
  more: string;
  multiH2: string;
  multiBody: string;
  unknownH2: string;
  unknownBody: string;
  ctaTitle: string;
  ctaBody: string;
  ctaBtn: string;
  faqH2: string;
  faq: { q: string; a: string }[];
  urgentTitle: string;
  urgentBtn: string;
};

// slug "fines" = /<l>/fines (ko 와 같이 신고의무 위반 칸은 범칙금 기준표로 연결)
export const OFFENSES_HUB: Record<HubLocale, OffensesHubText> = {
  en: {
    lead: "Even for the same kind of \"case\", the direction of the immigration review can differ depending on the type and details of the case.",
    lead2: "Criminal offenses and violations of the Immigration Control Act are different in nature, and one person may fall under several types at the same time.",
    whyH2: "The review can differ by case type",
    whyBody: "The immigration review can take a different direction depending on the type of case, its details, whether it was repeated, and the outcome of the disposition. What result will follow depends on the individual case and the review by the office in charge, so it is important to first confirm exactly which type your case falls under.",
    splitH2: "Criminal offenses vs. Immigration Control Act violations",
    criminalLabel: "Criminal offenses",
    criminalBody: "Crimes under the Criminal Act and special acts, such as drunk driving, assault and injury, drugs, sexual offenses, fraud and theft, and voice phishing. They go through criminal proceedings (police, prosecution, court).",
    immLabel: "Immigration Control Act violations",
    immBody: "Violations of stay-related rules, such as unauthorized employment, activities outside your status, overstaying, false documents, and failure to report.",
    splitNote: "The two areas can be reviewed separately, and both can be an issue for the same person at the same time.",
    criminalH2: "Criminal case types",
    criminal: [
      { t: "Drunk driving and traffic cases", d: "How drinking, driving without a license and accidents affect your stay, and how to prepare your explanation.", slug: "dui" },
      { t: "Assault and injury", d: "How to respond depending on the case details, such as a settlement or the victim not wanting punishment.", slug: "assault" },
      { t: "Drug cases", d: "Even a first offense can carry a high risk to your stay, so a careful response is needed.", slug: "drugs" },
      { t: "Sexual offenses", d: "What is reviewed can differ greatly depending on the type of disposition.", slug: "sexual-offense" },
      { t: "Fraud, theft and property crimes", d: "Recovery of the victim's loss, settlement and repetition are reviewed together.", slug: "property-crime" },
      { t: "Voice phishing cases", d: "We check how you became involved and whether the Electronic Financial Transactions Act was violated.", slug: "voice-phishing" },
    ],
    immH2: "Immigration Control Act violation types",
    imm: [
      { t: "Unauthorized employment (activities outside status, change of workplace)", d: "The circumstances of work beyond the scope of your status of stay and how to respond.", slug: "unauthorized-employment" },
      { t: "Illegal stay (overstaying)", d: "How to respond depending on the length of the overstay and whether you leave voluntarily.", slug: "overstay" },
      { t: "False documents and false reports", d: "Covers issues such as forged or altered documents and false invitations.", slug: "false-documents" },
      { t: "Alien registration, place of stay and reporting duty violations", d: "We check whether the reporting duty was met and the circumstances of the violation. You can see the fine standards by violation type.", slug: "fines" },
    ],
    more: "Learn more →",
    multiH2: "One person can fall under several violations",
    multiBody: "A criminal offense and an Immigration Control Act violation can be an issue together — for example, driving without a license while your period of stay has expired, or a criminal case arising while you work outside your status. In that case, how each matter affects the other must be reviewed together.",
    unknownH2: "If you do not know your case type",
    unknownBody: "Checking the name of the charge or disposition written on documents from the police, prosecution or court, an immigration notice, or a disposition letter helps identify the type of case. If it is hard to tell which type it is, you can organize the documents you received and confirm it through a consultation.",
    ctaTitle: "If a criminal case and an immigration violation overlap, they need to be reviewed together.",
    ctaBody: "If you organize the documents you received and consult us, we will help from identifying the case type onward.",
    ctaBtn: "Request a consultation",
    faqH2: "Frequently asked questions",
    faq: [
      { q: "What happens if I have both a criminal case and an immigration violation?", a: "The two matters can affect each other, so it is best to review them together. We organize the disposition and the effect on your stay for each and respond accordingly." },
      { q: "Is a consultation difficult if I do not know the name of the charge?", a: "If you bring the documents you received, we can check them together. Identifying the exact type is the starting point of the response." },
      { q: "If it is my first offense, is there no problem?", a: "Whether it is a first offense is one of the factors reviewed. Depending on the case type, a careful response may be needed even for a first offense." },
      { q: "Are administrative violations handled more lightly than criminal cases?", a: "Not necessarily. Depending on the violation and whether it was repeated, it can lead to a departure order or other measures." },
      { q: "If I have several cases, do I need a separate consultation for each?", a: "It is more efficient to organize the whole situation at once and review it together." },
    ],
    urgentTitle: "If your attendance date or expiry date is close, act quickly.",
    urgentBtn: "Urgent consultation",
  },
  ja: {
    lead: "同じ「事件」でも、種類や内容によって出入国の審査の方向は異なることがあります。",
    lead2: "刑事犯罪と出入国管理法違反は性質が異なり、一人が複数の類型に同時に該当することもあります。",
    whyH2: "事件の種類によって審査が変わることがあります",
    whyBody: "出入国の審査は、事件の種類・内容・繰り返しの有無・処分結果によって方向が変わることがあります。どのような結果になるかは個別の事件と管轄の審査によって異なるため、まず自分の事件がどの類型に当たるかを正確に確認することが重要です。",
    splitH2: "刑事犯罪と出入国管理法違反の区別",
    criminalLabel: "刑事犯罪",
    criminalBody: "飲酒運転、暴行・傷害、薬物、性犯罪、詐欺・窃盗、ボイスフィッシングなど、刑法・特別法による犯罪で、刑事手続（警察・検察・裁判所）を経ます。",
    immLabel: "出入国管理法違反",
    immBody: "不法就労、資格外活動、在留期間超過、虚偽書類、届出義務違反など、在留に関する規定の違反です。",
    splitNote: "二つの領域は別々に審査されることがあり、一人に同時に問題となることもあります。",
    criminalH2: "刑事事件の類型",
    criminal: [
      { t: "飲酒運転と交通事件", d: "飲酒・無免許・事故の有無による在留への影響と、説明の準備をご案内します。", slug: "dui" },
      { t: "暴行・傷害", d: "示談・処罰不願の有無など、事件の内容に応じた対応をご案内します。", slug: "assault" },
      { t: "薬物事件", d: "初犯でも在留上のリスクが大きいことがあり、慎重な対応が必要です。", slug: "drugs" },
      { t: "性犯罪", d: "処分の種類によって審査される事項が大きく異なることがあります。", slug: "sexual-offense" },
      { t: "詐欺・窃盗・財産犯罪", d: "被害回復・示談・繰り返しの有無があわせて審査されます。", slug: "property-crime" },
      { t: "ボイスフィッシング関連事件", d: "関与した経緯と電子金融取引法違反の有無を確認します。", slug: "voice-phishing" },
    ],
    immH2: "出入国管理法違反の類型",
    imm: [
      { t: "不法就労（資格外活動・勤務先変更）", d: "在留資格の範囲を超えた就労の経緯と対応をご案内します。", slug: "unauthorized-employment" },
      { t: "不法滞在（在留期間超過）", d: "超過期間と自主出国の有無に応じた対応をご案内します。", slug: "overstay" },
      { t: "虚偽書類・虚偽申告", d: "偽造・変造書類、虚偽招へいなどの問題を扱います。", slug: "false-documents" },
      { t: "外国人登録・滞在地・届出義務違反", d: "届出義務の履行の有無と違反の経緯を確認します。違反類型別の犯則金基準をご覧いただけます。", slug: "fines" },
    ],
    more: "詳しく見る →",
    multiH2: "一人が複数の違反に該当することがあります",
    multiBody: "在留期間が過ぎた状態で無免許運転をした場合や、資格外就労中に刑事事件が起きた場合のように、刑事犯罪と出入国管理法違反が一緒に問題になることがあります。この場合は、それぞれの事案が互いにどう影響するかをあわせて審査する必要があります。",
    unknownH2: "自分の事件の類型がわからないとき",
    unknownBody: "警察・検察・裁判所から受け取った書類、出入国の通知書、処分書に記載された罪名や処分名を確認すると、事件の類型を把握する手がかりになります。どの類型か判断が難しい場合は、受け取った書類を整理してご相談いただければ確認できます。",
    ctaTitle: "刑事事件と出入国違反が重なっている場合は、あわせて審査する必要があります。",
    ctaBody: "受け取った書類を整理してご相談いただければ、類型の把握から一緒にお手伝いします。",
    ctaBtn: "相談を申し込む",
    faqH2: "よくある質問",
    faq: [
      { q: "刑事事件と出入国違反が両方あるとどうなりますか？", a: "二つの事案が互いに影響することがあるため、あわせて検討するのがよいでしょう。それぞれの処分と在留への影響を整理して対応します。" },
      { q: "罪名がわからないと相談は難しいですか？", a: "受け取った書類をお持ちいただければ、一緒に確認できます。正確な類型の把握が対応の出発点です。" },
      { q: "初犯なら問題ありませんか？", a: "初犯かどうかは審査要素の一つです。事件の類型によっては、初犯でも慎重な対応が必要なことがあります。" },
      { q: "行政上の違反は刑事事件より軽く扱われますか？", a: "必ずしもそうではありません。違反の内容や繰り返しの有無によっては、出国命令などにつながることがあります。" },
      { q: "事件が複数ある場合、それぞれ相談する必要がありますか？", a: "一度に全体の状況を整理して、あわせて検討するのが効率的です。" },
    ],
    urgentTitle: "出頭日・満了日が迫っている場合はお急ぎください。",
    urgentBtn: "緊急相談",
  },
  zh: {
    lead: "即使同样是“案件”，出入境的审查方向也可能因案件类型和内容而不同。",
    lead2: "刑事犯罪与违反《出入境管理法》性质不同，一个人也可能同时属于多种类型。",
    whyH2: "审查可能因案件类型而不同",
    whyBody: "出入境的审查可能因案件的类型、内容、是否反复以及处分结果而有不同方向。具体结果取决于个别案件和管辖机关的审查，因此首先准确确认自己的案件属于哪种类型非常重要。",
    splitH2: "刑事犯罪与违反《出入境管理法》的区别",
    criminalLabel: "刑事犯罪",
    criminalBody: "酒驾、暴行·伤害、毒品、性犯罪、诈骗·盗窃、电话诈骗等依据刑法·特别法的犯罪，需经过刑事程序（警察·检察院·法院）。",
    immLabel: "违反《出入境管理法》",
    immBody: "非法就业、资格外活动、超期滞留、虚假材料、违反申报义务等与居留有关的规定违反。",
    splitNote: "两个领域可能被分别审查，也可能同时对同一个人产生问题。",
    criminalH2: "刑事案件类型",
    criminal: [
      { t: "酒驾与交通案件", d: "介绍饮酒·无证驾驶·是否发生事故对居留的影响以及说明材料的准备。", slug: "dui" },
      { t: "暴行·伤害", d: "根据是否和解、被害人是否不愿处罚等案件内容介绍应对方法。", slug: "assault" },
      { t: "毒品案件", d: "即使是初犯，居留方面的风险也可能很大，需要谨慎应对。", slug: "drugs" },
      { t: "性犯罪", d: "审查事项可能因处分类型而有很大差异。", slug: "sexual-offense" },
      { t: "诈骗·盗窃·财产犯罪", d: "被害恢复、和解及是否反复会被一并审查。", slug: "property-crime" },
      { t: "电话诈骗相关案件", d: "确认参与经过以及是否违反《电子金融交易法》。", slug: "voice-phishing" },
    ],
    immH2: "违反《出入境管理法》的类型",
    imm: [
      { t: "非法就业（资格外活动·变更工作单位）", d: "介绍超出居留资格范围就业的经过及应对方法。", slug: "unauthorized-employment" },
      { t: "非法滞留（超期滞留）", d: "根据超期时间和是否自愿出境介绍应对方法。", slug: "overstay" },
      { t: "虚假材料·虚假申报", d: "涉及伪造·变造材料、虚假邀请等问题。", slug: "false-documents" },
      { t: "违反外国人登录·居留地·申报义务", d: "确认是否履行申报义务及违反经过。可查看各违规类型的罚款标准。", slug: "fines" },
    ],
    more: "查看详情 →",
    multiH2: "一个人可能同时涉及多项违规",
    multiBody: "例如在居留期限已过的状态下无证驾驶，或在资格外就业期间发生刑事案件等，刑事犯罪与违反《出入境管理法》可能同时成为问题。此时需要一并审查各事项之间如何相互影响。",
    unknownH2: "不清楚自己的案件类型时",
    unknownBody: "确认从警察、检察院、法院收到的文件以及出入境通知书、处分书上记载的罪名或处分名称，有助于判断案件类型。如果难以判断属于哪种类型，可以整理收到的文件，通过咨询进行确认。",
    ctaTitle: "刑事案件与出入境违规重叠时，需要一并审查。",
    ctaBody: "整理收到的文件后咨询，我们将从判断类型开始一起协助。",
    ctaBtn: "申请咨询",
    faqH2: "常见问题",
    faq: [
      { q: "同时有刑事案件和出入境违规会怎样？", a: "两件事可能相互影响，最好一并审查。我们会整理各自的处分及对居留的影响并进行应对。" },
      { q: "不知道罪名的话很难咨询吗？", a: "带上收到的文件，我们可以一起确认。准确判断类型是应对的出发点。" },
      { q: "初犯就没有问题吗？", a: "是否初犯是审查因素之一。根据案件类型，即使是初犯也可能需要谨慎应对。" },
      { q: "行政违规会比刑事案件处理得轻吗？", a: "不一定。根据违规内容和是否反复，也可能导致出国命令等结果。" },
      { q: "有多个案件需要分别咨询吗？", a: "一次整理整体情况并一并审查更有效率。" },
    ],
    urgentTitle: "出席日期或到期日临近时，请尽快处理。",
    urgentBtn: "紧急咨询",
  },
  vi: {
    lead: "Cùng là một \"vụ việc\" nhưng hướng xem xét của cơ quan xuất nhập cảnh có thể khác nhau tùy theo loại và nội dung vụ việc.",
    lead2: "Tội phạm hình sự và vi phạm Luật Quản lý Xuất nhập cảnh có tính chất khác nhau, và một người có thể cùng lúc thuộc nhiều loại.",
    whyH2: "Việc xem xét có thể khác nhau tùy loại vụ việc",
    whyBody: "Việc xem xét của cơ quan xuất nhập cảnh có thể đi theo hướng khác nhau tùy theo loại vụ việc, nội dung, có tái phạm hay không và kết quả xử lý. Kết quả cụ thể phụ thuộc vào từng vụ việc và việc xem xét của cơ quan có thẩm quyền, vì vậy điều quan trọng trước tiên là xác định chính xác vụ việc của bạn thuộc loại nào.",
    splitH2: "Phân biệt tội phạm hình sự và vi phạm Luật Quản lý Xuất nhập cảnh",
    criminalLabel: "Tội phạm hình sự",
    criminalBody: "Là các tội theo Bộ luật Hình sự và luật đặc biệt như lái xe khi say rượu, bạo hành·gây thương tích, ma túy, tội phạm tình dục, lừa đảo·trộm cắp, lừa đảo qua điện thoại (voice phishing), và phải qua thủ tục tố tụng hình sự (cảnh sát·viện kiểm sát·tòa án).",
    immLabel: "Vi phạm Luật Quản lý Xuất nhập cảnh",
    immBody: "Là vi phạm các quy định liên quan đến cư trú như làm việc trái phép, hoạt động ngoài tư cách lưu trú, ở quá hạn, giấy tờ giả, vi phạm nghĩa vụ khai báo.",
    splitNote: "Hai lĩnh vực này có thể được xem xét riêng, và cũng có thể cùng lúc trở thành vấn đề đối với một người.",
    criminalH2: "Các loại vụ án hình sự",
    criminal: [
      { t: "Lái xe khi say rượu và vụ việc giao thông", d: "Hướng dẫn ảnh hưởng đến việc cư trú tùy theo việc uống rượu, không có bằng lái, có tai nạn hay không, và cách chuẩn bị giải trình.", slug: "dui" },
      { t: "Bạo hành·gây thương tích", d: "Hướng dẫn cách ứng phó tùy nội dung vụ việc như có hòa giải hay người bị hại không muốn xử phạt.", slug: "assault" },
      { t: "Vụ án ma túy", d: "Dù là lần đầu vi phạm, rủi ro đối với việc cư trú vẫn có thể lớn nên cần ứng phó thận trọng.", slug: "drugs" },
      { t: "Tội phạm tình dục", d: "Các nội dung được xem xét có thể khác nhau rất nhiều tùy loại xử lý.", slug: "sexual-offense" },
      { t: "Lừa đảo·trộm cắp·tội phạm tài sản", d: "Việc khắc phục thiệt hại, hòa giải và có tái phạm hay không sẽ được xem xét cùng nhau.", slug: "property-crime" },
      { t: "Vụ việc liên quan đến lừa đảo qua điện thoại", d: "Kiểm tra quá trình liên quan và có vi phạm Luật Giao dịch Tài chính Điện tử hay không.", slug: "voice-phishing" },
    ],
    immH2: "Các loại vi phạm Luật Quản lý Xuất nhập cảnh",
    imm: [
      { t: "Làm việc trái phép (hoạt động ngoài tư cách·đổi nơi làm việc)", d: "Hướng dẫn hoàn cảnh làm việc vượt quá phạm vi tư cách lưu trú và cách ứng phó.", slug: "unauthorized-employment" },
      { t: "Cư trú bất hợp pháp (ở quá hạn)", d: "Hướng dẫn cách ứng phó tùy thời gian quá hạn và việc có tự nguyện xuất cảnh hay không.", slug: "overstay" },
      { t: "Giấy tờ giả·khai báo gian dối", d: "Đề cập các vấn đề như giấy tờ giả mạo·sửa đổi, mời gian dối.", slug: "false-documents" },
      { t: "Vi phạm đăng ký người nước ngoài·nơi cư trú·nghĩa vụ khai báo", d: "Kiểm tra việc thực hiện nghĩa vụ khai báo và hoàn cảnh vi phạm. Bạn có thể xem mức phạt theo từng loại vi phạm.", slug: "fines" },
    ],
    more: "Xem chi tiết →",
    multiH2: "Một người có thể thuộc nhiều loại vi phạm",
    multiBody: "Tội phạm hình sự và vi phạm Luật Quản lý Xuất nhập cảnh có thể cùng trở thành vấn đề, ví dụ lái xe không bằng lái khi đã hết thời hạn lưu trú, hoặc phát sinh vụ án hình sự trong khi làm việc ngoài tư cách lưu trú. Khi đó cần xem xét cùng lúc các vụ việc ảnh hưởng lẫn nhau như thế nào.",
    unknownH2: "Khi không biết vụ việc của mình thuộc loại nào",
    unknownBody: "Kiểm tra tên tội danh hoặc tên hình thức xử lý ghi trên giấy tờ nhận từ cảnh sát·viện kiểm sát·tòa án, giấy thông báo của cơ quan xuất nhập cảnh hoặc quyết định xử lý sẽ giúp xác định loại vụ việc. Nếu khó xác định, bạn có thể sắp xếp các giấy tờ đã nhận và xác nhận qua tư vấn.",
    ctaTitle: "Nếu vụ án hình sự và vi phạm xuất nhập cảnh chồng chéo, cần được xem xét cùng nhau.",
    ctaBody: "Hãy sắp xếp các giấy tờ đã nhận và liên hệ tư vấn, chúng tôi sẽ hỗ trợ từ bước xác định loại vụ việc.",
    ctaBtn: "Đăng ký tư vấn",
    faqH2: "Câu hỏi thường gặp",
    faq: [
      { q: "Nếu có cả vụ án hình sự và vi phạm xuất nhập cảnh thì sao?", a: "Hai vụ việc có thể ảnh hưởng lẫn nhau nên tốt nhất là xem xét cùng nhau. Chúng tôi sắp xếp hình thức xử lý và ảnh hưởng đến việc cư trú của từng vụ việc để ứng phó." },
      { q: "Không biết tội danh thì có khó tư vấn không?", a: "Nếu bạn mang theo giấy tờ đã nhận, chúng ta có thể cùng kiểm tra. Xác định chính xác loại vụ việc là điểm khởi đầu của việc ứng phó." },
      { q: "Nếu là lần đầu vi phạm thì không có vấn đề gì phải không?", a: "Việc có phải lần đầu vi phạm hay không là một trong các yếu tố được xem xét. Tùy loại vụ việc, dù là lần đầu vẫn có thể cần ứng phó thận trọng." },
      { q: "Vi phạm hành chính có được xử lý nhẹ hơn vụ án hình sự không?", a: "Không hẳn. Tùy nội dung vi phạm và có tái phạm hay không, có thể dẫn đến lệnh xuất cảnh hoặc các biện pháp khác." },
      { q: "Nếu có nhiều vụ việc thì phải tư vấn riêng từng vụ không?", a: "Sắp xếp toàn bộ tình hình một lần và xem xét cùng nhau sẽ hiệu quả hơn." },
    ],
    urgentTitle: "Nếu ngày trình diện hoặc ngày hết hạn đã gần, hãy khẩn trương.",
    urgentBtn: "Tư vấn khẩn cấp",
  },
};

// /<l>/immigration-offense-review — zh 단락(R2 2026-10-03, ko·zh 홈 단계·FAQ 의 라이브 사실)과 같은 내용.
export const REVIEW_PREP: Record<Exclude<HubLocale, "zh">, { h2: string; before: string; link: string; after: string }> = {
  en: {
    h2: "What to prepare after receiving an immigration review notice in Korea",
    before: "After you receive an attendance notice from the immigration office, first check the attendance date on the notice; the date in the notice takes priority. Before attending, it is recommended to organize: your current status of stay, passport and residence card; documents from the police, prosecution or court and the disposition details; materials showing your living base in Korea (family relations, job, tax and stay records); and explanatory materials such as a statement, a letter of explanation or a letter of apology. For a detailed list, see the ",
    link: "documents page",
    after: "; the actual outcome depends on the review by the immigration office in charge.",
  },
  ja: {
    h2: "韓国の出入国審査の通知を受け取ったら何を準備すべきか",
    before: "出入国の出頭通知を受け取ったら、まず通知書に記載された出頭日を確認してください。通知された日程が優先されます。出頭前に整理しておくとよいもの：現在の在留資格、パスポートと外国人登録証、警察・検察・裁判所の書類と処分内容、韓国での生活基盤を説明できる資料（家族関係・職業・納税・在留記録）、そして陳述書・理由書・反省文などの説明資料です。具体的なリストは",
    link: "準備書類のページ",
    after: "をご覧ください。実際の処理結果は管轄の出入国機関の審査によって決まります。",
  },
  vi: {
    h2: "Cần chuẩn bị gì khi nhận được thông báo xem xét của cơ quan xuất nhập cảnh Hàn Quốc",
    before: "Sau khi nhận được thông báo trình diện của cơ quan xuất nhập cảnh, trước tiên hãy kiểm tra ngày trình diện ghi trên thông báo; lịch trong thông báo được ưu tiên. Trước khi trình diện, nên sắp xếp: tư cách lưu trú hiện tại, hộ chiếu và thẻ người nước ngoài; giấy tờ của cảnh sát·viện kiểm sát·tòa án và nội dung xử lý; tài liệu chứng minh nền tảng cuộc sống tại Hàn Quốc (quan hệ gia đình, nghề nghiệp, nộp thuế và hồ sơ cư trú); và các tài liệu giải trình như bản tường trình, bản giải thích lý do, bản kiểm điểm. Danh sách cụ thể xem tại ",
    link: "trang giấy tờ cần chuẩn bị",
    after: "; kết quả xử lý thực tế phụ thuộc vào việc xem xét của cơ quan xuất nhập cảnh có thẩm quyền.",
  },
};

// 카드 사진(OFFENSES_CARD_PHOTOS, ko 와 같은 사진) 대체 텍스트 — 로캘별. 키 = 카드 slug.
export const OFFENSES_CARD_ALT: Record<HubLocale, Record<string, string>> = {
  en: {
    dui: "A drunk-driving checkpoint at night",
    assault: "A clenched fist",
    drugs: "A syringe, pills and white powder",
    "sexual-offense": "A woman holding out her hand to stop someone",
    "property-crime": "Handcuffed hands holding a bundle of banknotes",
    "voice-phishing": "An elderly man answering a phone call with a worried look",
    "unauthorized-employment": "Workers next to a forklift in a warehouse",
    overstay: "A hand circling a date on a calendar",
    "false-documents": "A person signing documents at a desk",
    fines: "A person filling out a report form next to parcels",
  },
  ja: {
    dui: "夜間の飲酒運転取締りの現場",
    assault: "握りしめた拳",
    drugs: "注射器と錠剤、白い粉",
    "sexual-offense": "手を差し出して制止する女性",
    "property-crime": "手錠をかけられた手に握られた札束",
    "voice-phishing": "不安そうな表情で電話に出る高齢者",
    "unauthorized-employment": "物流倉庫のフォークリフトのそばで働く作業員",
    overstay: "カレンダーの日付に丸をつける手",
    "false-documents": "机で書類に署名する人",
    fines: "宅配の箱のそばで届出書類を書く人",
  },
  zh: {
    dui: "夜间酒驾检查现场",
    assault: "紧握的拳头",
    drugs: "注射器、药片和白色粉末",
    "sexual-offense": "伸手阻挡的女性",
    "property-crime": "戴着手铐的手中握着一叠钞票",
    "voice-phishing": "神情担忧接听电话的老人",
    "unauthorized-employment": "物流仓库叉车旁的工人",
    overstay: "在日历日期上画圈的手",
    "false-documents": "在桌前签署文件的人",
    fines: "在快递箱旁填写申报表的人",
  },
  vi: {
    dui: "Trạm kiểm tra nồng độ cồn ban đêm",
    assault: "Bàn tay nắm chặt",
    drugs: "Ống tiêm, thuốc viên và bột trắng",
    "sexual-offense": "Người phụ nữ đưa tay ra ngăn lại",
    "property-crime": "Bàn tay bị còng cầm một xấp tiền",
    "voice-phishing": "Người cao tuổi nghe điện thoại với vẻ lo lắng",
    "unauthorized-employment": "Công nhân bên cạnh xe nâng trong kho hàng",
    overstay: "Bàn tay khoanh tròn một ngày trên lịch",
    "false-documents": "Người ký giấy tờ tại bàn làm việc",
    fines: "Người điền tờ khai bên cạnh các thùng hàng",
  },
};
