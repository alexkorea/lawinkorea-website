/**
 * LAW-PAGES-1207 (보스 10266·10268) — 입국금지 기간 기준.
 * 원본: 보스 전달 '입국규제 업무처리 등에 관한 지침'(2011 개정본, ~/law_inbox_1207/entry_ban.txt) Ⅲ-1·2·3나·4, Ⅳ-1.
 * 현행 지침은 비공개 내부 기준이므로, 법률로 확인되는 부분(출입국관리법 제11조 제1항 각 호, 강제퇴거 후 5년)만
 * 단정하고 나머지 기간은 '실무 기준'으로 표현한다. 화면에 조문 번호·출처·문서 연도·확인일을 쓰지 않는다(NOCITE-ALL-4).
 * 원본 ↔ 게시 대응·현행 대조표: ~/DONE_LAW-PAGES-1207.md
 */
import type { RFaq, RItem, RSection, T } from "./types";

export const EB_SLUG = "/entry-ban-periods";

const Y = (n: number): T => ({ ko: `${n}년`, en: n === 1 ? "1 year" : `${n} years`, ja: `${n}年`, zh: `${n}年`, vi: `${n} năm` });
const Y_PLUS = (n: number): T => ({ ko: `${n}년 이상`, en: `${n}+ years`, ja: `${n}年以上`, zh: `${n}年以上`, vi: `Từ ${n} năm` });
const PERM: T = { ko: "10년 이상(영구)", en: "10+ years (permanent)", ja: "10年以上（永久）", zh: "10年以上（永久）", vi: "Từ 10 năm (vĩnh viễn)" };
const DEFER: T = { ko: "유예", en: "Deferred", ja: "猶予", zh: "暂缓", vi: "Hoãn" };

const it = (id: string, src: string, text: T, extra: Partial<RItem> = {}): RItem => ({ id, src, text, ...extra });

/** 법 제11조 제1항 — 법률이 정한 입국금지 사유 8가지(현행) */
const LAW_GROUNDS: RSection = {
  id: "legal-grounds",
  tone: "info",
  title: {
    ko: "법률이 정한 입국금지 사유 8가지",
    en: "Eight grounds for an entry ban set by law",
    ja: "法律が定める入国禁止事由8つ",
    zh: "法律规定的8种禁止入境事由",
    vi: "Tám căn cứ cấm nhập cảnh do luật quy định",
  },
  intro: {
    ko: "법무부장관은 아래에 해당하는 외국인의 입국을 금지할 수 있습니다. 법률에 기간이 직접 적힌 것은 강제퇴거 후 5년뿐이고, 나머지 기간은 아래 실무 기준에 따라 정해집니다.",
    en: "The Minister of Justice may ban the entry of foreigners who fall under the grounds below. Only the 5 years after deportation is written into the law itself; other periods follow the practical standards further down.",
    ja: "法務部長官は次に当たる外国人の入国を禁止することができます。法律に期間が直接書かれているのは強制退去後5年だけで、それ以外の期間は下の実務基準によって決まります。",
    zh: "法务部长官可禁止符合下列情形的外国人入境。法律直接写明期间的只有强制驱逐后5年，其余期间按下文的实务标准确定。",
    vi: "Bộ trưởng Tư pháp có thể cấm nhập cảnh người nước ngoài thuộc các trường hợp dưới đây. Luật chỉ ghi trực tiếp thời hạn 5 năm sau khi bị trục xuất; các thời hạn khác theo tiêu chuẩn thực tiễn bên dưới.",
  },
  items: [
    it("g1", "법11①1", { ko: "감염병 환자, 마약류 중독자 등 공중위생에 위해를 끼칠 염려가 있는 사람", en: "Persons with an infectious disease, drug addicts, or others who may endanger public health", ja: "感染症患者、麻薬類中毒者など公衆衛生に害を及ぼすおそれのある人", zh: "传染病患者、毒品成瘾者等可能危害公共卫生的人", vi: "Người mắc bệnh truyền nhiễm, nghiện ma túy hoặc có thể gây hại cho sức khỏe cộng đồng" }),
    it("g2", "법11①2", { ko: "총포·도검·화약류 등을 위법하게 가지고 입국하려는 사람", en: "Persons trying to enter while unlawfully carrying firearms, swords, explosives, etc.", ja: "銃砲・刀剣・火薬類などを違法に持って入国しようとする人", zh: "非法携带枪炮·刀剑·火药类等企图入境的人", vi: "Người định nhập cảnh khi mang trái phép súng, dao kiếm, chất nổ..." }),
    it("g3", "법11①3", { ko: "대한민국의 이익이나 공공의 안전을 해치는 행동을 할 염려가 있다고 인정할 상당한 이유가 있는 사람", en: "Persons reasonably believed likely to act against Korea's interests or public safety", ja: "大韓民国の利益や公共の安全を害する行動をするおそれがあると認める相当な理由がある人", zh: "有相当理由认为可能做出损害大韩民国利益或公共安全行为的人", vi: "Người có lý do xác đáng cho thấy có thể gây hại cho lợi ích của Hàn Quốc hoặc an toàn công cộng" }),
    it("g4", "법11①4", { ko: "경제질서·사회질서나 선량한 풍속을 해치는 행동을 할 염려가 있다고 인정할 상당한 이유가 있는 사람", en: "Persons reasonably believed likely to harm economic or social order or public morals", ja: "経済秩序・社会秩序や善良な風俗を害する行動をするおそれがあると認める相当な理由がある人", zh: "有相当理由认为可能做出扰乱经济秩序、社会秩序或善良风俗行为的人", vi: "Người có lý do xác đáng cho thấy có thể gây hại cho trật tự kinh tế, xã hội hoặc thuần phong mỹ tục" }),
    it("g5", "법11①5", { ko: "보조할 사람이 없는 정신장애인, 체류비용을 부담할 능력이 없는 사람 등 구호가 필요한 사람", en: "Persons needing relief, such as those with a mental disability and no one to assist them, or unable to pay for their stay", ja: "補助する人のいない精神障害者、滞在費用を負担する能力のない人など救護が必要な人", zh: "无人协助的精神障碍者、无力负担滞留费用者等需要救护的人", vi: "Người cần cứu trợ, như người khuyết tật tâm thần không có người hỗ trợ hoặc không đủ khả năng chi trả chi phí lưu trú" }),
    it("g6", "법11①6", { ko: "강제퇴거명령을 받고 출국한 후 5년이 지나지 않은 사람", en: "Persons who left Korea under a deportation order less than 5 years ago", ja: "強制退去命令を受けて出国した後5年が経っていない人", zh: "受强制驱逐命令出境后未满5年的人", vi: "Người đã xuất cảnh theo lệnh trục xuất chưa đủ 5 năm" }, { badge: Y(5) }),
    it("g7", "법11①7", { ko: "1910~1945년 일본 정부 등의 지시나 연계로 학살·학대에 관여한 사람", en: "Persons involved in massacre or abuse between 1910 and 1945 under or in league with the Japanese government and allied governments", ja: "1910〜1945年に日本政府などの指示・連携により虐殺・虐待に関与した人", zh: "1910至1945年间受日本政府等指使或与其勾结参与屠杀·虐待的人", vi: "Người tham gia thảm sát, ngược đãi trong giai đoạn 1910–1945 theo chỉ thị hoặc liên kết với chính phủ Nhật Bản và các chính phủ liên quan" }),
    it("g8", "법11①8", { ko: "그 밖에 위와 비슷한 사람으로서 법무부장관이 입국이 적당하지 않다고 인정하는 사람", en: "Other comparable persons whose entry the Minister of Justice deems inappropriate", ja: "その他上記に準じる人で、法務部長官が入国が適当でないと認める人", zh: "其他与上述情形相当、法务部长官认为不宜入境的人", vi: "Những người tương tự khác mà Bộ trưởng Tư pháp cho là không phù hợp để nhập cảnh" }),
  ],
};

const AGENCY: RSection = {
  id: "agency-request",
  tone: "high",
  title: {
    ko: "관계기관 요청으로 금지되는 경우",
    en: "Bans requested by government agencies",
    ja: "関係機関の要請により禁止される場合",
    zh: "因有关机关请求而禁止入境",
    vi: "Cấm nhập cảnh theo đề nghị của cơ quan nhà nước",
  },
  items: [
    it("ag-5y", "Ⅲ2가(1)", { ko: "중앙행정기관 등이 소관 업무와 관련해 입국금지 사유에 해당한다고 보고 법무부에 금지를 요청한 사람(요청 기관과 협의해 기간을 달리 정할 수 있음)", en: "Persons whom a central government agency, in its own field, finds to fall under a ban ground and asks the Ministry of Justice to ban (the period may be set differently in consultation with that agency)", ja: "中央行政機関などが所管業務に関して入国禁止事由に当たるとして法務部に禁止を要請した人（要請機関と協議して期間を別に定めることがある）", zh: "中央行政机关等在其主管业务中认定符合禁止入境事由并请求法务部禁止的人（可与请求机关协商另定期间）", vi: "Người được cơ quan hành chính trung ương xác định thuộc căn cứ cấm và đề nghị Bộ Tư pháp cấm (có thể thỏa thuận với cơ quan đó để định thời hạn khác)" }, { badge: Y_PLUS(5) }),
    it("ag-terror", "Ⅲ2가(2)", { ko: "국제 테러범", en: "International terrorists", ja: "国際テロリスト", zh: "国际恐怖分子", vi: "Phần tử khủng bố quốc tế" }, { badge: PERM }),
    it("ag-un", "Ⅲ2가(2)", { ko: "유엔 안전보장이사회 제재 대상자", en: "Persons under UN Security Council sanctions", ja: "国連安全保障理事会の制裁対象者", zh: "联合国安理会制裁对象", vi: "Người thuộc danh sách trừng phạt của Hội đồng Bảo an Liên Hợp Quốc" }, { badge: PERM }),
    it("ag-sex", "Ⅲ2가(2)", { ko: "본국이나 제3국에서 미성년자 추행·강간 등 성폭력 전과가 있는 사람", en: "Persons with a record of sexual violence, such as indecent acts against minors or rape, in their home country or a third country", ja: "本国や第三国で未成年者へのわいせつ・強姦などの性暴力前科がある人", zh: "在本国或第三国有猥亵未成年人·强奸等性暴力前科的人", vi: "Người có tiền án bạo lực tình dục (xâm hại trẻ vị thành niên, hiếp dâm...) ở nước mình hoặc nước thứ ba" }, { badge: PERM }),
  ],
};

