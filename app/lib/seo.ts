import type { Metadata } from "next";
import { SITE } from "./constants";
import type { Locale } from "./content";

export const LOCALES: readonly Locale[] = ["ko", "en", "zh", "ja", "vi"] as const;

/**
 * hreflang 값(BCP 47) 단일 원천 — 페이지 <link rel=alternate>·사이트맵 xhtml:link 가 모두 여기를 쓴다.
 * URL·폴더의 로캘 코드(zh)는 그대로 두고 hreflang 값만 간체 zh-Hans(1SEO 3장, 2026-11-12). 번체(zh-Hant) 페이지는 없음.
 */
export const HREFLANG: Record<string, string> = { ko: "ko", en: "en", zh: "zh-Hans", ja: "ja", vi: "vi" };
export const hreflangOf = (l: string): string => HREFLANG[l] ?? l;

/**
 * WEBSITE STANDARD v2.0 §3 — canonical/hreflang 정확성.
 * path 는 로케일 접두사를 뺀 경로("", "/about", "/blog/foo").
 * onlyLocales 를 주면 실제로 그 언어판이 존재하는 로케일에만 hreflang 을 건다.
 */
export function alternatesFor(
  locale: string,
  path: string,
  onlyLocales: readonly string[] = LOCALES
): Metadata["alternates"] {
  const languages: Record<string, string> = {};
  for (const l of onlyLocales) languages[hreflangOf(l)] = `${SITE.url}/${l}${path}`;
  languages["x-default"] = `${SITE.url}/ko${path}`;
  return {
    canonical: `${SITE.url}/${locale}${path}`,
    languages,
  };
}

export const OG_LOCALE: Record<string, string> = {
  ko: "ko_KR",
  en: "en_US",
  zh: "zh_CN",
  ja: "ja_JP",
  vi: "vi_VN",
};

/** 페이지별 title(50~60자)·description(120~155자) — STANDARD §2 */
type Seo = { title: string; description: string };

/**
 * 사이트 기본 og:image(언어별 1200×630, QA1014-FIX L3 맥7 2026-10-15).
 * 자체 og 이미지가 없는 페이지용. 원본은 scripts/build-site-og.mjs 가 그린 public/og/site-<언어>.jpg.
 * 블로그 글·벌금기준표처럼 자체 이미지가 있는 페이지는 각자 images 를 그대로 쓴다.
 */
const OG_ALT: Record<string, string> = {
  ko: "비전행정사사무소 · 외국인 출입국 사범심사",
  en: "Law in Korea · Immigration offense review for foreigners",
  ja: "Law in Korea · 外国人の出入国事犯審査",
  zh: "Law in Korea · 外国人出入境违规审查",
  vi: "Law in Korea · Xem xét vi phạm xuất nhập cảnh",
};
/** 다시 그린 언어의 캐시 무효화 값(파일명 고정이라 엣지가 옛 바이트를 준다) — LAW-JA-NAME 10-28 ja 상호 行政士. */
const OG_VER: Record<string, string> = { ko: "20261203", en: "20261203", zh: "20261203b", ja: "20261203", vi: "20261203" }; // LAW-OPERATOR-1203 상호 교체로 5언어 다시 그림, 1203B zh 飞展 로 zh 만 다시 그림
export function siteOgImages(rawLocale: string) {
  const l = (LOCALES as readonly string[]).includes(rawLocale) ? rawLocale : "ko";
  return [{ url: `${SITE.url}/og/site-${l}.jpg${OG_VER[l] ? `?v=${OG_VER[l]}` : ""}`, width: 1200, height: 630, alt: OG_ALT[l] }];
}

/**
 * 쪽별 openGraph(NAVER-SEO-FIX-1031): og:url = canonical, og:type·siteName·locale·기본 이미지를 항상 채운다.
 * openGraph 는 레이아웃 값과 얕게 합쳐지지 않고 통째로 바뀌므로, 쪽에서 openGraph 를 줄 때는 이 헬퍼를 거친다.
 */
export function ogFor(rawLocale: string, path: string, over: Record<string, unknown> = {}): NonNullable<Metadata["openGraph"]> {
  const l = (LOCALES as readonly string[]).includes(rawLocale) ? rawLocale : "ko";
  return {
    ...ROOT_OPEN_GRAPH,
    locale: OG_LOCALE[l],
    url: `${SITE.url}/${l}${path}`,
    images: siteOgImages(l),
    ...over,
  } as NonNullable<Metadata["openGraph"]>;
}

