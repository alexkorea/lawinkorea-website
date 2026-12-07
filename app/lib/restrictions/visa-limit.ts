/**
 * LAW-PAGES-1207 (보스 10266·10268) — 사증발급인정서 발급 제한 기준.
 * 원본: 보스 전달 '사증발급인정서 발급 등 허가제한 기준'(2019.3.5 문서, ~/law_inbox_1207/visa_limit.txt) 7항목.
 * 화면 기준은 현행 출입국관리법 시행규칙 제17조의3 제2항·제3항(MST 291289, 시행 2026-10-23)으로 맞췄다.
 * 원본과 다른 곳(대조표 ~/DONE_LAW-PAGES-1207.md):
 *  - 집행유예 확정일 기산 추가(제1·3·4·7호 나목), 제26조(허위서류)는 현행 제1·2호 목록에 없음 → 뺌
 *  - 법무부장관의 3년·1년 미만 단축 단서, 제8호(준하는 사유), 제3항 E-9·E-10 5년 체류 → 추가
 *  - 체류자격 외 활동·근무처 변경·추가 제한은 법령 조문이 아니라 심사 실무(고용주 심사) → '실무' 로 표현
 * 화면에는 조문 번호·출처·확인일을 쓰지 않는다(NOCITE-ALL-4).
 */
import type { RFaq, RSection, T } from "./types";

export const VL_SLUG = "/visa-issuance-restrictions";

/** 원본 문서 항목 → 게시 항목 대응(scripts/verify-restrictions.mjs·DONE 표) */
export const VL_SOURCE_MAP: Record<string, string[]> = {
  "1-가": ["permit-cvi"],
  "1-나": ["permit-extra"],
  "1-다": ["permit-work"],
  "1-※": ["permit-extra", "permit-work"],
  "2-①": ["imm-prison", "imm-suspended", "imm-fine-high"],
  "2-②": ["imm-fine-low"],
  "2-③": ["vice"],
  "2-④": ["sexual"],
  "2-⑤": ["labor"],
  "2-⑥": ["overstay-invitees"],
  "2-⑦": ["report-duty"],
};

const IMM_ACTS: T = {
  ko: "허위 초청·거짓 사증 신청, 불법 출입국을 위한 선박·서류 제공이나 불법 입국자 은닉, 취업할 수 없는 외국인 고용·고용 알선·지배하에 두기, 근무처 변경·추가 허가 없는 외국인 고용·알선, 외국인의 여권·외국인등록증을 채무 담보로 받기",
  en: "a false invitation or false visa application, providing vessels or documents for illegal entry/exit or hiding illegal entrants, employing, brokering or controlling foreigners not permitted to work, employing or brokering foreigners without workplace change/addition permission, or taking a foreigner's passport or residence card as security for a debt",
  ja: "虚偽招へい・虚偽の査証申請、不法出入国のための船舶・書類の提供や不法入国者の隠匿、就労できない外国人の雇用・あっせん・支配下に置く行為、勤務先変更・追加許可のない外国人の雇用・あっせん、外国人の旅券・外国人登録証を債務の担保として受け取る行為",
  zh: "虚假邀请·虚假申请签证、为非法出入境提供船舶·证件或藏匿非法入境者、雇用·介绍·控制无就业资格的外国人、雇用·介绍未获工作单位变更·追加许可的外国人、收取外国人护照·外国人登记证作为债务担保",
  vi: "mời giả mạo hoặc khai gian khi xin thị thực, cung cấp tàu thuyền hay giấy tờ cho xuất nhập cảnh trái phép hoặc che giấu người nhập cảnh trái phép, thuê, môi giới hoặc khống chế người nước ngoài không được phép làm việc, thuê hoặc môi giới người chưa được phép thay đổi/bổ sung nơi làm việc, giữ hộ chiếu hay thẻ người nước ngoài làm vật bảo đảm nợ",
};