const P1: RSection = {
  id: "ban-1y",
  tone: "low",
  badge: Y(1),
  title: { ko: "입국금지 1년", en: "1-year entry ban", ja: "入国禁止1年", zh: "禁止入境1年", vi: "Cấm nhập cảnh 1 năm" },
  items: [
    it("1-crim", "Ⅲ2나(1)", { ko: "형사범: 벌금 500만원 이상 1,000만원 미만을 선고받은 사람", en: "Criminal: fined KRW 5 million to under 10 million by a court", ja: "刑事犯：罰金500万ウォン以上1,000万ウォン未満を言い渡された人", zh: "刑事犯：被判罚金500万韩元以上未满1,000万韩元", vi: "Hình sự: bị tòa phạt tiền từ 5 triệu đến dưới 10 triệu won" }),
    it("1-work", "Ⅲ2나(1)", { ko: "취업할 수 있는 체류자격 없이 일한 사람(불법취업)", en: "Worked without a status of stay permitting employment (unauthorized employment)", ja: "就労できる在留資格なしに働いた人（不法就労）", zh: "无就业资格而工作（非法就业）", vi: "Làm việc khi không có tư cách lưu trú được phép làm việc (lao động trái phép)" }),
    it("1-place", "Ⅲ2나(1)", { ko: "지정된 근무처가 아닌 곳에서 일한 사람", en: "Worked somewhere other than the designated workplace", ja: "指定された勤務先以外で働いた人", zh: "在指定工作单位以外的地方工作", vi: "Làm việc ở nơi không phải nơi làm việc được chỉ định" }),
    it("1-hire", "Ⅲ2나(1)", { ko: "취업할 수 없는 외국인을 고용한 사람", en: "Employed a foreigner not permitted to work", ja: "就労できない外国人を雇用した人", zh: "雇用无就业资格的外国人", vi: "Thuê người nước ngoài không được phép làm việc" }),
    it("1-control", "Ⅲ2나(1)", { ko: "고용 알선을 목적으로 취업할 수 없는 외국인을 자기 지배하에 둔 사람", en: "Kept a foreigner not permitted to work under their control in order to broker employment", ja: "雇用あっせん目的で就労できない外国人を自己の支配下に置いた人", zh: "以介绍就业为目的将无就业资格的外国人置于自己控制之下", vi: "Khống chế người nước ngoài không được phép làm việc nhằm môi giới việc làm" }),
    it("1-extra", "Ⅲ2나(1)", { ko: "체류자격 외 활동허가 없이 다른 체류자격의 활동을 한 사람", en: "Engaged in activities of another status without an extra-status activity permit", ja: "資格外活動許可なしに他の在留資格の活動をした人", zh: "未获滞留资格外活动许可而从事其他资格活动", vi: "Hoạt động thuộc tư cách khác mà không có giấy phép hoạt động ngoài tư cách lưu trú" }),
    it("1-wpchange", "Ⅲ2나(1)", { ko: "허가 없이 근무처를 바꾸거나 추가한 사람, 그런 외국인을 고용한 사람", en: "Changed or added a workplace without permission, or employed such a foreigner", ja: "許可なく勤務先を変更・追加した人、そのような外国人を雇用した人", zh: "未经许可变更或增加工作单位者，以及雇用此类外国人者", vi: "Thay đổi/bổ sung nơi làm việc khi chưa được phép, hoặc thuê người như vậy" }),
    it("1-status", "Ⅲ2나(1)", { ko: "체류자격 변경허가 없이 다른 체류자격의 활동을 한 사람", en: "Engaged in activities of another status without a change-of-status permit", ja: "在留資格変更許可なしに他の在留資格の活動をした人", zh: "未获滞留资格变更许可而从事其他资格活动", vi: "Hoạt động thuộc tư cách khác mà không được phép thay đổi tư cách lưu trú" }),
    it("1-overstay", "Ⅲ2나(1)", { ko: "불법체류 기간 6개월 이상 1년 미만", en: "Overstay of 6 months to under 1 year", ja: "不法滞在期間6か月以上1年未満", zh: "非法滞留6个月以上未满1年", vi: "Ở quá hạn từ 6 tháng đến dưới 1 năm" }),
    it("1-notice", "Ⅲ2나(1)", { ko: "범칙금 500만원 이상 700만원 미만을 통고처분 받은 사람", en: "Given an immigration fine notice of KRW 5 million to under 7 million", ja: "犯則金500万ウォン以上700万ウォン未満の通告処分を受けた人", zh: "被通告处分犯则金500万韩元以上未满700万韩元", vi: "Bị thông báo xử phạt từ 5 triệu đến dưới 7 triệu won" }),
  ],
};

const P2: RSection = {
  id: "ban-2y",
  tone: "low",
  badge: Y(2),
  title: { ko: "입국금지 2년", en: "2-year entry ban", ja: "入国禁止2年", zh: "禁止入境2年", vi: "Cấm nhập cảnh 2 năm" },
  items: [
    it("2-crim", "Ⅲ2나(2)", { ko: "형사범: 벌금 1,000만원 이상 2,000만원 미만을 선고받은 사람", en: "Criminal: fined KRW 10 million to under 20 million by a court", ja: "刑事犯：罰金1,000万ウォン以上2,000万ウォン未満を言い渡された人", zh: "刑事犯：被判罚金1,000万韩元以上未满2,000万韩元", vi: "Hình sự: bị tòa phạt tiền từ 10 triệu đến dưới 20 triệu won" }),
    it("2-overstay", "Ⅲ2나(2)", { ko: "불법체류 기간 1년 이상 3년 미만", en: "Overstay of 1 year to under 3 years", ja: "不法滞在期間1年以上3年未満", zh: "非法滞留1年以上未满3年", vi: "Ở quá hạn từ 1 năm đến dưới 3 năm" }),
    it("2-notice", "Ⅲ2나(2)", { ko: "범칙금 700만원 이상 1,000만원 미만을 통고처분 받은 사람", en: "Given an immigration fine notice of KRW 7 million to under 10 million", ja: "犯則金700万ウォン以上1,000万ウォン未満の通告処分を受けた人", zh: "被通告处分犯则金700万韩元以上未满1,000万韩元", vi: "Bị thông báo xử phạt từ 7 triệu đến dưới 10 triệu won" }),
  ],
};

const P3: RSection = {
  id: "ban-3y",
  tone: "mid",
  badge: Y(3),
  title: { ko: "입국금지 3년", en: "3-year entry ban", ja: "入国禁止3年", zh: "禁止入境3年", vi: "Cấm nhập cảnh 3 năm" },
  items: [
    it("3-crim", "Ⅲ2나(3)", { ko: "형사범: 벌금 2,000만원 이상을 선고받은 사람", en: "Criminal: fined KRW 20 million or more by a court", ja: "刑事犯：罰金2,000万ウォン以上を言い渡された人", zh: "刑事犯：被判罚金2,000万韩元以上", vi: "Hình sự: bị tòa phạt tiền từ 20 triệu won trở lên" }),
    it("3-overstay", "Ⅲ2나(3)", { ko: "불법체류 기간 3년 이상 5년 미만", en: "Overstay of 3 years to under 5 years", ja: "不法滞在期間3年以上5年未満", zh: "非法滞留3年以上未满5年", vi: "Ở quá hạn từ 3 năm đến dưới 5 năm" }),
    it("3-notice", "Ⅲ2나(3)", { ko: "범칙금 1,000만원 이상을 통고처분 받은 사람", en: "Given an immigration fine notice of KRW 10 million or more", ja: "犯則金1,000万ウォン以上の通告処分を受けた人", zh: "被通告处分犯则金1,000万韩元以上", vi: "Bị thông báo xử phạt từ 10 triệu won trở lên" }),
  ],
};

