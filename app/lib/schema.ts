import { COMPANY, SITE, officeName, repName } from "./constants";
import type { Locale } from "./content";
import { hreflangOf } from "./seo";

export const ORG_ID = `${SITE.url}/#organization`;
export const PERSON_ID = `${SITE.url}/#representative`;
export const WEBSITE_ID = `${SITE.url}/#website`;

const IN_LANGUAGE: Record<string, string> = {
  ko: "ko-KR",
  en: "en-US",
  zh: hreflangOf("zh"), // hreflang 단일 원천(seo.ts HREFLANG) — zh-Hans
  ja: "ja-JP",
  vi: "vi-VN",
};

export function inLanguage(locale: string) {
  return IN_LANGUAGE[locale] ?? "ko-KR";
}

const HOME_LABEL: Record<string, string> = {
  ko: "홈",
  en: "Home",
  zh: "首页",
  ja: "ホーム",
  vi: "Trang chủ",
};

/**
 * BreadcrumbList — STANDARD §2. trail 은 홈을 뺀 나머지 단계.
 * path 는 로케일 접두사를 뺀 경로.
 */
export function breadcrumbSchema(
  locale: string,
  trail: { name: string; path: string }[]
) {
  const items = [
    { name: HOME_LABEL[locale] ?? HOME_LABEL.ko, path: "" },
    ...trail,
  ];
  return {
    "@context": "https://schema.org",
    "@type": "BreadcrumbList",
    itemListElement: items.map((item, i) => ({
      "@type": "ListItem",
      position: i + 1,
      name: item.name,
      item: `${SITE.url}/${locale}${item.path}`,
    })),
  };
}

export function faqSchema(items: { q: string; a: string }[]) {
  return {
    "@context": "https://schema.org",
    "@type": "FAQPage",
    mainEntity: items.map((item) => ({
      "@type": "Question",
      name: item.q,
      acceptedAnswer: { "@type": "Answer", text: item.a },
    })),
  };
}

const REP_JOB_TITLE: Record<string, string> = {
  ko: "행정사 · 대표",
  en: "Certified Administrative Agent, Principal",
  zh: "行政士 · 代表",
  ja: "行政士 · 代表",
  vi: "Hành chính sĩ · Giám đốc",
};

// 대표 행정사 = 이원중. LAW-L10N-1207(맥7): 외국어 쪽은 언어 표기(constants OFFICE_L10N) 가 name,
// 한국어 공식 표기는 alternateName 으로만.
const REP_NAME: Record<string, string> = {
  ko: repName("ko"),
  en: repName("en"),
  zh: repName("zh"),
  ja: repName("ja"),
  vi: repName("vi"),
};

/** Person(대표 행정사) — STANDARD §2 / §3 저자 표기 */
export function personSchema(locale: string) {
  return {
    "@type": "Person",
    "@id": PERSON_ID,
    name: REP_NAME[locale] ?? REP_NAME.ko,
    ...(locale !== "ko" && REP_NAME[locale] ? { alternateName: COMPANY.representative } : {}),
    jobTitle: REP_JOB_TITLE[locale] ?? REP_JOB_TITLE.ko,
    worksFor: { "@id": ORG_ID },
    url: `${SITE.url}/${locale}/about`,
    // 대표 사진 — visaskorea.com 공식 사진(보스 msg 1808). 자격번호·경력(hasCredential)은 넣지 않는다.
    image: `${SITE.url}/team/leewj-rep.jpg`,
    knowsLanguage: ["ko", "en", "zh", "ja", "vi"],
    knowsAbout: locale === "ko"
      ? ["출입국사범심사", "Immigration offense review (Korea)", "체류자격 변경·연장", "출국명령·강제퇴거 이의신청"]
      : ["Immigration offense review (Korea)", "Change and extension of stay status", "Departure order and deportation objections"],
  };
}

const SERVICE_NAME: Record<string, string> = {
  ko: "출입국사범심사 대응 행정 서비스",
  en: "Immigration Offense Review Response Service",
  zh: "出入境事犯审查应对行政服务",
  ja: "出入国事犯審査対応行政サービス",
  vi: "Dịch vụ hỗ trợ xem xét vi phạm xuất nhập cảnh",
};

const SERVICE_DESC: Record<string, string> = {
  ko: "음주운전·형사사건·불법취업 등으로 출입국사범심사 통보를 받은 외국인을 위한 소명자료 작성, 출석 준비, 사범심사 동행, 결과 통보 후 후속 대응 서비스.",
  en: "Preparation of written explanations, interview coaching, attendance support and post-decision follow-up for foreign nationals summoned to an immigration offense review in Korea after a DUI, criminal case or unauthorized employment.",
  zh: "为因酒驾、刑事案件、非法就业等收到出入境事犯审查通知的外国人，提供说明材料撰写、出席准备、审查陪同及结果通知后的后续应对服务。",
  ja: "飲酒運転・刑事事件・不法就労などで出入国事犯審査の通知を受けた外国人のための、疎明資料作成、出席準備、事犯審査同行、結果通知後のフォロー対応サービス。",
  vi: "Soạn tài liệu giải trình, chuẩn bị phỏng vấn, đồng hành tại buổi xem xét và xử lý tiếp sau kết quả cho người nước ngoài bị triệu tập xem xét vi phạm xuất nhập cảnh vì DUI, án hình sự hoặc lao động trái phép.",
};