export const VL_SECTIONS: RSection[] = [
  {
    id: "permits",
    tone: "info",
    layout: "stack",
    title: {
      ko: "제한되는 허가 3가지",
      en: "Three permits that can be restricted",
      ja: "制限される許可は3種類",
      zh: "受限制的三种许可",
      vi: "Ba loại giấy phép có thể bị hạn chế",
    },
    items: [
      {
        id: "permit-cvi",
        src: "1-가",
        badge: { ko: "사증발급인정서", en: "Visa Issuance Certificate", ja: "査証発給認定書", zh: "签证发放认定书", vi: "Giấy chứng nhận cấp thị thực" },
        text: {
          ko: "초청자(또는 파견 외국인을 쓰는 사용사업주)가 아래 기준에 해당하면, 그 사람이 초청하는 외국인에게 사증발급인정서를 발급하지 않을 수 있습니다.",
          en: "If the inviter (or a user company receiving dispatched foreign workers) falls under the criteria below, the Certificate for Confirmation of Visa Issuance for the foreigner they invite may be refused.",
          ja: "招へい者（派遣外国人を使用する使用事業主を含む）が下の基準に当たると、その人が招へいする外国人の査証発給認定書が発給されないことがあります。",
          zh: "邀请人（或使用派遣外国人的用工单位）符合下列标准时，其邀请的外国人可能无法获发签证发放认定书。",
          vi: "Nếu người mời (hoặc doanh nghiệp sử dụng lao động nước ngoài phái cử) thuộc các tiêu chí dưới đây, người nước ngoài do họ mời có thể không được cấp Giấy chứng nhận cấp thị thực.",
        },
      },
      {
        id: "permit-extra",
        src: "1-나",
        badge: { ko: "체류자격 외 활동허가", en: "Extra-status activity permit", ja: "資格外活動許可", zh: "滞留资格外活动许可", vi: "Giấy phép hoạt động ngoài tư cách lưu trú" },
        text: {
          ko: "유학생 시간제 취업(아르바이트)을 포함합니다. 제한 대상인 고용주가 외국인과 고용계약을 맺는 당사자이면, 심사 실무에서 같은 기준으로 허가가 제한될 수 있습니다.",
          en: "This includes part-time work by international students. Where a restricted employer is the party to the foreigner's employment contract, the permit may be restricted on the same criteria in practice.",
          ja: "留学生の時間制就労（アルバイト）も含みます。制限対象の雇用主が外国人との雇用契約の当事者である場合、審査の実務で同じ基準により許可が制限されることがあります。",
          zh: "包括留学生的兼职打工。受限制的雇主若是与外国人签订雇佣合同的一方，审查实务中可能按同一标准限制许可。",
          vi: "Bao gồm làm thêm bán thời gian của du học sinh. Nếu chủ sử dụng bị hạn chế là bên ký hợp đồng lao động với người nước ngoài, trên thực tế giấy phép có thể bị hạn chế theo cùng tiêu chí.",
        },
      },
      {
        id: "permit-work",
        src: "1-다",
        badge: { ko: "근무처 변경·추가 허가", en: "Workplace change/addition permit", ja: "勤務先変更・追加許可", zh: "工作单位变更·追加许可", vi: "Giấy phép thay đổi, bổ sung nơi làm việc" },
        text: {
          ko: "외국인이 새 근무처로 옮기거나 근무처를 더할 때 받는 허가입니다. 새 고용주가 제한 대상이고 고용계약의 당사자이면, 심사 실무에서 같은 기준으로 허가가 제한될 수 있습니다.",
          en: "This is the permit a foreigner needs to move to or add a workplace. If the new employer is restricted and is the party to the employment contract, the permit may be restricted on the same criteria in practice.",
          ja: "外国人が勤務先を変える・追加するときに受ける許可です。新しい雇用主が制限対象で雇用契約の当事者であれば、審査の実務で同じ基準により許可が制限されることがあります。",
          zh: "外国人更换或增加工作单位时需取得的许可。新雇主若属限制对象且为雇佣合同的一方，审查实务中可能按同一标准限制许可。",
          vi: "Là giấy phép người nước ngoài cần khi chuyển hoặc thêm nơi làm việc. Nếu chủ sử dụng mới thuộc diện hạn chế và là bên ký hợp đồng lao động, trên thực tế giấy phép có thể bị hạn chế theo cùng tiêu chí.",
        },
      },
    ],
  },
  {
    id: "immigration-act",
    tone: "high",
    title: {
      ko: "출입국관리법 위반 초청자·고용주",
      en: "Inviters and employers who violated the Immigration Act",
      ja: "出入国管理法に違反した招へい者・雇用主",
      zh: "违反《出入境管理法》的邀请人·雇主",
      vi: "Người mời, chủ sử dụng vi phạm Luật Quản lý xuất nhập cảnh",
    },
    intro: {
      ko: `해당 위반: ${IMM_ACTS.ko}.`,
      en: `Violations covered: ${IMM_ACTS.en}.`,
      ja: `対象となる違反：${IMM_ACTS.ja}。`,
      zh: `适用的违法行为：${IMM_ACTS.zh}。`,
      vi: `Các vi phạm áp dụng: ${IMM_ACTS.vi}.`,
    },
    items: [
      {
        id: "imm-prison",
        src: "2-①",
        badge: { ko: "3년", en: "3 years", ja: "3年", zh: "3年", vi: "3 năm" },
        text: {
          ko: "위 위반으로 금고 이상의 실형을 선고받은 경우",
          en: "Sentenced to actual imprisonment (with or without labour) for one of the violations above",
          ja: "上記の違反で禁錮以上の実刑を言い渡された場合",
          zh: "因上述违法被判处禁锢以上实刑",
          vi: "Bị tuyên án tù giam (từ mức tù không lao động trở lên) vì một trong các vi phạm trên",
        },
        when: {
          ko: "형 집행이 끝나거나 면제된 날부터 · 법무부장관이 정상을 고려해 3년보다 짧게 정할 수 있음",
          en: "From the day the sentence is completed or remitted · the Minister of Justice may set a period shorter than 3 years",
          ja: "刑の執行が終わった日または免除された日から · 法務部長官は情状を考慮して3年より短くできる",
          zh: "自刑罚执行完毕或免除之日起 · 法务部长官可酌情定为少于3年",
          vi: "Tính từ ngày chấp hành xong hoặc được miễn chấp hành án · Bộ trưởng Tư pháp có thể quy định ngắn hơn 3 năm",
        },
      },
      {
        id: "imm-suspended",
        src: "2-①(현행 추가)",
        badge: { ko: "3년", en: "3 years", ja: "3年", zh: "3年", vi: "3 năm" },
        text: {
          ko: "위 위반으로 금고 이상의 형에 집행유예를 선고받은 경우",
          en: "Given a suspended sentence of imprisonment for one of the violations above",
          ja: "上記の違反で禁錮以上の刑の執行猶予を言い渡された場合",
          zh: "因上述违法被判处禁锢以上刑罚并宣告缓刑",
          vi: "Bị tuyên án tù (từ mức tù không lao động trở lên) nhưng cho hưởng án treo vì một trong các vi phạm trên",
        },
        when: {
          ko: "판결이 확정된 날부터 · 3년보다 짧게 정해질 수 있음",
          en: "From the day the judgment becomes final · may be set shorter than 3 years",
          ja: "判決が確定した日から · 3年より短くなることがある",
          zh: "自判决确定之日起 · 可能定为少于3年",
          vi: "Tính từ ngày bản án có hiệu lực · có thể được quy định ngắn hơn 3 năm",
        },
      },
      {
        id: "imm-fine-high",
        src: "2-①",
        badge: { ko: "3년", en: "3 years", ja: "3年", zh: "3年", vi: "3 năm" },
        text: {
          ko: "위 위반으로 500만원 이상의 벌금형을 받거나 500만원 이상의 범칙금 통고처분을 받은 경우",
          en: "Fined KRW 5 million or more by a court, or given an immigration fine notice of KRW 5 million or more, for one of the violations above",
          ja: "上記の違反で500万ウォン以上の罰金刑、または500万ウォン以上の犯則金の通告処分を受けた場合",
          zh: "因上述违法被判处500万韩元以上罚金，或被通告处分500万韩元以上犯则金",
          vi: "Bị tòa phạt tiền từ 5 triệu won trở lên hoặc bị thông báo xử phạt vi phạm xuất nhập cảnh từ 5 triệu won trở lên vì một trong các vi phạm trên",
        },
        when: {
          ko: "벌금 또는 범칙금을 낸 날부터 · 3년보다 짧게 정해질 수 있음",
          en: "From the day the fine is paid · may be set shorter than 3 years",
          ja: "罰金または犯則金を納付した日から · 3年より短くなることがある",
          zh: "自缴纳罚金或犯则金之日起 · 可能定为少于3年",
          vi: "Tính từ ngày nộp tiền phạt · có thể được quy định ngắn hơn 3 năm",
        },
      },
      {
        id: "imm-fine-low",
        src: "2-②",
        badge: { ko: "1년", en: "1 year", ja: "1年", zh: "1年", vi: "1 năm" },
        text: {
          ko: "위 위반으로 500만원 미만의 벌금형 또는 범칙금 통고처분을 받은 경우",
          en: "Fined less than KRW 5 million (court fine or immigration fine notice) for one of the violations above",
          ja: "上記の違反で500万ウォン未満の罰金刑または犯則金の通告処分を受けた場合",
          zh: "因上述违法被判处或通告处分未满500万韩元的罚金或犯则金",
          vi: "Bị phạt dưới 5 triệu won (tiền phạt của tòa hoặc thông báo xử phạt) vì một trong các vi phạm trên",
        },
        when: {
          ko: "벌금 또는 범칙금을 낸 날부터 · 법무부장관이 1년보다 짧게 정할 수 있음",
          en: "From the day the fine is paid · the Minister of Justice may set a period shorter than 1 year",
          ja: "罰金または犯則金を納付した日から · 法務部長官は1年より短くできる",
          zh: "自缴纳罚金或犯则金之日起 · 法务部长官可定为少于1年",
          vi: "Tính từ ngày nộp tiền phạt · Bộ trưởng Tư pháp có thể quy định ngắn hơn 1 năm",
        },
      },
    ],
  },
  {
    id: "other-laws",
    tone: "high",
    title: {
      ko: "다른 법률 위반(성매매·사행행위·마약·근로기준·성폭력)",
      en: "Violations of other laws (sex trade, gambling, drugs, labour standards, sexual violence)",
      ja: "他の法律の違反（性売買・射幸行為・薬物・労働基準・性暴力）",
      zh: "违反其他法律（性交易·射幸行为·毒品·劳动基准·性暴力）",
      vi: "Vi phạm luật khác (mại dâm, cờ bạc, ma túy, tiêu chuẩn lao động, bạo lực tình dục)",
    },
    items: [
      {
        id: "vice",
        src: "2-③",
        badge: { ko: "3년", en: "3 years", ja: "3年", zh: "3年", vi: "3 năm" },
        text: {
          ko: "성매매알선 등 처벌법, 사행행위 규제법, 마약류 관리법 등을 위반해 금고 이상의 실형 또는 집행유예를 선고받은 경우",
          en: "Sentenced to imprisonment, actual or suspended, for violating the Act on the Punishment of Arranging Commercial Sex Acts, the Speculative Acts Regulation Act, the Narcotics Control Act or similar laws",
          ja: "性売買あっせん等処罰法、射幸行為規制法、麻薬類管理法などに違反し、禁錮以上の実刑または執行猶予を言い渡された場合",
          zh: "违反《性交易介绍等行为处罚法》《射幸行为规制法》《毒品类管理法》等，被判处禁锢以上实刑或缓刑",
          vi: "Bị tuyên án tù (giam hoặc án treo) do vi phạm Luật xử phạt môi giới mại dâm, Luật quản lý hoạt động cờ bạc, Luật quản lý ma túy hoặc các luật tương tự",
        },
        when: {
          ko: "실형은 집행이 끝나거나 면제된 날부터, 집행유예는 판결 확정일부터",
          en: "Actual sentence: from completion or remission · suspended sentence: from the day the judgment becomes final",
          ja: "実刑は執行終了・免除の日から、執行猶予は判決確定の日から",
          zh: "实刑自执行完毕或免除之日起，缓刑自判决确定之日起",
          vi: "Án tù giam: từ ngày chấp hành xong hoặc được miễn · án treo: từ ngày bản án có hiệu lực",
        },
      },
      {
        id: "labor",
        src: "2-⑤",
        badge: { ko: "3년", en: "3 years", ja: "3年", zh: "3年", vi: "3 năm" },
        text: {
          ko: "근로기준법을 위반해(예: 외국인 근로자 임금 체불·강제근로) 금고 이상의 형 또는 집행유예를 선고받은 경우",
          en: "Sentenced to imprisonment, actual or suspended, for violating the Labor Standards Act (e.g. unpaid wages or forced labour of foreign workers)",
          ja: "労働基準法に違反し（例：外国人労働者の賃金未払い・強制労働）、禁錮以上の刑または執行猶予を言い渡された場合",
          zh: "违反《劳动基准法》（例：拖欠外国劳动者工资·强迫劳动），被判处禁锢以上刑罚或缓刑",
          vi: "Bị tuyên án tù (giam hoặc án treo) do vi phạm Luật Tiêu chuẩn lao động (ví dụ: nợ lương, cưỡng bức lao động người nước ngoài)",
        },
        when: {
          ko: "형 집행이 끝나거나 면제된 날, 또는 집행유예 판결 확정일부터",
          en: "From completion or remission of the sentence, or from the day a suspended sentence becomes final",
          ja: "刑の執行終了・免除の日、または執行猶予判決の確定日から",
          zh: "自刑罚执行完毕或免除之日，或缓刑判决确定之日起",
          vi: "Từ ngày chấp hành xong hoặc được miễn, hoặc từ ngày bản án treo có hiệu lực",
        },
      },
      {
        id: "sexual",
        src: "2-④",
        badge: { ko: "5년", en: "5 years", ja: "5年", zh: "5年", vi: "5 năm" },
        text: {
          ko: "성폭력처벌법 또는 성폭력방지법(피해자 보호시설 관련 조항)을 위반해 금고 이상의 실형 또는 집행유예를 선고받은 경우",
          en: "Sentenced to imprisonment, actual or suspended, under the Act on Special Cases Concerning the Punishment of Sexual Crimes or the relevant provision of the Sexual Violence Prevention and Victims Protection Act",
          ja: "性暴力処罰法または性暴力防止法（該当条項）に違反し、禁錮以上の実刑または執行猶予を言い渡された場合",
          zh: "违反《性暴力犯罪处罚特例法》或《性暴力防止及受害人保护法》相关条款，被判处禁锢以上实刑或缓刑",
          vi: "Bị tuyên án tù (giam hoặc án treo) theo Luật đặc biệt về xử phạt tội phạm tình dục hoặc điều khoản liên quan của Luật phòng chống bạo lực tình dục",
        },
        when: {
          ko: "실형은 집행이 끝나거나 면제된 날부터, 집행유예는 판결 확정일부터",
          en: "Actual sentence: from completion or remission · suspended sentence: from the day the judgment becomes final",
          ja: "実刑は執行終了・免除の日から、執行猶予は判決確定の日から",
          zh: "实刑自执行完毕或免除之日起，缓刑自判决确定之日起",
          vi: "Án tù giam: từ ngày chấp hành xong hoặc được miễn · án treo: từ ngày bản án có hiệu lực",
        },
      },
    ],
  },
  {
    id: "management",
    tone: "mid",
    title: {
      ko: "초청·고용 관리를 못한 경우",
      en: "Poor management of invited or employed foreigners",
      ja: "招へい・雇用の管理ができていない場合",
      zh: "邀请·雇用管理不善",
      vi: "Quản lý kém người được mời hoặc người lao động",
    },
    items: [
      {
        id: "overstay-invitees",
        src: "2-⑥",
        badge: { ko: "신청 때 판단", en: "Checked at application", ja: "申請時に判断", zh: "申请时判断", vi: "Xét tại thời điểm nộp" },
        text: {
          ko: "신청일 기준 최근 1년 동안 10명 이상을 초청했는데, 초청한 외국인의 절반을 넘는 수가 불법체류 중인 경우",
          en: "In the year before the application, invited 10 or more foreigners and more than half of them are currently overstaying",
          ja: "申請日から直近1年間に10人以上を招へいし、そのうち過半数が不法滞在中である場合",
          zh: "申请日前1年内邀请10人以上，其中过半数正处于非法滞留状态",
          vi: "Trong 1 năm trước ngày nộp đã mời từ 10 người trở lên và hơn một nửa số đó đang cư trú bất hợp pháp",
        },
      },
      {
        id: "report-duty",
        src: "2-⑦",
        badge: { ko: "신청 때 판단", en: "Checked at application", ja: "申請時に判断", zh: "申请时判断", vi: "Xét tại thời điểm nộp" },
        text: {
          ko: "신청일 기준 최근 1개월 동안 외국인 고용주 신고의무 또는 유학생 관리기관 신고의무를 2회 이상 지키지 않은 경우",
          en: "In the month before the application, failed twice or more to make the reports required of employers of foreigners or of schools hosting international students",
          ja: "申請日から直近1か月間に、外国人雇用主の申告義務または留学生受入機関の申告義務を2回以上怠った場合",
          zh: "申请日前1个月内，2次以上未履行外国人雇主申报义务或留学生接收机构申报义务",
          vi: "Trong 1 tháng trước ngày nộp, từ 2 lần trở lên không thực hiện nghĩa vụ khai báo của chủ sử dụng người nước ngoài hoặc của cơ sở tiếp nhận du học sinh",
        },
      },
      {
        id: "similar",
        src: "현행 제8호",
        badge: { ko: "별도 기준", en: "Separate criteria", ja: "別途基準", zh: "另定标准", vi: "Tiêu chí riêng" },
        text: {
          ko: "그 밖에 위 경우에 준하는 사유로 법무부장관이 따로 정하는 사람",
          en: "Other persons in comparable situations as separately designated by the Minister of Justice",
          ja: "その他、上記に準じる事由として法務部長官が別に定める人",
          zh: "其他符合与上述情形相当之事由、由法务部长官另行规定的人",
          vi: "Những người khác ở tình huống tương tự do Bộ trưởng Tư pháp quy định riêng",
        },
      },
    ],
  },
  {
    id: "e9-e10",
    tone: "low",
    title: {
      ko: "E-9·E-10 근로자 본인: 5년 체류하면 발급 안 됨",
      en: "E-9 / E-10 workers themselves: no certificate after 5 years in Korea",
      ja: "E-9・E-10 労働者本人：5年滞在すると発給されない",
      zh: "E-9·E-10 劳动者本人：在韩滞留满5年不予签发",
      vi: "Bản thân lao động E-9 / E-10: không được cấp nếu đã ở Hàn Quốc 5 năm",
    },
    intro: {
      ko: "초청자가 아니라 외국인 본인에 대한 기준입니다. 아래에 해당하면 비전문취업(E-9)·선원취업(E-10) 사증발급인정서는 발급되지 않습니다.",
      en: "This rule concerns the foreigner, not the inviter. A certificate for Non-professional Employment (E-9) or Crew Employment (E-10) is not issued in these cases.",
      ja: "招へい者ではなく外国人本人に対する基準です。次に当たると、非専門就業（E-9）・船員就業（E-10）の査証発給認定書は発給されません。",
      zh: "此标准针对外国人本人而非邀请人。符合以下情形时，不签发非专业就业（E-9）·船员就业（E-10）签证发放认定书。",
      vi: "Quy định này áp dụng cho chính người nước ngoài, không phải người mời. Trong các trường hợp sau, giấy chứng nhận cho Lao động phổ thông (E-9) hoặc Thuyền viên (E-10) sẽ không được cấp.",
    },
    items: [
      {
        id: "e9-5y",
        src: "현행 제3항 제1호",
        badge: { ko: "발급 불가", en: "Not issued", ja: "発給不可", zh: "不予签发", vi: "Không cấp" },
        text: {
          ko: "E-9 자격으로 한국에 5년 이상 체류한 경우(외국인고용법에 따라 연장된 취업활동 기간은 빼고 셈)",
          en: "Stayed in Korea for 5 years or more on E-9 status (any employment period extended under the Foreign Workers Employment Act is not counted)",
          ja: "E-9 資格で韓国に5年以上滞在した場合（外国人雇用法により延長された就業期間は数えない）",
          zh: "以E-9资格在韩滞留5年以上（依《外国人劳动者雇用法》延长的就业期间不计入）",
          vi: "Đã ở Hàn Quốc từ 5 năm trở lên với tư cách E-9 (không tính thời gian làm việc được gia hạn theo Luật tuyển dụng lao động nước ngoài)",
        },
      },
      {
        id: "e10-5y",
        src: "현행 제3항 제2호",
        badge: { ko: "발급 불가", en: "Not issued", ja: "発給不可", zh: "不予签发", vi: "Không cấp" },
        text: {
          ko: "E-10 자격으로 한국에 5년 이상 체류한 경우(감염병·천재지변 등으로 해양수산부 요청에 따라 연장된 기간은 빼고 셈)",
          en: "Stayed in Korea for 5 years or more on E-10 status (extensions granted at the Ministry of Oceans and Fisheries' request due to epidemics, natural disasters, etc. are not counted)",
          ja: "E-10 資格で韓国に5年以上滞在した場合（感染症・天災などで海洋水産部の要請により延長された期間は数えない）",
          zh: "以E-10资格在韩滞留5年以上（因传染病·自然灾害等应海洋水产部要求延长的期间不计入）",
          vi: "Đã ở Hàn Quốc từ 5 năm trở lên với tư cách E-10 (không tính thời gian được gia hạn theo đề nghị của Bộ Hải dương và Thủy sản do dịch bệnh, thiên tai...)",
        },
      },
      {
        id: "e9e10-sum",
        src: "현행 제3항 제3호",
        badge: { ko: "발급 불가", en: "Not issued", ja: "発給不可", zh: "不予签发", vi: "Không cấp" },
        text: {
          ko: "E-9과 E-10으로 체류한 기간을 합쳐 5년 이상인 경우(위의 연장 기간은 빼고 셈)",
          en: "Combined stay on E-9 and E-10 status totals 5 years or more (the extensions above are not counted)",
          ja: "E-9 と E-10 で滞在した期間を合わせて5年以上の場合（上記の延長期間は数えない）",
          zh: "以E-9和E-10资格滞留的期间合计5年以上（上述延长期间不计入）",
          vi: "Tổng thời gian ở theo E-9 và E-10 từ 5 năm trở lên (không tính các thời gian gia hạn nêu trên)",
        },
      },
    ],
  },
];