const P5: RSection = {
  id: "ban-5y",
  tone: "mid",
  badge: Y(5),
  title: { ko: "입국금지 5년", en: "5-year entry ban", ja: "入国禁止5年", zh: "禁止入境5年", vi: "Cấm nhập cảnh 5 năm" },
  items: [
    it("5-crim", "Ⅲ2나(4)", { ko: "형사범: 5년 미만의 징역·금고를 선고받은 사람(집행유예 포함)", en: "Criminal: sentenced to under 5 years' imprisonment (including suspended sentences)", ja: "刑事犯：5年未満の懲役・禁錮を言い渡された人（執行猶予を含む）", zh: "刑事犯：被判处未满5年有期徒刑·禁锢（含缓刑）", vi: "Hình sự: bị tuyên án tù dưới 5 năm (kể cả án treo)" }),
    it("5-falseinv", "Ⅲ2나(4)", { ko: "허위 초청을 하거나 허위 초청으로 입국한 사람", en: "Made a false invitation, or entered through a false invitation", ja: "虚偽招へいをした人、または虚偽招へいで入国した人", zh: "进行虚假邀请或通过虚假邀请入境", vi: "Mời giả mạo hoặc nhập cảnh nhờ lời mời giả mạo" }),
    it("5-vessel", "Ⅲ2나(4)", { ko: "불법 출입국을 위해 선박·서류 등을 제공하거나 불법 입국자를 숨겨 준 사람", en: "Provided vessels or documents for illegal entry/exit, or hid illegal entrants", ja: "不法出入国のために船舶・書類などを提供した人、不法入国者をかくまった人", zh: "为非法出入境提供船舶·证件等，或藏匿非法入境者", vi: "Cung cấp tàu thuyền, giấy tờ cho xuất nhập cảnh trái phép hoặc che giấu người nhập cảnh trái phép" }),
    it("5-broker", "Ⅲ2나(4)", { ko: "취업할 수 없는 외국인의 고용을 업으로 알선·권유한 사람", en: "Brokered or solicited employment of foreigners not permitted to work as a business", ja: "就労できない外国人の雇用を業としてあっせん・勧誘した人", zh: "以营业方式介绍·劝诱雇用无就业资格的外国人", vi: "Môi giới, lôi kéo việc làm cho người nước ngoài không được phép làm việc như một nghề" }),
    it("5-wpbroker", "Ⅲ2나(4)", { ko: "근무처 변경·추가 허가 없는 외국인의 고용을 업으로 알선한 사람", en: "Brokered, as a business, the employment of foreigners lacking workplace change/addition permission", ja: "勤務先変更・追加許可のない外国人の雇用を業としてあっせんした人", zh: "以营业方式介绍未获工作单位变更·追加许可的外国人就业", vi: "Môi giới như một nghề việc làm cho người chưa được phép thay đổi/bổ sung nơi làm việc" }),
    it("5-overstay", "Ⅲ2나(4)", { ko: "불법체류 기간 5년 이상", en: "Overstay of 5 years or more", ja: "不法滞在期間5年以上", zh: "非法滞留5年以上", vi: "Ở quá hạn từ 5 năm trở lên" }),
    it("5-idcard", "Ⅲ2나(4)", { ko: "외국인의 여권·외국인등록증을 채무 담보로 받거나 그 제공을 강요·알선한 사람", en: "Took a foreigner's passport or residence card as security for a debt, or forced or brokered this", ja: "外国人の旅券・外国人登録証を債務の担保として受け取った、またはその提供を強要・あっせんした人", zh: "收取外国人护照·外国人登记证作为债务担保，或强迫·介绍提供", vi: "Giữ hộ chiếu, thẻ người nước ngoài làm vật bảo đảm nợ hoặc ép buộc, môi giới việc đó" }),
    it("5-jeju", "Ⅲ2나(4)", { ko: "제주 무사증 입국 후 체류지역 확대허가 없이 다른 지역으로 이동한 사람이나 이를 알선한 사람", en: "After visa-free entry to Jeju, moved to another region without permission to expand the area of stay, or brokered this", ja: "済州ノービザ入国後、滞在地域拡大許可なしに他地域へ移動した人、またはこれをあっせんした人", zh: "以济州免签入境后未获滞留地区扩大许可而移动到其他地区者或其介绍人", vi: "Sau khi nhập cảnh Jeju miễn thị thực, di chuyển sang khu vực khác mà không được phép mở rộng khu vực lưu trú, hoặc môi giới việc đó" }),
    it("5-eez", "Ⅲ2나(4)", { ko: "배타적 경제수역 외국인어업 관련 법을 위반해 기소유예 이상의 처분을 받은 사람", en: "Received a disposition of suspended indictment or heavier for violating the law on foreign fishing in the exclusive economic zone", ja: "排他的経済水域での外国人漁業に関する法律に違反し起訴猶予以上の処分を受けた人", zh: "违反专属经济区外国人渔业相关法律，受到缓予起诉以上处分", vi: "Bị xử lý từ mức đình chỉ truy tố có điều kiện trở lên do vi phạm luật về đánh bắt cá của người nước ngoài trong vùng đặc quyền kinh tế" }),
    it("5-territorial", "Ⅲ2나(4)", { ko: "영해 및 접속수역법을 위반해 기소유예 이상의 처분을 받은 사람", en: "Received a disposition of suspended indictment or heavier under the Territorial Sea and Contiguous Zone Act", ja: "領海及び接続水域法に違反し起訴猶予以上の処分を受けた人", zh: "违反《领海及毗连区法》受到缓予起诉以上处分", vi: "Bị xử lý từ mức đình chỉ truy tố có điều kiện trở lên do vi phạm Luật lãnh hải và vùng tiếp giáp" }),
    it("5-fakedoc", "Ⅲ2나(4)", { ko: "허위 출입국심사인·외국인등록증 등 출입국 관련 허위 공문서를 쓴 사람과 이를 알선·교사·방조한 사람", en: "Used forged immigration documents such as fake entry stamps or residence cards, or brokered, induced or aided this", ja: "偽の出入国審査印・外国人登録証など出入国関連の虚偽公文書を行使した人と、これをあっせん・教唆・幇助した人", zh: "使用伪造的出入境审查章·外国人登记证等出入境相关虚假公文书者及其介绍·教唆·帮助者", vi: "Sử dụng giấy tờ công giả liên quan xuất nhập cảnh (dấu kiểm tra giả, thẻ người nước ngoài giả...) hoặc môi giới, xúi giục, giúp sức" }),
  ],
};

const P10: RSection = {
  id: "ban-10y",
  tone: "high",
  badge: Y(10),
  title: { ko: "입국금지 10년", en: "10-year entry ban", ja: "入国禁止10年", zh: "禁止入境10年", vi: "Cấm nhập cảnh 10 năm" },
  items: [
    it("10-crim", "Ⅲ2나(5)", { ko: "형사범: 5년 이상의 징역·금고를 선고받은 사람(집행유예 포함)", en: "Criminal: sentenced to 5 years' imprisonment or more (including suspended sentences)", ja: "刑事犯：5年以上の懲役・禁錮を言い渡された人（執行猶予を含む）", zh: "刑事犯：被判处5年以上有期徒刑·禁锢（含缓刑）", vi: "Hình sự: bị tuyên án tù từ 5 năm trở lên (kể cả án treo)" }),
    it("10-noexam", "Ⅲ2나(5)", { ko: "입국심사를 받지 않고 입국한 사람(입국규제·불법체류 사실을 숨기려 이름을 바꾼 여권을 쓴 경우 포함)", en: "Entered without immigration inspection (including using a passport under a changed name to hide a ban or past overstay)", ja: "入国審査を受けずに入国した人（入国規制・不法滞在の事実を隠すため改名旅券を使った場合を含む）", zh: "未经入境审查入境（包括为隐瞒入境限制·非法滞留而使用改名护照）", vi: "Nhập cảnh không qua kiểm tra (kể cả dùng hộ chiếu đổi tên để che giấu lệnh cấm hoặc việc ở quá hạn trước đây)" }),
    it("10-novisa", "Ⅲ2나(5)", { ko: "유효한 여권·사증 없이 입국한 사람", en: "Entered without a valid passport or visa", ja: "有効な旅券・査証なしに入国した人", zh: "无有效护照·签证入境", vi: "Nhập cảnh không có hộ chiếu hoặc thị thực hợp lệ" }),
    it("10-group", "Ⅲ2나(5)", { ko: "영리 목적 없이 집단 불법 입국이나 국내 은닉을 위해 선박 등을 제공한 사람", en: "Provided vessels etc. for group illegal entry or hiding in Korea, without a profit motive", ja: "営利目的なく集団不法入国や国内隠匿のために船舶などを提供した人", zh: "非以营利为目的，为集体非法入境或在韩藏匿提供船舶等", vi: "Cung cấp tàu thuyền... cho nhập cảnh trái phép tập thể hoặc che giấu trong nước, không vì lợi nhuận" }),
    it("10-noexit", "Ⅲ2나(5)", { ko: "출국심사를 받지 않고 출국한 사람", en: "Left Korea without departure inspection", ja: "出国審査を受けずに出国した人", zh: "未经出境审查出境", vi: "Xuất cảnh không qua kiểm tra xuất cảnh" }),
    it("10-escape", "Ⅲ2나(5)", { ko: "보호 중이거나 호송 중에 도주한 사람", en: "Escaped while in immigration detention or under escort", ja: "保護中または護送中に逃走した人", zh: "在保护或押送期间逃跑", vi: "Bỏ trốn khi đang bị tạm giữ hoặc đang bị áp giải" }),
    it("10-jeju", "Ⅲ2나(5)", { ko: "체류지역 확대허가 없는 외국인을 집단으로 제주 밖 다른 지역으로 옮기거나 선박 등을 제공한 사람", en: "Moved groups of foreigners without permission out of Jeju to other regions, or provided vessels etc. for this", ja: "滞在地域拡大許可のない外国人を集団で済州から他地域へ移動させた、または船舶などを提供した人", zh: "将未获滞留地区扩大许可的外国人集体转移到济州以外地区或提供船舶等", vi: "Đưa tập thể người nước ngoài chưa được phép ra khỏi Jeju sang khu vực khác hoặc cung cấp tàu thuyền cho việc đó" }),
    it("10-statecost", "Ⅲ2나(5)", { ko: "국가 비용으로 강제퇴거된 사람", en: "Deported at the state's expense", ja: "国の費用で強制退去された人", zh: "以国家费用被强制驱逐", vi: "Bị trục xuất bằng chi phí của nhà nước" }),
  ],
};