/** 루트 레이아웃 openGraph — [locale] 레이아웃이 같은 값에 언어별 이미지만 얹어 쓴다(값 단일 원천). */
export const ROOT_OPEN_GRAPH = {
  type: "website",
  siteName: "Law in Korea",
  title: "대한민국 출입국사범심사 · Law in Korea",
  description:
    "출입국사범심사·음주운전·형사사건·비자 위기 시 차분하게 함께하는 전문 행정사. 4개 국어 지원, 서울 중구.",
  url: SITE.url,
  locale: "ko_KR",
  alternateLocale: ["en_US", "zh_CN", "ja_JP", "vi_VN"],
} satisfies Metadata["openGraph"];

export const PAGE_SEO: Record<string, Record<Locale, Seo>> = {
  about: {
    ko: {
      title: "사무소 소개 — 출입국사범심사 전문 비전행정사사무소",
      description:
        "비전행정사사무소는 외국인 출입국사범심사 대응을 전문으로 하는 서울 중구 소재 행정사 사무소입니다. 음주운전·형사사건·불법취업·출국명령 등 체류 위기 대응 전문 분야와 4개 국어 상담 체계를 안내합니다.",
    },
    en: {
      title: "About Vision Administrative Office — Korea Immigration Offense Review Specialists",
      description:
        "Vision Administrative Office in Seoul specializes in immigration offense review for foreign nationals in Korea. Learn about our practice areas — DUI, criminal charges, unauthorized employment, departure orders — and four-language support.",
    },
    zh: {
      title: "事务所介绍 — 韩国出入境事犯审查专业行政士",
      description:
        "飞展行政士事务所位于首尔中区，专注于外国人出入境事犯审查应对。介绍我们的专业领域——酒驾、刑事案件、非法就业、出境命令等居留危机应对，以及四种语言的咨询体系。",
    },
    ja: {
      title: "事務所紹介 — 韓国出入国事犯審査の専門行政士",
      description:
        "ビジョン行政士事務所はソウル中区に所在し、外国人の出入国事犯審査対応を専門としています。飲酒運転・刑事事件・不法就労・出国命令など在留危機への対応分野と、4か国語対応体制をご案内します。",
    },
    vi: {
      title: "Chuyên gia xem xét vi phạm XNC Hàn Quốc — Vision",
      description:
        "Văn phòng Hành chính sĩ Vision tại Jung-gu, Seoul chuyên hỗ trợ xem xét vi phạm xuất nhập cảnh cho người nước ngoài.",
    },
  },
  cases: {
    ko: {
      title: "상황별 확인 항목 — 사범심사·출국명령 전 점검",
      description:
        "출입국사범심사에서 자주 문의되는 상황을 유형별로 나누어 확인 항목과 준비 자료를 정리했습니다. 음주운전, 형사사건 입건, 허가 외 취업, 체류기간 초과 자진출국을 다루며, 특정 사건의 기록이나 처분 결과는 아닙니다.",
    },
    en: {
      title: "Offense Review Checkpoints by Situation — Departure Orders",
      description:
        "What to check and which documents to prepare for a Korean immigration offense review: DUI, criminal charges, unauthorized work and overstay voluntary departure. A checklist by situation, not a record of particular cases or outcomes.",
    },
    zh: {
      title: "按情形分类的确认事项 — 事犯审查·出境命令",
      description:
        "按类型整理出入境事犯审查中常见情形的确认事项与准备材料，涵盖酒驾、刑事案件立案、许可外就业、超期滞留自愿出境。并非特定案件的记录或处分结果。",
    },
    ja: {
      title: "状況別の確認項目 — 事犯審査・出国命令",
      description:
        "出入国事犯審査でよくある状況を類型ごとに分け、確認項目と準備資料を整理しました。飲酒運転、刑事事件の立件、許可外就労、在留期間超過の自主出国を扱います。特定の事件の記録や処分結果ではありません。",
    },
    vi: {
      title: "Điểm cần kiểm tra theo tình huống — Xem xét vi phạm XNC",
      description:
        "Những điểm cần kiểm tra và hồ sơ cần chuẩn bị theo từng tình huống: DUI, án hình sự, làm việc ngoài phạm vi, xuất cảnh tự nguyện do quá hạn. Không phải hồ sơ vụ việc cụ thể.",
    },
  },
  contact: {
    ko: {
      title: "상담 신청 — 출입국사범심사 상담 요청",
      description:
        "출입국사범심사 통보를 받았다면 기한 내 대응이 결과를 좌우합니다. 전화·이메일·카카오톡으로 상황을 알려주시면 평일 기준 1시간 이내에 초기 진단 결과와 필요한 준비 서류를 회신드립니다.",
    },
    en: {
      title: "Contact Vision Administrative Office — Request an Immigration Case Consultation",
      description:
        "If you have received an immigration offense review notice, responding within the deadline decides the outcome. Send us your situation by phone, email or KakaoTalk and we reply with an initial assessment within one hour on weekdays.",
    },
    zh: {
      title: "联系我们 — 申请出入境事犯审查咨询",
      description:
        "收到出入境事犯审查通知后，在期限内应对将左右结果。通过电话、电子邮件或KakaoTalk告知您的情况，我们将在工作日1小时内回复初步诊断结果与所需准备文件。",
    },
    ja: {
      title: "お問い合わせ — 出入国事犯審査の相談申込",
      description:
        "出入国事犯審査の通知を受け取ったら、期限内の対応が結果を左右します。電話・メール・カカオトークで状況をお知らせいただければ、平日1時間以内に初期診断結果と必要書類をご返信します。",
    },
    vi: {
      title: "Liên hệ Vision — Yêu cầu tư vấn hồ sơ XNC",
      description:
        "Nếu bạn nhận được thông báo xem xét vi phạm xuất nhập cảnh, phản hồi đúng hạn sẽ quyết định kết quả. Hãy gửi qua điện thoại, email hoặc KakaoTalk.",
    },
  },
  services: {
    ko: {
      title: "처리 업무 전체 목록 — 비전행정사사무소",
      description:
        "비전행정사사무소가 처리하는 출입국사범심사·범칙금·출국명령·출국권고·강제퇴거·입국금지·사증발급 거부 대응 등 업무를 정식 명칭, 관할 기관, 대상과 함께 한 페이지에 정리했습니다.",
    },
    en: {
      title: "Full List of Services — Vision Administrative Office",
      description:
        "Every service Vision Administrative Office handles — offense review, fines, departure orders, deportation orders, entry bans and visa denials.",
    },
    zh: {
      title: "全部办理业务一览 — 飞展行政士事务所",
      description:
        "汇总飞展行政士事务所办理的出入境违规审查、罚款、出国命令、出国劝告、强制出境、入境禁止、签证拒签应对等业务，列出正式名称、管辖机关与适用对象。",
    },
    ja: {
      title: "取扱業務一覧 — ビジョン行政士事務所",
      description:
        "ビジョン行政士事務所が取り扱う出入国事犯審査・犯則金・出国命令・出国勧告・強制退去・入国禁止・査証発給拒否への対応などの業務を、正式名称・管轄機関・対象とあわせて一覧にしました。",
    },
    vi: {
      title: "Danh sách toàn bộ công việc — Law in Korea",
      description:
        "Tổng hợp các công việc Vision xử lý: thẩm tra vi phạm xuất nhập cảnh, tiền phạt, lệnh xuất cảnh, lệnh trục xuất, cấm nhập cảnh, bị từ chối thị thực.",
    },
  },
  documents: {
    ko: {
      title: "준비서류 — 출입국사범심사 제출 서류 체크리스트",
      description:
        "출입국사범심사 출석 전에 준비해야 할 서류를 단계별로 정리했습니다. 신분·체류 관련 기본 서류부터 형사 처분 결과 자료, 정상 참작 자료(재직·가족·합의서)까지 누락 없이 확인하세요.",
    },
    en: {
      title: "Required Documents — Immigration Offense Review Checklist",
      description:
        "A step-by-step checklist of what to prepare before an immigration offense review in Korea: identity and residence records, criminal disposition documents, and mitigating evidence such as employment, family and settlement papers.",
    },
    zh: {
      title: "所需文件 — 出入境事犯审查提交材料清单",
      description:
        "整理出席出入境事犯审查前需准备的文件。从身份·居留相关基本材料，到刑事处分结果资料、酌情减轻材料（在职证明、家庭关系、和解书）等，帮助您逐项确认无遗漏。",
    },
    ja: {
      title: "必要書類 — 出入国事犯審査の提出書類チェックリスト",
      description:
        "出入国事犯審査の出席前に準備すべき書類を段階別に整理しました。身分・在留に関する基本書類から刑事処分結果資料、情状酌量資料（在職・家族・示談書）まで漏れなくご確認ください。",
    },
    vi: {
      title: "Hồ sơ cần chuẩn bị — Danh mục nộp khi xem xét vi phạm XNC",
      description:
        "Danh mục những giấy tờ cần chuẩn bị trước buổi xem xét vi phạm xuất nhập cảnh: giấy tờ nhân thân và lưu trú, kết quả xử lý hình sự, và tài liệu giảm nhẹ.",
    },
  },
  faq: {
    ko: {
      title: "자주 묻는 질문 — 출입국사범심사 Q&A",
      description:
        "사범심사와 형사처벌의 차이, 출국명령을 받은 뒤 대응 방법, 소명서 작성 주체, 음주운전 이후 체류자격 유지 가능성 등 상담에서 가장 자주 나오는 질문에 대해 행정사가 직접 답변합니다.",
    },
    en: {
      title: "FAQ — Korea Immigration Offense Review Questions Answered",
      description:
        "How an immigration offense review differs from criminal punishment, what to do after a departure order, who should write the written explanation, and whether visa status survives a DUI — answered by a certified administrative agent.",
    },
    zh: {
      title: "常见问题 — 韩国出入境事犯审查问答",
      description:
        "事犯审查与刑事处罚的区别、收到出境命令后的应对方法、说明书由谁撰写、酒驾后能否维持居留资格等——咨询中最常见的问题，由行政士直接解答。",
    },
    ja: {
      title: "よくある質問 — 韓国出入国事犯審査Q&A",
      description:
        "事犯審査と刑事処罰の違い、出国命令を受けた後の対応方法、疎明書の作成主体、飲酒運転後の在留資格維持の可否など、ご相談で最も多い質問に行政士が直接お答えします。",
    },
    vi: {
      title: "Câu hỏi thường gặp — Hỏi đáp xem xét vi phạm XNC Hàn Quốc",
      description:
        "Xem xét vi phạm xuất nhập cảnh khác xử phạt hình sự thế nào, có giữ được tư cách lưu trú sau DUI — được hành chính sĩ giải đáp trực tiếp.",
    },
  },
  process: {
    ko: {
      title: "상담 진행 절차 — 접수부터 사범심사 동행까지",
      description:
        "비전행정사사무소의 상담은 초기 진단, 자료 정리, 소명서 작성, 출석 시뮬레이션, 사범심사 동행, 결과 통보 후 후속 대응 순으로 진행됩니다. 각 단계에서 무엇을 준비하고 얼마나 걸리는지 안내합니다.",
    },
    en: {
      title: "Our Process — From Intake to Immigration Review Attendance",
      description:
        "Vision Administrative Office's engagement runs through initial assessment, document assembly, drafting the written explanation, interview rehearsal, attendance at the immigration review, and follow-up after the decision. See what each stage requires and how long it takes.",
    },
    zh: {
      title: "咨询进行程序 — 从受理到事犯审查陪同",
      description:
        "飞展行政士事务所的咨询按初步诊断、资料整理、说明书撰写、出席模拟、事犯审查陪同、结果通知后续应对的顺序进行。为您介绍各阶段需准备的内容与所需时间。",
    },
    ja: {
      title: "相談進行手続き — 受付から事犯審査の同行まで",
      description:
        "ビジョン行政士事務所の相談は、初期診断、資料整理、疎明書作成、出席シミュレーション、事犯審査同行、結果通知後のフォローの順に進みます。各段階で何を準備し、どれくらいかかるかをご案内します。",
    },
    vi: {
      title: "Quy trình tư vấn — Từ tiếp nhận đến đồng hành buổi xem xét",
      description:
        "Quy trình của Vision gồm chẩn đoán ban đầu, tập hợp tài liệu, soạn bản giải trình, đồng hành tại buổi xem xét vi phạm và xử lý tiếp sau khi có kết quả.",
    },
  },
  "urgent-consultation": {
    ko: {
      title: "긴급 상담 — 출국명령·강제퇴거(강제추방) 통보 즉시 대응",
      description:
        "출국명령이나 강제퇴거 통보를 받았다면 대응 기한이 짧습니다. 전화 02-309-3107 또는 카카오톡으로 즉시 연락 주시면 남은 기한과 가능한 대응 방법을 우선 확인해 드립니다.",
    },
    en: {
      title: "Urgent Consultation — Departure Order & Deportation Response",
      description:
        "Departure orders and deportation notices come with short deadlines. Call +82-2-309-3107 or reach us on KakaoTalk and we will first confirm how much time remains and which response options are still open to you.",
    },
    zh: {
      title: "紧急咨询 — 出境命令·强制驱逐（强制遣返）通知即时应对",
      description:
        "收到出境命令或强制驱逐通知后，应对期限非常短。请立即拨打02-309-3107或通过KakaoTalk联系我们，我们将优先确认剩余期限与可行的应对方案。",
    },
    ja: {
      title: "緊急相談 — 出国命令・強制退去（強制送還）通知への即時対応",
      description:
        "出国命令や強制退去の通知には短い対応期限があります。電話 02-309-3107 またはカカオトークですぐにご連絡いただければ、残りの期限と取りうる対応方法を優先的に確認いたします。",
    },
    vi: {
      title: "Tư vấn khẩn cấp — Ứng phó lệnh xuất cảnh và trục xuất",
      description:
        "Lệnh xuất cảnh và thông báo trục xuất có thời hạn phản hồi rất ngắn. Hãy gọi +82-2-309-3107 hoặc liên hệ qua KakaoTalk.",
    },
  },
  "visa-impact": {
    ko: {
      title: "비자별 영향 — 체류자격에 따라 달라지는 사범심사 결과",
      description:
        "같은 위반이라도 E-9, E-7, D-2, F-2, F-6 등 체류자격에 따라 사범심사 결과와 회복 가능성이 달라집니다. 자격별로 어떤 점이 유리하고 불리한지, 무엇을 먼저 준비해야 하는지 정리했습니다.",
    },
    en: {
      title: "Visa Impact by Type — How Status Changes Review Outcomes",
      description:
        "The same violation plays out differently on an E-9, E-7, D-2, F-2 or F-6 status. This page sets out what helps and what hurts under each visa category.",
    },
    zh: {
      title: "签证影响 — 居留资格不同，事犯审查结果也不同",
      description:
        "即使是相同的违规，E-9、E-7、D-2、F-2、F-6等居留资格不同，事犯审查结果与恢复可能性也不同。本页整理了各资格的有利与不利因素，以及应优先准备的材料。",
    },
    ja: {
      title: "ビザへの影響 — 在留資格で変わる事犯審査の結果",
      description:
        "同じ違反でも、E-9・E-7・D-2・F-2・F-6など在留資格によって事犯審査の結果と回復可能性は異なります。資格ごとに有利・不利となる点と、まず準備すべき書類を整理しました。",
    },
    vi: {
      title: "Tác động đến visa — Tư cách lưu trú thay đổi kết quả xem xét",
      description:
        "Cùng một vi phạm nhưng kết quả xem xét và khả năng phục hồi khác nhau tùy tư cách E-9, E-7, D-2, F-2 hay F-6. Trang này nêu rõ điểm có lợi và bất lợi theo từng loại visa, cùng giấy tờ cần chuẩn bị trước.",
    },
  },
};