export const VL_FAQ: RFaq[] = [
  {
    q: {
      ko: "불법고용으로 범칙금을 냈습니다. 언제부터 다시 외국인을 초청할 수 있나요?",
      en: "I paid an immigration fine for illegal employment. When can I invite foreign workers again?",
      ja: "不法雇用で犯則金を納めました。いつからまた外国人を招へいできますか？",
      zh: "因非法雇用缴纳了犯则金，什么时候可以再邀请外国人？",
      vi: "Tôi đã nộp phạt vì thuê lao động trái phép. Khi nào tôi có thể mời người nước ngoài trở lại?",
    },
    a: {
      ko: "범칙금이 500만원 이상이면 낸 날부터 3년, 500만원 미만이면 1년 동안 사증발급인정서 발급이 제한될 수 있습니다. 법무부장관은 재범 위험성·위반 동기와 결과 등을 고려해 이보다 짧게 정할 수 있으므로, 기간 안이라도 사정을 소명할 자료를 준비해 두는 것이 좋습니다.",
      en: "If the fine was KRW 5 million or more, the certificate may be restricted for 3 years from the payment date; if less, for 1 year. The Minister of Justice may set a shorter period considering the risk of reoffending and the motive and outcome of the violation, so it is worth preparing materials that explain your circumstances.",
      ja: "犯則金が500万ウォン以上なら納付日から3年、500万ウォン未満なら1年間、査証発給認定書の発給が制限されることがあります。法務部長官は再犯の危険性や違反の動機・結果などを考慮してこれより短くできるため、事情を説明できる資料を準備しておくとよいでしょう。",
      zh: "犯则金在500万韩元以上的，自缴纳之日起3年；未满500万韩元的，1年内签证发放认定书可能受到限制。法务部长官可考虑再犯危险、违法动机与结果等定为更短期间，因此建议准备能说明情况的材料。",
      vi: "Nếu tiền phạt từ 5 triệu won trở lên, việc cấp giấy chứng nhận có thể bị hạn chế 3 năm kể từ ngày nộp; dưới 5 triệu won là 1 năm. Bộ trưởng Tư pháp có thể quy định ngắn hơn khi xét nguy cơ tái phạm, động cơ và hậu quả vi phạm, vì vậy nên chuẩn bị tài liệu giải trình hoàn cảnh.",
    },
  },
  {
    q: {
      ko: "집행유예를 받았는데도 제한되나요?",
      en: "Does a suspended sentence also trigger the restriction?",
      ja: "執行猶予でも制限されますか？",
      zh: "被判缓刑也会受到限制吗？",
      vi: "Án treo có bị hạn chế không?",
    },
    a: {
      ko: "네. 금고 이상의 형에 집행유예를 받으면 판결이 확정된 날부터 기간을 셉니다(출입국관리법 위반·근로기준법 등은 3년, 성폭력 관련은 5년).",
      en: "Yes. With a suspended sentence of imprisonment, the period runs from the day the judgment becomes final (3 years for Immigration Act or labour law violations, 5 years for sexual-violence offences).",
      ja: "はい。禁錮以上の刑の執行猶予の場合、判決確定の日から期間を数えます（出入国管理法違反・労働基準法などは3年、性暴力関連は5年）。",
      zh: "会。被判禁锢以上刑罚缓刑的，自判决确定之日起计算期间（违反出入境管理法·劳动基准法等为3年，性暴力相关为5年）。",
      vi: "Có. Với án tù treo, thời hạn tính từ ngày bản án có hiệu lực (vi phạm Luật xuất nhập cảnh, Luật lao động... là 3 năm; tội liên quan bạo lực tình dục là 5 năm).",
    },
  },
  {
    q: {
      ko: "회사가 제한 대상이면 이미 일하는 외국인 직원의 아르바이트나 이직 허가도 막히나요?",
      en: "If my company is restricted, are permits for part-time work or job changes of foreign staff also blocked?",
      ja: "会社が制限対象なら、外国人のアルバイトや転職の許可も止まりますか？",
      zh: "公司若属限制对象，外国员工的打工或换工作许可也会被拒吗？",
      vi: "Nếu công ty bị hạn chế, giấy phép làm thêm hoặc chuyển việc của nhân viên nước ngoài có bị chặn không?",
    },
    a: {
      ko: "제한 대상 고용주가 고용계약의 당사자가 되는 경우, 체류자격 외 활동허가(유학생 시간제 취업 포함)와 근무처 변경·추가 허가도 심사에서 같은 기준으로 제한될 수 있습니다. 실제 판단은 관할 출입국·외국인관서의 심사에 따라 달라집니다.",
      en: "Where the restricted employer becomes the party to the employment contract, extra-status activity permits (including student part-time work) and workplace change/addition permits may be restricted on the same criteria. The actual decision depends on the review by the competent immigration office.",
      ja: "制限対象の雇用主が雇用契約の当事者になる場合、資格外活動許可（留学生の時間制就労を含む）や勤務先変更・追加許可も審査で同じ基準により制限されることがあります。実際の判断は管轄の出入国・外国人官署の審査によります。",
      zh: "受限制的雇主成为雇佣合同一方时，滞留资格外活动许可（含留学生兼职）及工作单位变更·追加许可在审查中也可能按同一标准受限。实际判断以管辖出入境·外国人管理机关的审查为准。",
      vi: "Khi chủ sử dụng bị hạn chế là bên ký hợp đồng lao động, giấy phép hoạt động ngoài tư cách lưu trú (gồm làm thêm của du học sinh) và giấy phép thay đổi/bổ sung nơi làm việc cũng có thể bị hạn chế theo cùng tiêu chí. Quyết định thực tế tùy vào thẩm tra của cơ quan xuất nhập cảnh có thẩm quyền.",
    },
  },
  {
    q: {
      ko: "E-9로 4년 10개월 일했습니다. 다시 E-9로 들어올 수 있나요?",
      en: "I worked 4 years and 10 months on an E-9 visa. Can I come back on E-9?",
      ja: "E-9 で4年10か月働きました。またE-9で入国できますか？",
      zh: "我以E-9工作了4年10个月，还能再以E-9入境吗？",
      vi: "Tôi đã làm việc 4 năm 10 tháng theo E-9. Tôi có thể quay lại bằng E-9 không?",
    },
    a: {
      ko: "E-9 체류 기간이 5년 이상이면 E-9 사증발급인정서가 발급되지 않습니다. 이때 외국인고용법에 따라 연장된 취업활동 기간은 셈에서 빠지므로, 출입국사실증명 등으로 실제 체류 기간과 연장 기간을 먼저 확인하세요.",
      en: "An E-9 certificate is not issued once your E-9 stay reaches 5 years or more. Employment periods extended under the Foreign Workers Employment Act are excluded from the count, so first check your actual stay and any extension using your entry-exit records.",
      ja: "E-9 の滞在期間が5年以上になるとE-9の査証発給認定書は発給されません。外国人雇用法により延長された就業期間は数えないため、出入国事実証明などで実際の滞在期間と延長期間をまず確認してください。",
      zh: "E-9滞留期间达5年以上的，不签发E-9签证发放认定书。依《外国人劳动者雇用法》延长的就业期间不计入，请先通过出入境事实证明等确认实际滞留期间和延长期间。",
      vi: "Khi thời gian ở theo E-9 đạt từ 5 năm trở lên thì không được cấp giấy chứng nhận E-9. Thời gian làm việc được gia hạn theo Luật tuyển dụng lao động nước ngoài không bị tính, vì vậy hãy kiểm tra thời gian lưu trú thực tế và thời gian gia hạn qua giấy xác nhận xuất nhập cảnh.",
    },
  },
];