const PP: RSection = {
  id: "ban-permanent",
  tone: "high",
  badge: PERM,
  title: { ko: "입국금지 10년 이상(영구)", en: "10+ years (permanent) entry ban", ja: "入国禁止10年以上（永久）", zh: "禁止入境10年以上（永久）", vi: "Cấm nhập cảnh từ 10 năm (vĩnh viễn)" },
  intro: {
    ko: "아래 범죄는 기소유예 이상의 처분만 받아도 해당합니다.",
    en: "For the crimes below, even a suspended indictment or heavier disposition qualifies.",
    ja: "次の犯罪は起訴猶予以上の処分を受けただけで該当します。",
    zh: "以下犯罪只要受到缓予起诉以上处分即适用。",
    vi: "Với các tội dưới đây, chỉ cần bị xử lý từ mức đình chỉ truy tố có điều kiện trở lên là thuộc diện này.",
  },
  items: [
    it("p-insurrection", "Ⅲ2나(6)", { ko: "형법상 내란·외환의 죄", en: "Insurrection or foreign aggression offences under the Criminal Act", ja: "刑法上の内乱・外患の罪", zh: "刑法上的内乱罪·外患罪", vi: "Tội nổi loạn, tội liên quan ngoại xâm theo Bộ luật Hình sự" }),
    it("p-murder", "Ⅲ2나(6)", { ko: "살인, 강간·강제추행, 강도의 죄", en: "Murder, rape or indecent assault, and robbery", ja: "殺人、強姦・強制わいせつ、強盗の罪", zh: "杀人、强奸·强制猥亵、抢劫罪", vi: "Giết người, hiếp dâm hoặc cưỡng dâm, cướp tài sản" }),
    it("p-sexual", "Ⅲ2나(6)", { ko: "성폭력범죄 관련 법률 위반", en: "Violations of the laws on sexual violence crimes", ja: "性暴力犯罪関連法違反", zh: "违反性暴力犯罪相关法律", vi: "Vi phạm luật về tội phạm bạo lực tình dục" }),
    it("p-drugs", "Ⅲ2나(6)", { ko: "마약류 관리법 위반", en: "Violations of the Narcotics Control Act", ja: "麻薬類管理法違反", zh: "违反《毒品类管理法》", vi: "Vi phạm Luật quản lý ma túy" }),
    it("p-aggravated", "Ⅲ2나(6)", { ko: "특정범죄가중처벌법상 약취·유인, 상습 강도·절도, 강도상해 재범, 보복 범죄, 마약 사범", en: "Aggravated offences under the Act on Aggravated Punishment of Specific Crimes: kidnapping, habitual robbery or theft, repeat robbery-injury, retaliation crimes, drug crimes", ja: "特定犯罪加重処罰法上の略取・誘拐、常習強盗・窃盗、強盗傷害の再犯、報復犯罪、麻薬事犯", zh: "《特定犯罪加重处罚法》上的掠取·诱拐、惯犯抢劫·盗窃、抢劫伤害再犯、报复犯罪、毒品犯罪", vi: "Các tội theo Luật tăng nặng hình phạt tội phạm đặc định: bắt cóc, cướp/trộm có tính chất chuyên nghiệp, tái phạm cướp gây thương tích, trả thù, ma túy" }),
    it("p-natsec", "Ⅲ2나(6)", { ko: "국가보안법 위반", en: "Violations of the National Security Act", ja: "国家保安法違反", zh: "违反《国家保安法》", vi: "Vi phạm Luật An ninh quốc gia" }),
    it("p-gang", "Ⅲ2나(6)", { ko: "폭력행위처벌법상 범죄단체 구성·활동", en: "Forming or joining a criminal organisation under the Punishment of Violences Act", ja: "暴力行為等処罰法上の犯罪団体の構成・活動", zh: "《暴力行为等处罚法》上的组织·参加犯罪团体", vi: "Thành lập, tham gia tổ chức tội phạm theo Luật xử phạt hành vi bạo lực" }),
    it("p-health", "Ⅲ2나(6)", { ko: "보건범죄단속법 위반", en: "Violations of the Act on Special Measures for the Control of Public Health Crimes", ja: "保健犯罪取締特別措置法違反", zh: "违反《保健犯罪取缔特别措施法》", vi: "Vi phạm Luật biện pháp đặc biệt kiểm soát tội phạm y tế" }),
    it("p-breakout", "Ⅲ2나(6)", { ko: "보호시설을 부수거나 폭행·협박하거나 2명 이상 함께 도주한 피보호자", en: "Detainees who escaped by damaging the facility, using violence or threats, or together with others", ja: "保護施設を壊す、暴行・脅迫する、2人以上で一緒に逃走した被保護者", zh: "毁坏保护设施、施暴·威胁或2人以上共同逃跑的被保护人", vi: "Người bị tạm giữ bỏ trốn bằng cách phá cơ sở, dùng bạo lực, đe dọa hoặc cùng từ 2 người trở lên" }),
    it("p-escort", "Ⅲ2나(6)", { ko: "호송 중 폭행·협박하거나 2명 이상 함께 도주한 사람", en: "Used violence or threats, or escaped together with others, while under escort", ja: "護送中に暴行・脅迫し、または2人以上で一緒に逃走した人", zh: "押送中施暴·威胁或2人以上共同逃跑", vi: "Dùng bạo lực, đe dọa hoặc cùng từ 2 người bỏ trốn khi đang bị áp giải" }),
    it("p-rescue", "Ⅲ2나(6)", { ko: "보호·호송 중인 사람을 빼내거나 도주하게 한 사람", en: "Freed or helped escape a person in detention or under escort", ja: "保護・護送中の人を奪取し、または逃走させた人", zh: "劫夺或使被保护·押送中的人逃跑", vi: "Giải thoát hoặc giúp người đang bị tạm giữ, áp giải bỏ trốn" }),
    it("p-smuggle", "Ⅲ2나(6)", { ko: "영리 목적으로 집단 불법 입국을 시키거나 선박 등을 제공·알선한 사람", en: "For profit, smuggled groups into Korea or provided or brokered vessels etc.", ja: "営利目的で集団不法入国をさせ、または船舶などを提供・あっせんした人", zh: "以营利为目的组织集体非法入境或提供·介绍船舶等", vi: "Vì lợi nhuận, đưa người nhập cảnh trái phép theo nhóm hoặc cung cấp, môi giới tàu thuyền" }),
    it("p-hide", "Ⅲ2나(6)", { ko: "영리 목적으로 불법 입국자를 집단으로 숨기거나 도피시키려 교통수단을 제공·알선한 사람", en: "For profit, hid groups of illegal entrants or provided or brokered transport for their escape", ja: "営利目的で不法入国者を集団で隠匿し、または逃走のための交通手段を提供・あっせんした人", zh: "以营利为目的集体藏匿非法入境者或为其逃避提供·介绍交通工具", vi: "Vì lợi nhuận, che giấu người nhập cảnh trái phép theo nhóm hoặc cung cấp, môi giới phương tiện cho họ trốn" }),
    it("p-jeju", "Ⅲ2나(6)", { ko: "영리 목적으로 체류지역 확대허가 없는 외국인을 집단으로 제주 밖으로 옮기거나 선박 등을 제공한 사람", en: "For profit, moved groups of foreigners without permission out of Jeju or provided vessels etc.", ja: "営利目的で滞在地域拡大許可のない外国人を集団で済州の外へ移動させ、または船舶などを提供した人", zh: "以营利为目的将未获滞留地区扩大许可的外国人集体转移出济州或提供船舶等", vi: "Vì lợi nhuận, đưa tập thể người nước ngoài chưa được phép ra khỏi Jeju hoặc cung cấp tàu thuyền" }),
  ],
};

const OTHER: RSection = {
  id: "other-rules",
  tone: "info",
  title: { ko: "그 밖의 기준", en: "Other rules", ja: "その他の基準", zh: "其他标准", vi: "Các quy tắc khác" },
  items: [
    it("o-deport-short", "Ⅲ2다", { ko: "불법체류 등 위반 기간이 6개월 미만이어도 강제퇴거명령을 받으면 1년(출국명령은 제외)", en: "Even with less than 6 months of violation, a deportation order brings a 1-year ban (not for departure orders)", ja: "不法滞在などの違反期間が6か月未満でも、強制退去命令を受ければ1年（出国命令は除く）", zh: "即使非法滞留等违法期间未满6个月，受强制驱逐命令者禁止1年（出境命令除外）", vi: "Dù vi phạm dưới 6 tháng, bị lệnh trục xuất vẫn bị cấm 1 năm (không áp dụng với lệnh xuất cảnh)" }, { badge: Y(1) }),
    it("o-repeat", "Ⅲ2다", { ko: "벌금 500만원 미만이라도 최근 5년 벌금 합계가 500만원 이상이거나, 최근 5년 범죄가 3회 이상이면 1년", en: "Even with a fine under KRW 5 million, a 1-year ban applies if fines in the last 5 years total KRW 5 million or more, or there were 3 or more offences in 5 years", ja: "罰金500万ウォン未満でも、直近5年の罰金合計が500万ウォン以上、または直近5年に犯罪が3回以上なら1年", zh: "即使罚金未满500万韩元，近5年罚金合计500万韩元以上或近5年犯罪3次以上者禁止1年", vi: "Dù phạt dưới 5 triệu won, nếu tổng tiền phạt 5 năm gần nhất từ 5 triệu won hoặc phạm tội từ 3 lần trong 5 năm thì bị cấm 1 năm" }, { badge: Y(1) }),
    it("o-discretion", "Ⅲ2다", { ko: "나이, 성행, 범죄 동기·결과·횟수, 사회적 영향, 인도적 사유, 체류 실태를 종합해 기준과 다르게 정할 수 있음(사전 승인 필요)", en: "The period may be set differently after weighing age, conduct, motive, outcome and number of offences, social impact, humanitarian grounds and the person's stay (with prior ministerial approval)", ja: "年齢、素行、犯罪の動機・結果・回数、社会的影響、人道的事由、滞在の実態を総合して基準と異なる期間にできる（事前承認が必要）", zh: "可综合年龄、品行、犯罪动机·结果·次数、社会影响、人道事由、滞留实态，另定与标准不同的期间（需事先批准）", vi: "Có thể định khác tiêu chuẩn sau khi xem xét tuổi, hạnh kiểm, động cơ, hậu quả, số lần phạm tội, ảnh hưởng xã hội, lý do nhân đạo và thực tế cư trú (cần phê duyệt trước)" }),
    it("o-overlap", "Ⅲ2다", { ko: "금지 기간이 겹치면 더 긴 기간을 적용", en: "Where ban periods overlap, the longer one applies", ja: "禁止期間が重なる場合は長い方を適用", zh: "禁止期间重叠时适用较长的期间", vi: "Nếu các thời hạn cấm trùng nhau, áp dụng thời hạn dài hơn" }),
    it("o-forged", "Ⅲ3나(3)", { ko: "위조·변조 여권(사증)을 쓴 사람의 실제 신원이 확인되면 실제 신원으로 10년", en: "If the real identity of someone who used a forged or altered passport (visa) is confirmed, 10 years under the real identity", ja: "偽造・変造旅券（査証）を使った人の実際の身元が確認されれば、実際の身元で10年", zh: "使用伪造·变造护照（签证）者的真实身份得到确认时，以真实身份禁止10年", vi: "Nếu xác định được danh tính thật của người dùng hộ chiếu (thị thực) giả, cấm 10 năm theo danh tính thật" }, { badge: Y(10) }),
  ],
};

