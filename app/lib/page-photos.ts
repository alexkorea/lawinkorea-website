// ALLIMG-MAC4-1207(맥7, 보스 10508 2026-12-07) — 본문 이미지가 0장이던 쪽의 상단·중간 주제 사진.
// Pexels 무료 사진(전 사이트 미사용 ID — ~/tools/hv-daily/photo-tools/used-pexels.txt·소스 grep·dHash 대조, 원장 ~/work/allimg-1207/lawinkorea/ledger.tsv).
// 원본에서 비율(12:5 또는 16:9)대로 잘라 480·960·1600 webp(public/cards). 같은 쪽의 언어판끼리는 같은 사진, 쪽이 다르면 다른 사진.
// alt 는 그 쪽 언어로 사진에 실제 보이는 것만 적는다.
export type PL = "ko" | "en" | "ja" | "zh" | "vi";
export type PagePhoto = { file: string; ratio?: "12/5" | "16/9"; alt: Record<PL, string> };

export const PAGE_PHOTOS: Record<string, PagePhoto> = {
  // ── 기존 ko 전용 3장(LAW-QA-1123 #25) — 외국어판에도 같은 사진(같은 쪽의 언어판)
  "immigration-offense-review": {
    file: "page-offense-review-counter-8465063",
    alt: {
      ko: "사무실 창구에서 직원과 민원인이 이야기하고 뒤에서 순서를 기다리는 사람들",
      en: "A staff member and a visitor talking at an office counter while others wait their turn",
      ja: "事務所の窓口で職員と来訪者が話し、後ろで順番を待つ人たち",
      zh: "办公窗口前工作人员与来访者交谈，后面有人排队等候",
      vi: "Nhân viên và người dân trao đổi tại quầy văn phòng, phía sau có người xếp hàng chờ",
    },
  },
  fines: {
    file: "page-fines-calculator-5466808",
    alt: {
      ko: "책상 위 계산기 자판을 누르는 손",
      en: "A hand pressing the keys of a calculator on a desk",
      ja: "机の上で電卓のキーを押す手",
      zh: "在桌上按计算器按键的手",
      vi: "Bàn tay bấm máy tính trên bàn làm việc",
    },
  },
  documents: {
    file: "page-documents-binders-17065813",
    alt: {
      ko: "색 띠지를 붙여 겹쳐 놓은 검은 서류철",
      en: "Stacked black binders with colored index tabs",
      ja: "色付きの見出しを貼って重ねた黒いファイル",
      zh: "贴着彩色标签叠放的黑色文件夹",
      vi: "Những bìa hồ sơ màu đen xếp chồng, gắn nhãn phân trang nhiều màu",
    },
  },
  // ── 새 사진(ALLIMG-1207)
  dispositions: {
    file: "disp-hub-airport-queue-38248818",
    alt: {
      ko: "공항 체크인 카운터 앞에 짐을 끌고 줄을 선 여행객들",
      en: "Travelers with luggage lining up at airport check-in counters",
      ja: "空港のチェックインカウンター前で荷物を持って並ぶ旅行者たち",
      zh: "在机场值机柜台前拖着行李排队的旅客",
      vi: "Hành khách kéo hành lý xếp hàng trước quầy làm thủ tục ở sân bay",
    },
  },
  "departure-recommendation": {
    file: "deprec-packing-suitcase-8212229",
    alt: {
      ko: "알록달록한 옷을 돌돌 말아 채운 여행 가방",
      en: "A suitcase packed with rolled-up colorful clothes",
      ja: "カラフルな服を丸めて詰めたスーツケース",
      zh: "装满卷起的彩色衣物的行李箱",
      vi: "Vali xếp đầy quần áo nhiều màu được cuộn gọn",
    },
  },
  "departure-recommendation#mid": {
    file: "deprec-checkin-aerial-41180535",
    alt: {
      ko: "위에서 내려다본 공항 체크인 카운터 줄",
      en: "Airport check-in counters seen from above",
      ja: "上から見下ろした空港のチェックインカウンター",
      zh: "从上方俯瞰的机场值机柜台",
      vi: "Dãy quầy làm thủ tục sân bay nhìn từ trên cao",
    },
  },
  "entry-ban-periods": {
    file: "entryban-hourglass-yellow-14826119",
    ratio: "16/9",
    alt: {
      ko: "노란 모래가 흘러내리는 나무 모래시계",
      en: "A wooden hourglass with yellow sand running through",
      ja: "黄色い砂が落ちる木製の砂時計",
      zh: "黄色沙子正在流下的木制沙漏",
      vi: "Đồng hồ cát bằng gỗ với cát vàng đang chảy",
    },
  },
  faq: {
    file: "faq-question-blocks-6266316",
    ratio: "16/9",
    alt: {
      ko: "노란 바탕에 색색의 둥근 나무 조각으로 만든 물음표",
      en: "A question mark made of colorful round wooden pieces on a yellow background",
      ja: "黄色の背景に色とりどりの丸い木片で作ったはてなマーク",
      zh: "黄色背景上用彩色圆形木块拼成的问号",
      vi: "Dấu hỏi ghép từ những miếng gỗ tròn nhiều màu trên nền vàng",
    },
  },
  process: {
    file: "process-checklist-notebook-35719566",
    alt: {
      ko: "공책의 확인 목록에 펜으로 표시하는 손",
      en: "A hand ticking off a checklist in a notebook with a pen",
      ja: "ノートのチェックリストにペンで印をつける手",
      zh: "用笔在笔记本清单上打勾的手",
      vi: "Bàn tay dùng bút đánh dấu danh sách việc cần làm trong sổ",
    },
  },
  services: {
    file: "services-desk-laptop-5520296",
    alt: {
      ko: "노트북과 서류, 펜이 놓인 밝은 사무 책상",
      en: "A bright office desk with a laptop, papers and a pen",
      ja: "ノートパソコンと書類、ペンが置かれた明るい事務机",
      zh: "放着笔记本电脑、文件和笔的明亮办公桌",
      vi: "Bàn làm việc sáng sủa với máy tính xách tay, giấy tờ và bút",
    },
  },
  "situations/departure-order-received": {
    file: "sit-departure-envelope-7318933",
    alt: {
      ko: "봉투에서 종이를 꺼내는 두 손",
      en: "Two hands taking a sheet of paper out of an envelope",
      ja: "封筒から紙を取り出す両手",
      zh: "从信封里取出纸张的双手",
      vi: "Hai bàn tay rút tờ giấy ra khỏi phong bì",
    },
  },
  "situations/family-in-detention": {
    file: "sit-family-waiting-chairs-36041944",
    alt: {
      ko: "벽 앞에 놓인 빈 대기 의자",
      en: "Empty waiting-room chairs against a wall",
      ja: "壁際に並ぶ空いた待合いす",
      zh: "靠墙摆放的空候客椅",
      vi: "Những chiếc ghế chờ trống kê sát tường",
    },
  },
  "situations/immigration-summons": {
    file: "sit-summons-envelopes-pink-4410164",
    alt: {
      ko: "분홍 바탕 위에 겹쳐 놓은 우편 봉투",
      en: "Mail envelopes stacked on a pink background",
      ja: "ピンクの背景に重ねた郵便封筒",
      zh: "粉色背景上叠放的信封",
      vi: "Những phong bì thư xếp chồng trên nền hồng",
    },
  },
  "visa-impact": {
    file: "visaimpact-suitcases-34629931",
    alt: {
      ko: "여러 색의 여행 가방이 빽빽하게 세워져 있는 모습",
      en: "Rows of suitcases in many colors standing close together",
      ja: "色とりどりのスーツケースがぎっしり並ぶ様子",
      zh: "密密排列的各色行李箱",
      vi: "Nhiều chiếc vali đủ màu đứng san sát nhau",
    },
  },
  "visa-impact#mid": {
    file: "visaimpact-jet-bridge-19645179",
    alt: {
      ko: "유리 탑승교를 따라 비행기로 걸어가는 승객들",
      en: "Passengers walking through a glass jet bridge to the plane",
      ja: "ガラス張りの搭乗橋を歩いて飛行機へ向かう乗客たち",
      zh: "沿着玻璃登机桥走向飞机的乘客",
      vi: "Hành khách đi qua ống lồng kính để lên máy bay",
    },
  },
  "visa-issuance-restrictions": {
    file: "visarestrict-form-clipboard-9065239",
    alt: {
      ko: "클립보드에 끼운 신청서에 펜으로 적는 손",
      en: "A hand filling in a form on a clipboard with a pen",
      ja: "クリップボードに挟んだ申請書にペンで記入する手",
      zh: "用笔在夹板上的申请表上填写的手",
      vi: "Bàn tay dùng bút điền tờ đơn kẹp trên bìa kẹp hồ sơ",
    },
  },
  offenses: {
    file: "offenses-gavel-6077326",
    alt: {
      ko: "나무 받침대를 내려치는 법봉",
      en: "A gavel striking a wooden sound block",
      ja: "木の台を打つ小槌",
      zh: "敲击木座的法槌",
      vi: "Chiếc búa gỗ gõ xuống đế gỗ",
    },
  },
  "fines#mid": {
    file: "fines-coins-green-37416563",
    alt: {
      ko: "초록 바탕에 작은 것부터 큰 것까지 쌓아 놓은 동전",
      en: "Coins stacked from smallest to largest on a green background",
      ja: "緑の背景に小さい順に積んだ硬貨",
      zh: "绿色背景上由小到大摞起的硬币",
      vi: "Những chồng đồng xu xếp từ nhỏ đến lớn trên nền xanh lá",
    },
  },
  "immigration-offense-review#mid": {
    file: "review-documents-table-9870224",
    alt: {
      ko: "탁자를 사이에 두고 서류를 읽으며 이야기하는 두 사람",
      en: "Two people reading documents and talking across a table",
      ja: "テーブルを挟んで書類を読みながら話す二人",
      zh: "隔着桌子一边看文件一边交谈的两个人",
      vi: "Hai người đọc giấy tờ và trao đổi qua một chiếc bàn",
    },
  },
};