export const VL_UI: Record<string, T> = {
  home: { ko: "홈", en: "Home", ja: "ホーム", zh: "首页", vi: "Trang chủ" },
  h1: {
    ko: "사증발급인정서 발급 제한 기준 — 초청자·고용주 위반 시 제한 기간",
    en: "Visa Issuance Certificate Restrictions — How Long Inviters and Employers Are Barred",
    ja: "査証発給認定書の発給制限基準 — 招へい者・雇用主の違反と制限期間",
    zh: "签证发放认定书发放限制标准 — 邀请人·雇主违法时的限制期间",
    vi: "Hạn chế cấp Giấy chứng nhận cấp thị thực — Thời gian người mời, chủ sử dụng bị hạn chế",
  },
  crumb: { ko: "사증발급 제한 기준", en: "Visa certificate restrictions", ja: "査証発給制限基準", zh: "签证发放限制标准", vi: "Hạn chế cấp thị thực" },
  title: {
    ko: "사증발급인정서 발급 제한 — 초청 제한 기간 1년·3년·5년 | Law in Korea",
    en: "Visa Issuance Certificate Restrictions in Korea — 1, 3 or 5-Year Invitation Bans",
    ja: "査証発給認定書の発給制限 — 招へい制限期間1年・3年・5年 | Law in Korea",
    zh: "韩国签证发放认定书发放限制 — 邀请限制期间1年·3年·5年 | Law in Korea",
    vi: "Hạn chế cấp Giấy chứng nhận cấp thị thực Hàn Quốc — cấm mời 1, 3 hoặc 5 năm",
  },
  description: {
    ko: "외국인을 초청·고용하는 사람이 허위초청·불법고용 등으로 처벌받으면 사증발급인정서 발급이 1년·3년·5년 제한될 수 있습니다. 위반별 제한 기간과 기간을 세는 날, 함께 제한되는 허가를 표로 안내합니다.",
    en: "Inviters or employers punished for false invitations, illegal employment and similar violations can be barred from visa issuance certificates for 1, 3 or 5 years. See each violation, its restriction period and the start date.",
    ja: "外国人を招へい・雇用する人が虚偽招へいや不法雇用などで処罰されると、査証発給認定書の発給が1年・3年・5年制限されることがあります。違反ごとの制限期間と起算日、あわせて制限される許可を表で案内します。",
    zh: "邀请或雇用外国人的人因虚假邀请、非法雇用等受到处罚时，签证发放认定书的发放可能被限制1年、3年或5年。按违法类型列出限制期间、起算日以及同时受限的许可。",
    vi: "Người mời hoặc chủ sử dụng bị xử phạt vì mời giả mạo, thuê lao động trái phép... có thể bị hạn chế cấp Giấy chứng nhận cấp thị thực 1, 3 hoặc 5 năm. Xem từng vi phạm, thời hạn hạn chế và ngày bắt đầu tính.",
  },
  lead: {
    ko: "외국인을 초청하거나 고용하는 사람이 출입국관리법 등을 위반해 처벌받으면, 일정 기간 그 사람이 초청하는 외국인에게 사증발급인정서가 나오지 않을 수 있습니다. 어떤 위반이 몇 년 동안 제한되는지, 언제부터 기간을 세는지 아래 표에서 확인하세요.",
    en: "If a person who invites or employs foreigners is punished under the Immigration Act or related laws, foreigners they invite may be refused a visa issuance certificate for a set period. The tables below show which violations lead to how many years of restriction and when the period starts.",
    ja: "外国人を招へい・雇用する人が出入国管理法などに違反して処罰されると、一定期間、その人が招へいする外国人に査証発給認定書が出ないことがあります。どの違反で何年制限されるか、いつから数えるかを下の表で確認してください。",
    zh: "邀请或雇用外国人的人违反《出入境管理法》等受到处罚时，在一定期间内其邀请的外国人可能无法获发签证发放认定书。哪些违法会被限制几年、从何时起算，请看下表。",
    vi: "Nếu người mời hoặc thuê người nước ngoài bị xử phạt theo Luật Quản lý xuất nhập cảnh hoặc luật liên quan, người nước ngoài do họ mời có thể không được cấp giấy chứng nhận cấp thị thực trong một thời gian. Bảng dưới đây cho biết vi phạm nào bị hạn chế bao lâu và tính từ khi nào.",
  },
  summary: {
    ko: "제한 기준 {n}가지 · 기간 1년·3년·5년",
    en: "{n} criteria · 1, 3 or 5 years",
    ja: "制限基準 {n}項目 · 期間1年・3年・5年",
    zh: "限制标准 {n}项 · 期间1年·3年·5年",
    vi: "{n} tiêu chí · 1, 3 hoặc 5 năm",
  },
  quickTitle: { ko: "한눈에 보기", en: "At a glance", ja: "ひと目でわかる", zh: "一览", vi: "Tóm tắt nhanh" },
  quick: {
    ko: "금고 이상 형·집행유예·벌금 500만원 이상 → 3년 | 벌금·범칙금 500만원 미만 → 1년 | 성폭력 관련 금고 이상 → 5년 | 불법체류자 과반·신고의무 위반 → 신청할 때 판단",
    en: "Imprisonment, suspended sentence or fine ≥ KRW 5M → 3 years | Fine < KRW 5M → 1 year | Sexual-violence imprisonment → 5 years | Majority of invitees overstaying or reporting failures → checked at application",
    ja: "禁錮以上・執行猶予・罰金500万ウォン以上 → 3年 | 罰金・犯則金500万ウォン未満 → 1年 | 性暴力関連の禁錮以上 → 5年 | 招へい者の過半が不法滞在・申告義務違反 → 申請時に判断",
    zh: "禁锢以上·缓刑·罚金500万韩元以上 → 3年 | 罚金·犯则金未满500万韩元 → 1年 | 性暴力相关禁锢以上 → 5年 | 被邀请人过半非法滞留·未履行申报义务 → 申请时判断",
    vi: "Án tù, án treo hoặc phạt từ 5 triệu won → 3 năm | Phạt dưới 5 triệu won → 1 năm | Án tù liên quan bạo lực tình dục → 5 năm | Quá nửa người được mời ở bất hợp pháp, vi phạm nghĩa vụ khai báo → xét khi nộp hồ sơ",
  },
  whenLabel: { ko: "기간 계산", en: "Period counted", ja: "期間の数え方", zh: "期间计算", vi: "Cách tính" },
  shortNote: {
    ko: "제한 기간은 최대치입니다. 법무부장관은 재범 위험성, 위반 동기와 결과, 그 밖의 정상을 고려해 출입국관리법 위반자의 3년·1년 기간을 더 짧게 정할 수 있습니다.",
    en: "These periods are maximums. For Immigration Act violations, the Minister of Justice may shorten the 3-year and 1-year periods considering the risk of reoffending, the motive and outcome, and other circumstances.",
    ja: "制限期間は上限です。法務部長官は再犯の危険性、違反の動機と結果、その他の情状を考慮し、出入国管理法違反者の3年・1年の期間を短くすることができます。",
    zh: "限制期间为上限。对于违反《出入境管理法》者，法务部长官可考虑再犯危险、违法动机与结果及其他情节，将3年·1年期间定得更短。",
    vi: "Các thời hạn trên là tối đa. Với vi phạm Luật xuất nhập cảnh, Bộ trưởng Tư pháp có thể rút ngắn thời hạn 3 năm và 1 năm khi xét nguy cơ tái phạm, động cơ, hậu quả và các tình tiết khác.",
  },
  faqTitle: { ko: "자주 묻는 질문", en: "Frequently asked questions", ja: "よくある質問", zh: "常见问题", vi: "Câu hỏi thường gặp" },
  ctaTitle: {
    ko: "초청·고용이 막혔나요?",
    en: "Has your invitation or hiring been blocked?",
    ja: "招へい・雇用が止まりましたか？",
    zh: "邀请·雇用受阻了吗？",
    vi: "Việc mời hoặc tuyển dụng của bạn bị chặn?",
  },
  ctaBody: {
    ko: "제한 기간이 언제 끝나는지, 기간 안에 소명할 수 있는 사정이 있는지부터 비전행정사사무소가 함께 확인해 드립니다.",
    en: "Vision Administrative Office will first check when your restriction ends and whether there are circumstances you can explain during the period.",
    ja: "制限期間がいつ終わるか、期間中に説明できる事情があるかを、ビジョン行政士事務所が一緒に確認します。",
    zh: "飞展行政士事务所将先与您一起确认限制期间何时结束，以及期间内是否有可说明的情况。",
    vi: "Vision sẽ cùng bạn xác định trước khi nào thời hạn hạn chế kết thúc và có tình tiết nào có thể giải trình trong thời gian đó.",
  },
  ctaButton: { ko: "상담 신청", en: "Request a consultation", ja: "相談を申し込む", zh: "申请咨询", vi: "Đăng ký tư vấn" },
  relatedTitle: { ko: "함께 보면 좋은 페이지", en: "Related pages", ja: "あわせて読みたいページ", zh: "相关页面", vi: "Trang liên quan" },
  relEntryBan: { ko: "입국금지 기간 기준", en: "Entry ban periods", ja: "入国禁止期間の基準", zh: "禁止入境期间标准", vi: "Thời hạn cấm nhập cảnh" },
  relFines: { ko: "벌금기준 — 출입국 범칙금·과태료 기준표", en: "Immigration fine standards", ja: "罰金基準 — 犯則金・過料の基準表", zh: "罚款标准 — 犯则金·过怠金全表", vi: "Bảng mức phạt xuất nhập cảnh" },
  relFalseInv: { ko: "허위초청·허위 사증신청 처벌", en: "Penalties for false invitations and visa applications", ja: "虚偽招へい・虚偽査証申請の処罰", zh: "虚假邀请·虚假签证申请的处罚", vi: "Hình phạt mời giả mạo, khai gian thị thực" },
  relEmployer: { ko: "외국인 불법고용 사업주 처벌", en: "Penalties for employers of unauthorized foreign workers", ja: "外国人不法雇用の事業主への処罰", zh: "非法雇用外国人的雇主处罚", vi: "Hình phạt chủ sử dụng thuê lao động trái phép" },
  relVisaDenial: { ko: "사증발급거부", en: "Visa denial", ja: "査証発給拒否", zh: "签证发放拒绝", vi: "Từ chối cấp thị thực" },
  disclaimer: {
    ko: "이 페이지는 법령과 실무에서 쓰이는 일반 기준을 안내하기 위한 것이며, 개별 사건에 대한 법률 자문이 아닙니다. 실제 허가 여부는 관할 기관의 심사와 개별 사정에 따라 달라집니다.",
    en: "This page explains general standards used in legislation and practice and is not legal advice on any individual case. Whether a permit is granted depends on the competent authority's review and the circumstances of the case.",
    ja: "このページは法令と実務で用いられる一般的な基準を案内するもので、個別事件に対する法律助言ではありません。実際の許可の可否は管轄機関の審査と個別事情により異なります。",
    zh: "本页旨在介绍法令及实务中使用的一般标准，并非针对个别案件的法律意见。实际是否许可取决于管辖机关的审查与个案情况。",
    vi: "Trang này giới thiệu các tiêu chuẩn chung trong pháp luật và thực tiễn, không phải tư vấn pháp lý cho từng vụ việc. Việc có được cấp phép hay không phụ thuộc vào thẩm tra của cơ quan có thẩm quyền và hoàn cảnh cụ thể.",
  },
};