const COUNT: RSection = {
  id: "counting",
  tone: "info",
  title: { ko: "기간은 언제부터 세나", en: "When the period starts", ja: "期間はいつから数えるか", zh: "期间从何时起算", vi: "Thời hạn tính từ khi nào" },
  items: [
    it("c-minister", "Ⅲ2라", { ko: "법무부장관이 금지를 정한 경우: 금지 결정일(첫날 포함)부터", en: "Bans decided by the Minister of Justice: from the decision date (counting the first day)", ja: "法務部長官が禁止を決めた場合：禁止決定日（初日を含む）から", zh: "法务部长官决定禁止的：自禁止决定日（含首日）起", vi: "Lệnh cấm do Bộ trưởng Tư pháp quyết định: tính từ ngày quyết định (kể cả ngày đầu)" }),
    it("c-office", "Ⅲ2라", { ko: "출입국·외국인관서가 정한 경우: 강제퇴거 집행일(출국일)부터, 공항·항만에서 입국이 거부된 사람은 입국불허일부터", en: "Bans decided by an immigration office: from the day of removal (departure); for those refused entry at an airport or port, from the refusal date", ja: "出入国・外国人官署が決めた場合：強制退去の執行日（出国日）から、空港・港で入国を拒否された人は入国不許可日から", zh: "出入境·外国人管理机关决定的：自强制驱逐执行日（出境日）起；在机场·港口被拒入境者自拒绝入境之日起", vi: "Lệnh cấm do cơ quan xuất nhập cảnh quyết định: tính từ ngày thi hành trục xuất (ngày xuất cảnh); người bị từ chối nhập cảnh tại sân bay, cảng tính từ ngày bị từ chối" }),
    it("c-left", "Ⅲ3나(2)", { ko: "규제 전에 이미 출국한 형사범: 판결 확정 뒤 처음 출국한 날로 거슬러 셈", en: "Criminal offenders who left before a ban was entered: counted back to the first departure after the judgment became final", ja: "規制前にすでに出国した刑事犯：判決確定後に初めて出国した日にさかのぼって数える", zh: "在限制前已出境的刑事犯：追溯至判决确定后首次出境之日起算", vi: "Người phạm tội hình sự đã xuất cảnh trước khi bị cấm: tính lùi về ngày xuất cảnh đầu tiên sau khi bản án có hiệu lực" }),
    it("c-end", "Ⅲ5가", { ko: "금지 기간이 끝나는 날 24시에 자동으로 풀림", en: "The ban is lifted automatically at midnight on its last day", ja: "禁止期間が終わる日の24時に自動的に解除", zh: "禁止期间届满当日24时自动解除", vi: "Lệnh cấm tự động hết hiệu lực lúc 24 giờ ngày cuối cùng" }),
  ],
};

const RELIEF: RSection = {
  id: "voluntary",
  tone: "low",
  title: {
    ko: "스스로 출국하면: 유예·감경",
    en: "Leaving voluntarily: deferral or reduction",
    ja: "自ら出国した場合：猶予・軽減",
    zh: "自行出境时：暂缓·减轻",
    vi: "Tự nguyện xuất cảnh: hoãn hoặc giảm",
  },
  intro: {
    ko: "스스로 출국하는 사람은 관서장이 아래 기준으로 입국금지를 미루거나(유예) 줄일(감경) 수 있습니다. 다만 한국인의 배우자·외국국적동포가 아닌 사람이 출국명령 기한을 넘겨 출국하면 적용되지 않습니다.",
    en: "For people who leave voluntarily, the office may defer or reduce the ban as below. This does not apply to people other than spouses of Koreans or overseas Koreans who leave after their departure-order deadline has passed.",
    ja: "自ら出国する人については、官署長が次の基準で入国禁止を猶予または軽減することができます。ただし韓国人の配偶者・外国国籍同胞以外の人が出国命令の期限を過ぎて出国した場合は適用されません。",
    zh: "自行出境者，管理机关负责人可按下列标准暂缓或减轻禁止入境。但韩国人配偶·外国国籍同胞以外的人超过出境命令期限后出境的，不适用。",
    vi: "Với người tự nguyện xuất cảnh, cơ quan có thể hoãn hoặc giảm lệnh cấm theo tiêu chuẩn dưới đây. Không áp dụng cho người không phải vợ/chồng người Hàn hoặc kiều bào gốc Hàn mà xuất cảnh sau khi quá hạn lệnh xuất cảnh.",
  },
  items: [
    it("v-defer-1y", "Ⅲ4가", { ko: "단순 불법체류(불법취업 포함) 기간 1년 미만", en: "Simple overstay (including unauthorized work) of under 1 year", ja: "単純不法滞在（不法就労を含む）期間1年未満", zh: "单纯非法滞留（含非法就业）未满1年", vi: "Ở quá hạn đơn thuần (kể cả làm việc trái phép) dưới 1 năm" }, { badge: DEFER }),
    it("v-defer-dongpo", "Ⅲ4가", { ko: "외국국적동포: 단순 불법체류 3년 미만 또는 범칙금 1,000만원 미만", en: "Overseas Koreans: simple overstay under 3 years, or an immigration fine under KRW 10 million", ja: "外国国籍同胞：単純不法滞在3年未満、または犯則金1,000万ウォン未満", zh: "外国国籍同胞：单纯非法滞留未满3年，或犯则金未满1,000万韩元", vi: "Kiều bào gốc Hàn: ở quá hạn đơn thuần dưới 3 năm, hoặc bị phạt dưới 10 triệu won" }, { badge: DEFER }),
    it("v-red-1y", "Ⅲ4가", { ko: "단순 불법체류 기간 1년 이상 3년 미만", en: "Simple overstay of 1 year to under 3 years", ja: "単純不法滞在期間1年以上3年未満", zh: "单纯非法滞留1年以上未满3年", vi: "Ở quá hạn đơn thuần từ 1 năm đến dưới 3 năm" }, { badge: Y(1) }),
    it("v-red-dongpo-3y", "Ⅲ4가", { ko: "외국국적동포: 단순 불법체류 3년 이상", en: "Overseas Koreans: simple overstay of 3 years or more", ja: "外国国籍同胞：単純不法滞在3年以上", zh: "外国国籍同胞：单纯非法滞留3年以上", vi: "Kiều bào gốc Hàn: ở quá hạn đơn thuần từ 3 năm" }, { badge: Y(1) }),
    it("v-red-dongpo-doc", "Ⅲ4가", { ko: "외국국적동포: 위변조 여권 사용·허위 초청 등 출입국사범(알선·교사·방조 포함)", en: "Overseas Koreans: immigration offences such as using forged passports or false invitations (including brokering, inducing or aiding)", ja: "外国国籍同胞：偽変造旅券の使用・虚偽招へいなどの出入国事犯（あっせん・教唆・幇助を含む）", zh: "外国国籍同胞：使用伪变造护照·虚假邀请等出入境违法（含介绍·教唆·帮助）", vi: "Kiều bào gốc Hàn: vi phạm xuất nhập cảnh như dùng hộ chiếu giả, mời giả mạo (kể cả môi giới, xúi giục, giúp sức)" }, { badge: Y(1) }),
    it("v-red-dongpo-fine", "Ⅲ4가", { ko: "외국국적동포: 범칙금 1,000만원 이상", en: "Overseas Koreans: immigration fine of KRW 10 million or more", ja: "外国国籍同胞：犯則金1,000万ウォン以上", zh: "外国国籍同胞：犯则金1,000万韩元以上", vi: "Kiều bào gốc Hàn: bị phạt từ 10 triệu won" }, { badge: Y(1) }),
    it("v-red-2y", "Ⅲ4가", { ko: "단순 불법체류 기간 3년 이상", en: "Simple overstay of 3 years or more", ja: "単純不法滞在期間3年以上", zh: "单纯非法滞留3年以上", vi: "Ở quá hạn đơn thuần từ 3 năm" }, { badge: Y(2) }),
    it("v-defer-age", "Ⅲ4나", { ko: "만 17세 미만·만 65세 이상인 출입국사범(형사범·밀입국·위변조 여권 사용자 제외)", en: "Immigration offenders under 17 or 65 and over (excluding criminal offenders, smuggled entrants and users of forged passports)", ja: "満17歳未満・満65歳以上の出入国事犯（刑事犯・密入国・偽変造旅券使用者を除く）", zh: "未满17周岁·65周岁以上的出入境违法者（刑事犯·偷渡·使用伪变造护照者除外）", vi: "Người vi phạm xuất nhập cảnh dưới 17 tuổi hoặc từ 65 tuổi (trừ phạm tội hình sự, nhập cảnh lậu, dùng hộ chiếu giả)" }, { badge: DEFER }),
    it("v-defer-spouse", "Ⅲ4나", { ko: "한국인의 배우자인 출입국사범(형사범·밀입국·위변조 여권 사용자 제외)", en: "Immigration offenders who are spouses of Korean nationals (excluding criminal offenders, smuggled entrants and users of forged passports)", ja: "韓国人の配偶者である出入国事犯（刑事犯・密入国・偽変造旅券使用者を除く）", zh: "身为韩国人配偶的出入境违法者（刑事犯·偷渡·使用伪变造护照者除外）", vi: "Người vi phạm xuất nhập cảnh là vợ/chồng của công dân Hàn Quốc (trừ phạm tội hình sự, nhập cảnh lậu, dùng hộ chiếu giả)" }, { badge: DEFER }),
  ],
};