/** Service — STANDARD §2 */
export function serviceSchema(locale: string) {
  return {
    "@type": "Service",
    "@id": `${SITE.url}/${locale}/immigration-offense-review#service`,
    name: SERVICE_NAME[locale] ?? SERVICE_NAME.ko,
    description: SERVICE_DESC[locale] ?? SERVICE_DESC.ko,
    serviceType: SERVICE_NAME[locale] ?? SERVICE_NAME.ko,
    provider: { "@id": ORG_ID },
    areaServed: { "@type": "Country", name: "South Korea" },
    availableLanguage: [...COMPANY.availableLanguage],
    url: `${SITE.url}/${locale}/immigration-offense-review`,
  };
}

const ORG_DESC: Record<string, string> = {
  ko: "출입국사범심사·비자 연장·출국명령·입국금지 해제 상담 행정사사무소.",
  en: "Administrative agent office in Seoul for immigration offense review, visa extension, departure orders and entry ban removal.",
  zh: "位于首尔的行政士事务所，提供出入境事犯审查、签证延期、出境命令及解除禁止入境咨询。",
  ja: "ソウルの行政士事務所。出入国事犯審査・ビザ延長・出国命令・入国禁止解除のご相談。",
  vi: "Văn phòng hành chính sĩ tại Seoul: tư vấn xem xét vi phạm xuất nhập cảnh, gia hạn thị thực, lệnh xuất cảnh và gỡ lệnh cấm nhập cảnh.",
};

/** 사이트 전역 @graph — Organization / Person / Service / WebSite */
export function siteGraph(locale: Locale | string) {
  return {
    "@context": "https://schema.org",
    "@graph": [
      {
        "@type": "WebSite",
        "@id": WEBSITE_ID,
        url: SITE.url,
        name: "Law in Korea",
        publisher: { "@id": ORG_ID },
        inLanguage: ["ko", "en", "zh", "ja", "vi"],
      },
      {
        // 행정사사무소는 LegalService(법률사무소) 가 아니다 — 법조 직역 오해 소지 차단(맥7 20260922-1455)
        "@type": ["Organization", "ProfessionalService"],
        "@id": ORG_ID,
        // LAW-L10N-1207: name 은 페이지 언어 표기, 한국어 공식명은 alternateName(ko 쪽은 기존 그대로).
        name: locale === "ko" ? COMPANY.brandKo : officeName(String(locale)),
        alternateName: locale === "ko"
          ? ["Law in Korea", "Vision Administrative Office"]
          : ["Law in Korea", COMPANY.nameKo, ...(locale === "en" ? [] : [COMPANY.nameEn])],
        url: SITE.url,
        // AI-RECO-1103 9절: 정사각 512 PNG(불투명) + image
        logo: { "@type": "ImageObject", url: `${SITE.url}/logo-512.png`, width: 512, height: 512 },
        // AI-RECO-2 C-1: image 는 실사진 og(logo 와 구분)
        image: `${SITE.url}/og/site-ko.jpg?v=20261203`,
        telephone: COMPANY.phoneIntl,
        email: COMPANY.consultEmail,
        // 등기·등록 상호 = 한국어 공식명(값 그대로)
        legalName: COMPANY.nameKo,
        taxID: COMPANY.bizRegNo,
        // 옛 루트 레이아웃 ProfessionalService 블록에만 있던 description 을 여기로 병합(I3b 명세 문안).
        description: ORG_DESC[String(locale)] ?? ORG_DESC.ko,
        // 개업 2018(비전행정사사무소, 보스 msg 9473 LAW-OPERATOR-1203). 옛 msg 1869 삭제는 옛 운영 주체 기준이었다.
        foundingDate: "2018",
        // founder = 대표 행정사 이원중(I3b 명세 최종 노드, 맥7 2026-10-03).
        employee: { "@id": PERSON_ID },
        // 같은 Person(#representative) 을 다시 선언하지 않도록 @id 참조만 둔다(이름은 Person 노드에 있다).
        founder: { "@id": PERSON_ID },
        // 주소 값 동일, 외국어 쪽은 로마자 표기(LAW-L10N-1207)
        address: locale === "ko"
          ? { "@type": "PostalAddress", streetAddress: "퇴계로 324, 3층(광희동2가, 성우빌딩)", addressLocality: "중구", addressRegion: "서울특별시", postalCode: "04614", addressCountry: "KR" }
          : { "@type": "PostalAddress", streetAddress: "3F Sungwoo Bldg, 324 Toegye-ro", addressLocality: "Jung-gu", addressRegion: "Seoul", postalCode: "04614", addressCountry: "KR" },
        contactPoint: [
          {
            "@type": "ContactPoint",
            contactType: "customer service",
            telephone: COMPANY.phoneIntl,
            email: COMPANY.consultEmail,
            areaServed: "KR",
            availableLanguage: [...COMPANY.availableLanguage],
          },
        ],
        areaServed: { "@type": "Country", name: "South Korea" },
        availableLanguage: [...COMPANY.availableLanguage],
        knowsAbout: locale === "ko"
          ? ["출입국사범심사", "출국명령", "강제퇴거", "입국금지 해제", "과태료·범칙금", "비자 연장"]
          : ["Immigration offense review", "Departure order", "Deportation", "Entry ban removal", "Immigration fines", "Visa extension"],
        openingHoursSpecification: {
          "@type": "OpeningHoursSpecification",
          dayOfWeek: ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday"],
          opens: "09:30",
          closes: "17:30",
        },
      },
      personSchema(String(locale)),
      serviceSchema(String(locale)),
    ],
  };
}