export function pageMetadata(rawLocale: string, key: keyof typeof PAGE_SEO, path: string): Metadata {
  const locale = (LOCALES as readonly string[]).includes(rawLocale) ? (rawLocale as Locale) : "ko";
  const seo = PAGE_SEO[key][locale];
  return {
    // 루트 레이아웃의 "%s · Law in Korea" 템플릿이 붙으면 60자를 넘으므로 absolute 사용
    title: { absolute: seo.title },
    description: seo.description,
    alternates: alternatesFor(locale, path),
    openGraph: {
      type: "website",
      title: seo.title,
      description: seo.description,
      url: `${SITE.url}/${locale}${path}`,
      locale: OG_LOCALE[locale],
      images: siteOgImages(locale),
    },
  };
}

/**
 * 루트 레이아웃 템플릿("%s · Law in Korea")을 거치는 title 의 단일 관문.
 * 원천 문자열에 이미 브랜드(Law in Korea·비전행정사사무소)가 들어 있으면 템플릿을 건너뛰고
 * (absolute) 그대로 쓴다 — 'X · Law in Korea · Law in Korea' 이중 접미사의 생성 원천 차단
 * (맥7 K-exec 2026-10-03). 브랜드가 없으면 기존처럼 템플릿이 한 번 붙는다.
 */
export function brandTitle(title: string): Metadata["title"] {
  return /Law in Korea|비전행정사사무소/.test(title) ? { absolute: title } : title;
}