const VISA_REG: RSection = {
  id: "visa-regulation",
  tone: "mid",
  title: {
    ko: "입국금지 대신 사증발급이 막히는 경우",
    en: "When visa issuance is blocked instead of entry",
    ja: "入国禁止の代わりに査証発給が止まる場合",
    zh: "以限制签证发放代替禁止入境的情形",
    vi: "Khi bị chặn cấp thị thực thay vì cấm nhập cảnh",
  },
  intro: {
    ko: "입국금지 사유에는 해당하지 않을 때 보충적으로 씁니다. 이 경우 법무부장관 승인을 받은 사증이 있어야 입국할 수 있습니다.",
    en: "Used as a supplementary measure where no entry ban ground applies. In that case, entry requires a visa approved by the Minister of Justice.",
    ja: "入国禁止事由に当たらない場合に補充的に用いられます。この場合、法務部長官の承認を受けた査証がなければ入国できません。",
    zh: "不符合禁止入境事由时作为补充措施适用。此时须持有经法务部长官批准的签证才能入境。",
    vi: "Được dùng bổ sung khi không thuộc căn cứ cấm nhập cảnh. Khi đó phải có thị thực được Bộ trưởng Tư pháp phê duyệt mới nhập cảnh được.",
  },
  items: [
    it("vr-falsedoc", "Ⅳ1", { ko: "사증·사증발급인정서를 받으려고 허위 서류(허위 학위증·졸업증명서·혼인관계증명서 등)를 낸 사람과 이를 알선·교사·방조한 사람", en: "Submitted false documents (fake degrees, graduation certificates, marriage certificates, etc.) to obtain a visa or visa issuance certificate, or brokered, induced or aided this", ja: "査証・査証発給認定書を得るため虚偽書類（偽の学位証・卒業証明書・婚姻関係証明書など）を出した人と、これをあっせん・教唆・幇助した人", zh: "为取得签证·签证发放认定书提交虚假材料（假学位证·毕业证明·婚姻关系证明等）者及其介绍·教唆·帮助者", vi: "Nộp giấy tờ giả (bằng cấp, giấy tốt nghiệp, giấy chứng nhận hôn nhân giả...) để xin thị thực hoặc giấy chứng nhận cấp thị thực, hoặc môi giới, xúi giục, giúp sức" }, { badge: { ko: "3년 이내", en: "Up to 3 years", ja: "3年以内", zh: "3年以内", vi: "Tối đa 3 năm" } }),
    it("vr-agency", "Ⅳ1", { ko: "재외공관장 등 관계기관이 사증발급 규제를 요청한 사람", en: "Persons for whom a diplomatic mission or other agency requested a visa restriction", ja: "在外公館長など関係機関が査証発給規制を要請した人", zh: "驻外使领馆负责人等有关机关请求限制签证发放的人", vi: "Người bị cơ quan đại diện ngoại giao hoặc cơ quan liên quan đề nghị hạn chế cấp thị thực" }, { badge: { ko: "협의 기간", en: "As agreed", ja: "協議期間", zh: "协商期间", vi: "Theo thỏa thuận" } }),
    it("vr-other", "Ⅳ1", { ko: "그 밖에 비슷한 사유로 사증발급을 막을 필요가 있는 사람", en: "Others for whom a visa restriction is needed for similar reasons", ja: "その他類似の事由で査証発給を規制する必要がある人", zh: "其他因类似事由需限制签证发放的人", vi: "Những người khác cần hạn chế cấp thị thực vì lý do tương tự" }, { badge: { ko: "최소 기간", en: "Minimum needed", ja: "必要最小限", zh: "必要最短", vi: "Mức tối thiểu" } }),
  ],
};

export const EB_SECTIONS: RSection[] = [LAW_GROUNDS, AGENCY, P1, P2, P3, P5, P10, PP, OTHER, COUNT, RELIEF, VISA_REG];

/** 빠른 찾기(모바일 카드) — 위 섹션 항목을 상황별로 다시 묶은 길잡이. 항목 수 셈에는 넣지 않는다. */
export type QuickRow = { cond: T; period: T; to: string };
export type QuickGroup = { id: string; title: T; rows: QuickRow[] };

export const EB_QUICK: QuickGroup[] = [
  {
    id: "q-overstay",
    title: { ko: "불법체류 기간별", en: "By length of overstay", ja: "不法滞在の期間別", zh: "按非法滞留期间", vi: "Theo thời gian ở quá hạn" },
    rows: [
      { cond: { ko: "6개월 미만 + 강제퇴거", en: "Under 6 months + deportation", ja: "6か月未満＋強制退去", zh: "未满6个月＋强制驱逐", vi: "Dưới 6 tháng + trục xuất" }, period: Y(1), to: "o-deport-short" },
      { cond: { ko: "6개월~1년 미만", en: "6 months – under 1 year", ja: "6か月〜1年未満", zh: "6个月～未满1年", vi: "6 tháng – dưới 1 năm" }, period: Y(1), to: "1-overstay" },
      { cond: { ko: "1년~3년 미만", en: "1 – under 3 years", ja: "1年〜3年未満", zh: "1年～未满3年", vi: "1 – dưới 3 năm" }, period: Y(2), to: "2-overstay" },
      { cond: { ko: "3년~5년 미만", en: "3 – under 5 years", ja: "3年〜5年未満", zh: "3年～未满5年", vi: "3 – dưới 5 năm" }, period: Y(3), to: "3-overstay" },
      { cond: { ko: "5년 이상", en: "5 years or more", ja: "5年以上", zh: "5年以上", vi: "Từ 5 năm" }, period: Y(5), to: "5-overstay" },
      { cond: { ko: "스스로 출국, 1년 미만", en: "Left voluntarily, under 1 year", ja: "自ら出国、1年未満", zh: "自行出境，未满1年", vi: "Tự xuất cảnh, dưới 1 năm" }, period: DEFER, to: "v-defer-1y" },
      { cond: { ko: "스스로 출국, 1년~3년 미만", en: "Left voluntarily, 1 – under 3 years", ja: "自ら出国、1年〜3年未満", zh: "自行出境，1年～未满3年", vi: "Tự xuất cảnh, 1 – dưới 3 năm" }, period: Y(1), to: "v-red-1y" },
      { cond: { ko: "스스로 출국, 3년 이상", en: "Left voluntarily, 3 years or more", ja: "自ら出国、3年以上", zh: "自行出境，3年以上", vi: "Tự xuất cảnh, từ 3 năm" }, period: Y(2), to: "v-red-2y" },
    ],
  },
  {
    id: "q-fine",
    title: { ko: "형사 벌금별", en: "By criminal fine", ja: "刑事罰金の額別", zh: "按刑事罚金", vi: "Theo mức phạt tiền hình sự" },
    rows: [
      { cond: { ko: "500만원 미만, 5년 합계 500만원↑ 또는 3회↑", en: "Under KRW 5M, but ≥ 5M total or 3+ offences in 5 years", ja: "500万ウォン未満、5年合計500万以上または3回以上", zh: "未满500万，5年合计500万以上或3次以上", vi: "Dưới 5 triệu, nhưng 5 năm tổng ≥ 5 triệu hoặc ≥ 3 lần" }, period: Y(1), to: "o-repeat" },
      { cond: { ko: "500만~1,000만원 미만", en: "KRW 5M – under 10M", ja: "500万〜1,000万ウォン未満", zh: "500万～未满1,000万韩元", vi: "5 – dưới 10 triệu won" }, period: Y(1), to: "1-crim" },
      { cond: { ko: "1,000만~2,000만원 미만", en: "KRW 10M – under 20M", ja: "1,000万〜2,000万ウォン未満", zh: "1,000万～未满2,000万韩元", vi: "10 – dưới 20 triệu won" }, period: Y(2), to: "2-crim" },
      { cond: { ko: "2,000만원 이상", en: "KRW 20M or more", ja: "2,000万ウォン以上", zh: "2,000万韩元以上", vi: "Từ 20 triệu won" }, period: Y(3), to: "3-crim" },
    ],
  },
  {
    id: "q-prison",
    title: { ko: "징역·금고 형량별", en: "By prison sentence", ja: "懲役・禁錮の刑期別", zh: "按徒刑·禁锢刑期", vi: "Theo mức án tù" },
    rows: [
      { cond: { ko: "5년 미만(집행유예 포함)", en: "Under 5 years (incl. suspended)", ja: "5年未満（執行猶予を含む）", zh: "未满5年（含缓刑）", vi: "Dưới 5 năm (kể cả án treo)" }, period: Y(5), to: "5-crim" },
      { cond: { ko: "5년 이상(집행유예 포함)", en: "5 years or more (incl. suspended)", ja: "5年以上（執行猶予を含む）", zh: "5年以上（含缓刑）", vi: "Từ 5 năm (kể cả án treo)" }, period: Y(10), to: "10-crim" },
      { cond: { ko: "살인·강도·성범죄·마약 등(기소유예 이상)", en: "Murder, robbery, sex or drug crimes etc. (suspended indictment or heavier)", ja: "殺人・強盗・性犯罪・薬物など（起訴猶予以上）", zh: "杀人·抢劫·性犯罪·毒品等（缓予起诉以上）", vi: "Giết người, cướp, tội tình dục, ma túy... (từ đình chỉ truy tố có điều kiện)" }, period: PERM, to: "p-murder" },
    ],
  },
  {
    id: "q-notice",
    title: { ko: "출입국 범칙금별", en: "By immigration fine notice", ja: "出入国犯則金の額別", zh: "按出入境犯则金", vi: "Theo mức phạt xuất nhập cảnh" },
    rows: [
      { cond: { ko: "500만~700만원 미만", en: "KRW 5M – under 7M", ja: "500万〜700万ウォン未満", zh: "500万～未满700万韩元", vi: "5 – dưới 7 triệu won" }, period: Y(1), to: "1-notice" },
      { cond: { ko: "700만~1,000만원 미만", en: "KRW 7M – under 10M", ja: "700万〜1,000万ウォン未満", zh: "700万～未满1,000万韩元", vi: "7 – dưới 10 triệu won" }, period: Y(2), to: "2-notice" },
      { cond: { ko: "1,000만원 이상", en: "KRW 10M or more", ja: "1,000万ウォン以上", zh: "1,000万韩元以上", vi: "Từ 10 triệu won" }, period: Y(3), to: "3-notice" },
    ],
  },
  {
    id: "q-order",
    title: { ko: "출국명령·강제퇴거", en: "Departure order or deportation", ja: "出国命令・強制退去", zh: "出境命令·强制驱逐", vi: "Lệnh xuất cảnh hoặc trục xuất" },
    rows: [
      { cond: { ko: "강제퇴거명령을 받고 출국(법률)", en: "Left under a deportation order (by law)", ja: "強制退去命令を受けて出国（法律）", zh: "受强制驱逐命令出境（法律）", vi: "Xuất cảnh theo lệnh trục xuất (theo luật)" }, period: { ko: "5년 동안 금지 사유", en: "Ban ground for 5 years", ja: "5年間は禁止事由", zh: "5年内属禁止事由", vi: "Là căn cứ cấm trong 5 năm" }, to: "g6" },
      { cond: { ko: "국가 비용으로 강제퇴거", en: "Deported at state expense", ja: "国の費用で強制退去", zh: "以国家费用强制驱逐", vi: "Trục xuất bằng chi phí nhà nước" }, period: Y(10), to: "10-statecost" },
      { cond: { ko: "출국명령은 위 위반 유형·기간 기준을 따름", en: "Departure orders follow the violation and period standards above", ja: "出国命令は上の違反類型・期間の基準による", zh: "出境命令按上述违法类型·期间标准", vi: "Lệnh xuất cảnh theo các tiêu chuẩn loại vi phạm và thời hạn ở trên" }, period: { ko: "위반별", en: "By violation", ja: "違反別", zh: "按违法类型", vi: "Theo vi phạm" }, to: "ban-1y" },
    ],
  },
];

export const EB_FAQ: RFaq[] = [
  {
    q: { ko: "불법체류 2년 하고 스스로 출국하면 입국금지가 몇 년인가요?", en: "If I overstayed 2 years and leave voluntarily, how long is the entry ban?", ja: "不法滞在2年で自ら出国したら、入国禁止は何年ですか？", zh: "非法滞留2年后自行出境，会被禁止入境几年？", vi: "Nếu ở quá hạn 2 năm rồi tự xuất cảnh, tôi bị cấm nhập cảnh bao lâu?" },
    a: { ko: "실무 기준으로 단순 불법체류 1년 이상 3년 미만이면 스스로 출국할 때 1년으로 줄여 주는 기준이 있고, 적발되어 처분을 받으면 2년이 기준입니다. 실제 기간은 위반 경위와 출국 방식에 따라 달라질 수 있으니 출국 전에 관할 관서에서 확인하세요.", en: "Under the practical standards, a simple overstay of 1 to under 3 years can be reduced to 1 year when you leave voluntarily, while 2 years is the standard if you are caught and receive a disposition. The actual period can vary with the circumstances and the way you leave, so check with the immigration office before departing.", ja: "実務基準では、単純不法滞在1年以上3年未満で自ら出国すると1年に軽減する基準があり、摘発されて処分を受けると2年が基準です。実際の期間は違反の経緯や出国の仕方により変わりうるので、出国前に管轄官署で確認してください。", zh: "按实务标准，单纯非法滞留1年以上未满3年，自行出境时有减为1年的标准；被查获并受处分则以2年为标准。实际期间可能因违法经过和出境方式而不同，请在出境前向管辖机关确认。", vi: "Theo tiêu chuẩn thực tiễn, ở quá hạn đơn thuần từ 1 đến dưới 3 năm thì khi tự xuất cảnh có thể được giảm còn 1 năm; nếu bị phát hiện và xử lý thì tiêu chuẩn là 2 năm. Thời hạn thực tế có thể khác tùy hoàn cảnh và cách xuất cảnh, hãy hỏi cơ quan xuất nhập cảnh trước khi rời đi." },
  },
  {
    q: { ko: "강제퇴거되면 무조건 5년 동안 못 들어오나요?", en: "If I am deported, am I automatically barred for 5 years?", ja: "強制退去されたら必ず5年間入国できませんか？", zh: "被强制驱逐后一定5年不能入境吗？", vi: "Bị trục xuất thì chắc chắn không được vào Hàn Quốc trong 5 năm?" },
    a: { ko: "법률은 강제퇴거명령을 받고 출국한 뒤 5년이 지나지 않은 사람을 입국금지 사유로 정하고 있습니다. 실제 금지 기간은 위반 내용에 따라 정해지며 더 길어질 수도 있습니다. 본인의 기간은 처분 통지서나 관할 기관에서 확인해야 합니다.", en: "The law makes 'less than 5 years since leaving under a deportation order' a ground for an entry ban. The actual period is set according to the violation and can be longer. Check your own period in the disposition notice or with the competent authority.", ja: "法律は、強制退去命令を受けて出国してから5年が経っていない人を入国禁止事由と定めています。実際の禁止期間は違反内容により決まり、さらに長くなることもあります。ご自身の期間は処分通知書や管轄機関で確認してください。", zh: "法律将受强制驱逐命令出境后未满5年的人规定为禁止入境事由。实际禁止期间根据违法内容确定，也可能更长。本人的期间请通过处分通知书或管辖机关确认。", vi: "Luật quy định người xuất cảnh theo lệnh trục xuất chưa đủ 5 năm là căn cứ cấm nhập cảnh. Thời hạn thực tế tùy vào vi phạm và có thể dài hơn. Hãy kiểm tra thời hạn của bạn trong thông báo xử lý hoặc tại cơ quan có thẩm quyền." },
  },
  {
    q: { ko: "출국명령과 강제퇴거는 입국금지 기간이 다른가요?", en: "Do a departure order and a deportation order lead to different ban periods?", ja: "出国命令と強制退去で入国禁止期間は違いますか？", zh: "出境命令和强制驱逐的禁止入境期间不同吗？", vi: "Lệnh xuất cảnh và lệnh trục xuất có thời hạn cấm khác nhau không?" },
    a: { ko: "둘 다 위반 유형과 기간에 따른 실무 기준을 따르지만, 강제퇴거는 법률상 출국 후 5년 동안 입국금지 사유가 되고 위반 기간이 6개월 미만이어도 1년 기준이 적용됩니다. 출국명령은 정해진 기한 안에 스스로 출국하는 처분이라 유예·감경 기준을 적용받을 여지가 있습니다.", en: "Both follow practical standards based on the type and length of violation, but a deportation order is by law a ban ground for 5 years after departure, and the 1-year standard applies even if the violation lasted under 6 months. A departure order means leaving on your own by a deadline, so deferral or reduction may be available.", ja: "どちらも違反類型と期間による実務基準に従いますが、強制退去は法律上出国後5年間入国禁止事由となり、違反期間が6か月未満でも1年の基準が適用されます。出国命令は期限内に自ら出国する処分なので、猶予・軽減の基準が適用される余地があります。", zh: "两者都按违法类型和期间的实务标准，但强制驱逐依法在出境后5年内属禁止入境事由，即使违法期间未满6个月也适用1年标准。出境命令是在期限内自行出境的处分，有适用暂缓·减轻标准的余地。", vi: "Cả hai đều theo tiêu chuẩn thực tiễn dựa trên loại và thời gian vi phạm, nhưng lệnh trục xuất theo luật là căn cứ cấm trong 5 năm sau khi xuất cảnh, và áp dụng mức 1 năm dù vi phạm dưới 6 tháng. Lệnh xuất cảnh là tự rời đi trong thời hạn, nên có khả năng được hoãn hoặc giảm." },
  },
  {
    q: { ko: "입국금지 기간이 끝나기 전에 풀 수 있나요?", en: "Can a ban be lifted before it ends?", ja: "入国禁止期間が終わる前に解除できますか？", zh: "禁止入境期间届满前可以解除吗？", vi: "Có thể được gỡ lệnh cấm trước khi hết hạn không?" },
    a: { ko: "국익이나 인도적 사유(한국인 배우자와의 혼인생활, 국내 생활기반, 치료·소송 등)가 인정되면 법무부장관이 기간 만료 전에 해제하거나 일시적으로 해제할 수 있습니다. 신청 방법과 준비 서류는 입국금지 해제 신청 안내를 참고하세요.", en: "If national-interest or humanitarian grounds are recognised (marriage to a Korean, life base in Korea, medical treatment, litigation, etc.), the Minister of Justice may lift the ban early or temporarily. See our guide on applying to lift an entry ban for the procedure and documents.", ja: "国益や人道的事由（韓国人配偶者との婚姻生活、国内の生活基盤、治療・訴訟など）が認められれば、法務部長官が期間満了前に解除または一時解除することができます。申請方法と準備書類は入国禁止解除申請の案内をご覧ください。", zh: "如认定有国家利益或人道事由（与韩国人配偶的婚姻生活、在韩生活基础、治疗·诉讼等），法务部长官可在期满前解除或临时解除。申请方法和准备材料请参阅禁止入境解除申请指南。", vi: "Nếu có lý do lợi ích quốc gia hoặc nhân đạo (hôn nhân với người Hàn, nền tảng sinh sống tại Hàn, điều trị, tố tụng...), Bộ trưởng Tư pháp có thể gỡ lệnh cấm sớm hoặc tạm thời. Xem hướng dẫn xin gỡ lệnh cấm nhập cảnh để biết thủ tục và hồ sơ." },
  },
];

export const EB_UI: Record<string, T> = {
  home: { ko: "홈", en: "Home", ja: "ホーム", zh: "首页", vi: "Trang chủ" },
  h1: {
    ko: "입국금지 기간 기준 — 사유별로 몇 년 동안 입국이 제한되나",
    en: "Korea Entry Ban Periods — How Many Years for Each Reason",
    ja: "入国禁止期間の基準 — 事由ごとに何年入国が制限されるか",
    zh: "禁止入境期间标准 — 各事由会被限制入境几年",
    vi: "Thời hạn cấm nhập cảnh Hàn Quốc — Mỗi lý do bị cấm bao nhiêu năm",
  },
  crumb: { ko: "입국금지 기간", en: "Entry ban periods", ja: "入国禁止期間", zh: "禁止入境期间", vi: "Thời hạn cấm nhập cảnh" },
  title: {
    ko: "입국금지 기간 기준 — 불법체류·벌금·형량별 1년~영구 | Law in Korea",
    en: "Korea Entry Ban Periods — Overstay, Fines and Sentences, 1 Year to Permanent",
    ja: "入国禁止期間の基準 — 不法滞在・罰金・刑期別1年〜永久 | Law in Korea",
    zh: "韩国禁止入境期间标准 — 按非法滞留·罚金·刑期 1年至永久 | Law in Korea",
    vi: "Thời hạn cấm nhập cảnh Hàn Quốc — ở quá hạn, tiền phạt, án tù: 1 năm đến vĩnh viễn",
  },
  description: {
    ko: "입국금지 기간이 몇 년인지 불법체류 기간·벌금액·형량·범칙금별로 찾아보세요. 출국명령·강제퇴거 후 1년·2년·3년·5년·10년·영구 기준과 자진출국 유예·감경, 기간 계산법을 표로 안내합니다.",
    en: "Find how long a Korean entry ban lasts by overstay length, fine, prison sentence or immigration fine. Covers 1, 2, 3, 5, 10-year and permanent bans after departure or deportation orders, voluntary-departure relief and how the period is counted.",
    ja: "入国禁止期間が何年かを、不法滞在期間・罰金額・刑期・犯則金別に探せます。出国命令・強制退去後の1年・2年・3年・5年・10年・永久の基準、自ら出国した場合の猶予・軽減、期間の数え方を表で案内します。",
    zh: "按非法滞留期间、罚金额、刑期、犯则金查找禁止入境期间。以表格介绍出境命令·强制驱逐后的1年·2年·3年·5年·10年·永久标准、自行出境的暂缓·减轻及期间计算方法。",
    vi: "Tra cứu thời hạn cấm nhập cảnh Hàn Quốc theo thời gian ở quá hạn, mức phạt, án tù hoặc phạt xuất nhập cảnh. Gồm mức 1, 2, 3, 5, 10 năm và vĩnh viễn sau lệnh xuất cảnh, trục xuất, cách hoãn/giảm khi tự xuất cảnh và cách tính thời hạn.",
  },
  lead: {
    ko: "입국금지 기간은 법률에 직접 적힌 강제퇴거 후 5년을 빼면 법무부 실무 기준으로 정해집니다. 아래 기간은 실무 기준이며 개별 사안과 현행 기준에 따라 달라질 수 있습니다. 내 상황에 가까운 줄부터 찾아보세요.",
    en: "Apart from the 5 years after deportation written into the law, entry ban periods are set by Ministry of Justice practice. The periods below are practical standards and may differ depending on the case and current standards. Start with the row closest to your situation.",
    ja: "入国禁止期間は、法律に直接書かれた強制退去後5年を除き、法務部の実務基準で決まります。下の期間は実務基準であり、個別の事案や現行の基準により異なることがあります。ご自身の状況に近い行から探してください。",
    zh: "除法律直接写明的强制驱逐后5年外，禁止入境期间按法务部实务标准确定。以下期间为实务标准，可能因个案及现行标准而不同。请先找与您情况最接近的一行。",
    vi: "Ngoài mức 5 năm sau khi bị trục xuất được ghi trong luật, thời hạn cấm nhập cảnh do thực tiễn của Bộ Tư pháp quy định. Các thời hạn dưới đây là tiêu chuẩn thực tiễn và có thể khác tùy từng vụ việc và tiêu chuẩn hiện hành. Hãy bắt đầu từ dòng gần nhất với tình huống của bạn.",
  },
  summary: {
    ko: "기준 {n}가지 · 1년부터 영구까지",
    en: "{n} rules · from 1 year to permanent",
    ja: "基準 {n}項目 · 1年から永久まで",
    zh: "标准 {n}项 · 从1年到永久",
    vi: "{n} quy tắc · từ 1 năm đến vĩnh viễn",
  },
  quickTitle: { ko: "내 상황으로 빠르게 찾기", en: "Quick finder by situation", ja: "状況別にすばやく探す", zh: "按情况快速查找", vi: "Tra nhanh theo tình huống" },
  quickHint: { ko: "줄을 누르면 해당 기준으로 이동합니다.", en: "Tap a row to jump to the rule.", ja: "行を押すと該当する基準へ移動します。", zh: "点击某一行可跳到对应标准。", vi: "Chạm vào một dòng để chuyển tới quy tắc đó." },
  practiceNote: {
    ko: "아래 기간은 실무 기준입니다. 개별 사안과 현행 기준에 따라 달라질 수 있으니, 본인의 금지 여부와 기간은 처분 통지서나 관할 기관에서 꼭 확인하세요.",
    en: "The periods below are practical standards. They can differ by case and under current standards, so always confirm whether you are banned and for how long in your disposition notice or with the competent authority.",
    ja: "下の期間は実務基準です。個別の事案や現行の基準により異なることがあるため、ご自身の禁止の有無と期間は処分通知書や管轄機関で必ず確認してください。",
    zh: "以下期间为实务标准，可能因个案及现行标准而不同。本人是否被禁止及期间，请务必通过处分通知书或管辖机关确认。",
    vi: "Các thời hạn dưới đây là tiêu chuẩn thực tiễn, có thể khác tùy vụ việc và tiêu chuẩn hiện hành. Hãy xác nhận việc bị cấm và thời hạn trong thông báo xử lý hoặc tại cơ quan có thẩm quyền.",
  },
  practiceTitle: { ko: "사유별 입국금지 기간(실무 기준)", en: "Ban periods by reason (practical standards)", ja: "事由別の入国禁止期間（実務基準）", zh: "各事由禁止入境期间（实务标准）", vi: "Thời hạn cấm theo lý do (tiêu chuẩn thực tiễn)" },
  removalTitle: { ko: "금지를 풀고 싶다면", en: "Want the ban lifted?", ja: "禁止を解除したいなら", zh: "想解除禁止入境？", vi: "Muốn gỡ lệnh cấm?" },
  removalBody: {
    ko: "기간이 끝나면 자동으로 풀립니다. 그 전이라도 한국인 배우자·국내 생활기반·치료 같은 인도적 사유나 국익 사유가 있으면 해제를 신청할 수 있습니다.",
    en: "A ban ends automatically when the period expires. Before then, you can apply to lift it if you have humanitarian grounds such as a Korean spouse, a life base in Korea or medical treatment, or national-interest grounds.",
    ja: "期間が終われば自動的に解除されます。それ以前でも、韓国人配偶者・国内の生活基盤・治療などの人道的事由や国益事由があれば解除を申請できます。",
    zh: "期间届满后自动解除。即使在此之前，如有韩国人配偶、在韩生活基础、治疗等人道事由或国家利益事由，也可申请解除。",
    vi: "Lệnh cấm tự hết khi hết thời hạn. Trước đó, nếu có lý do nhân đạo như vợ/chồng người Hàn, nền tảng sinh sống tại Hàn, điều trị, hoặc lý do lợi ích quốc gia, bạn có thể xin gỡ.",
  },
  removalLink: { ko: "입국금지 해제 신청 방법 보기", en: "How to apply to lift an entry ban", ja: "入国禁止解除の申請方法を見る", zh: "查看禁止入境解除申请方法", vi: "Xem cách xin gỡ lệnh cấm nhập cảnh" },
  faqTitle: { ko: "자주 묻는 질문", en: "Frequently asked questions", ja: "よくある質問", zh: "常见问题", vi: "Câu hỏi thường gặp" },
  ctaTitle: { ko: "입국금지 기간이 궁금하신가요?", en: "Unsure how long your ban is?", ja: "入国禁止期間が気になりますか？", zh: "想知道自己的禁止入境期间？", vi: "Bạn chưa rõ mình bị cấm bao lâu?" },
  ctaBody: {
    ko: "받은 처분과 위반 내용을 바탕으로 예상되는 금지 기간과 해제 가능성을 비전행정사사무소가 먼저 짚어 드립니다.",
    en: "Vision Administrative Office will first go through the disposition and violation with you to estimate the likely ban period and the chances of having it lifted.",
    ja: "受けた処分と違反内容をもとに、予想される禁止期間と解除の可能性をビジョン行政士事務所がまず確認します。",
    zh: "飞展行政士事务所将根据您收到的处分和违法内容，先为您梳理可能的禁止期间和解除可能性。",
    vi: "Vision sẽ cùng bạn xem xét quyết định xử lý và vi phạm để ước tính thời hạn cấm và khả năng được gỡ.",
  },
  ctaButton: { ko: "상담 신청", en: "Request a consultation", ja: "相談を申し込む", zh: "申请咨询", vi: "Đăng ký tư vấn" },
  relatedTitle: { ko: "함께 보면 좋은 페이지", en: "Related pages", ja: "あわせて読みたいページ", zh: "相关页面", vi: "Trang liên quan" },
  relRemoval: { ko: "입국금지 해제 신청 — 절차와 준비 서류", en: "Applying to lift an entry ban", ja: "入国禁止解除の申請 — 手続きと書類", zh: "禁止入境解除申请 — 程序与材料", vi: "Xin gỡ lệnh cấm nhập cảnh — thủ tục và hồ sơ" },
  relVisaLimit: { ko: "사증발급인정서 발급 제한 기준", en: "Visa issuance certificate restrictions", ja: "査証発給認定書の発給制限基準", zh: "签证发放认定书发放限制标准", vi: "Hạn chế cấp giấy chứng nhận cấp thị thực" },
  relFines: { ko: "벌금기준 — 출입국 범칙금·과태료 기준표", en: "Immigration fine standards", ja: "罰金基準 — 犯則金・過料の基準表", zh: "罚款标准 — 犯则金·过怠金全表", vi: "Bảng mức phạt xuất nhập cảnh" },
  relEntryBan: { ko: "입국금지와 재입국", en: "Entry ban and re-entry", ja: "入国禁止・再入国", zh: "禁止入境及再次入境", vi: "Cấm nhập cảnh & tái nhập cảnh" },
  relDeport: { ko: "강제퇴거", en: "Deportation order", ja: "強制退去", zh: "强制驱逐", vi: "Lệnh trục xuất" },
  relDrug: { ko: "마약 사건과 강제퇴거", en: "Drug cases and deportation", ja: "薬物事件と強制退去", zh: "毒品案件与强制驱逐", vi: "Vụ án ma túy và trục xuất" },
  disclaimer: {
    ko: "이 페이지는 법령과 실무에서 쓰이는 일반 기준을 안내하기 위한 것이며, 개별 사건에 대한 법률 자문이 아닙니다. 실제 입국금지 여부와 기간은 관할 기관의 결정과 개별 사정에 따라 달라집니다.",
    en: "This page explains general standards used in legislation and practice and is not legal advice on any individual case. Whether you are banned, and for how long, depends on the competent authority's decision and the circumstances of the case.",
    ja: "このページは法令と実務で用いられる一般的な基準を案内するもので、個別事件に対する法律助言ではありません。実際の入国禁止の有無と期間は、管轄機関の決定と個別事情により異なります。",
    zh: "本页旨在介绍法令及实务中使用的一般标准，并非针对个别案件的法律意见。实际是否禁止入境及期间取决于管辖机关的决定与个案情况。",
    vi: "Trang này giới thiệu các tiêu chuẩn chung trong pháp luật và thực tiễn, không phải tư vấn pháp lý cho từng vụ việc. Việc có bị cấm nhập cảnh và thời hạn bao lâu phụ thuộc vào quyết định của cơ quan có thẩm quyền và hoàn cảnh cụ thể.",
  },
};
