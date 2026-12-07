export const COMPANY = {
  nameKo: "비전행정사사무소",
  // 운영 주체 = 비전행정사사무소(대표 이원중, 405-05-54079, 개업 2018) — 보스 msg 9473 LAW-OPERATOR-1203(옛 운영 주체에서 교체).
  // 영문명 Vision Administrative Office.
  nameEn: "Vision Administrative Office",
  brandKo: "비전행정사사무소",
  representative: "이원중",
  bizRegNo: "405-05-54079",
  addressKo: "서울특별시 중구 퇴계로 324, 3층(광희동2가, 성우빌딩)",
  addressKoExtra: "동대문역사문화공원역 4번출구 10미터",
  addressEn: "3F Sungwoo Bldg, 324 Toegye-ro, Jung-gu, Seoul",
  addressEnExtra: "10m from Dongdaemun History & Culture Park Stn, Exit 4",
  phone: "02-309-3107",
  phoneIntl: "+82-2-309-3107",
  // 대외 표기용 이메일(보스 msg 1816, 2026-10-04 — 맥7 수신 시험 통과). 개인 Gmail 주소는 사이트에 노출하지 않는다.
  email: "help@lawinkorea.com",
  consultEmail: "help@lawinkorea.com",
  hoursKo: "월~금 09:30 – 17:30 (토·일·공휴일 휴무)",
  hoursEn: "Mon–Fri 09:30 – 17:30 KST (Closed Sat/Sun/Holidays)",
  hoursZh: "周一~周五 09:30 – 17:30 (周末/节假日休息)",
  hoursJa: "月~金 09:30 – 17:30 (土日祝休)",
  kakaoTalk: "alexkorea",
  // 메신저 — visaskorea.com 과 동일한 계정(보스 msg 1803). QR 원본: ~/law-v1/qr/
  whatsappUrl: "https://wa.me/821020813408",
  // 상담 가능 언어(ko·en·ja·zh·vi) — 화면 표기와 구조화 데이터 availableLanguage 의 단일 원천
  availableLanguage: ["Korean", "English", "Japanese", "Chinese", "Vietnamese"],
} as const;

/**
 * LAW-L10N-1207(맥7) — 외국어 페이지의 상호·대표 표기 단일 원천.
 * 외국어 쪽은 아래 언어 표기가 주표시이고, 한국어 공식명(COMPANY.nameKo·representative)은
 * 사업자 정보 보조 한 줄(OFFICE_KO_LINE)·JSON-LD alternateName 에만 쓴다.
 * - 상호: 사이트에 이미 쓰던 언어별 표기(LAW-OPERATOR-1203·1203B) 그대로.
 * - 대표: en·vi 로마자 Lee Won-jung(보스 지정 영문, 베트남어권 매체도 한국 인명은 로마자 표기),
 *   ja 가타카나 イ・ウォンジュン(일본어 한국 인명 관례, investkorea ja 와 같음),
 *   zh 한자 李元重(중국어는 한자 표기가 관례, visaskorea·investkorea 현행 zh 표기와 같음).
 * 주소·전화·사업자번호 값은 바꾸지 않는다(표기 언어만 현지화).
 */
export type OfficeLocale = "ko" | "en" | "ja" | "zh" | "vi";
export const OFFICE_L10N: Record<OfficeLocale, { name: string; rep: string; address: string; koLabel: string }> = {
  ko: { name: COMPANY.nameKo, rep: COMPANY.representative, address: COMPANY.addressKo, koLabel: "" },
  en: { name: COMPANY.nameEn, rep: "Lee Won-jung", address: COMPANY.addressEn, koLabel: "Official Korean name" },
  ja: { name: "ビジョン行政士事務所", rep: "イ・ウォンジュン", address: "ソウル特別市 中区 退渓路 324, 3階 (Sungwoo ビル)", koLabel: "韓国語の正式名称" },
  zh: { name: "飞展行政士事务所", rep: "李元重", address: "首尔特别市 中区 退溪路 324, 3层 (Sungwoo大厦)", koLabel: "韩文正式名称" },
  vi: { name: "Văn phòng Hành chính sĩ Vision", rep: "Lee Won-jung", address: "Tầng 3, tòa Sungwoo, 324 Toegye-ro, Jung-gu, Seoul", koLabel: "Tên chính thức tiếng Hàn" },
};
const officeOf = (l: string) => OFFICE_L10N[(l in OFFICE_L10N ? l : "ko") as OfficeLocale];
export const officeName = (l: string) => officeOf(l).name;
export const repName = (l: string) => officeOf(l).rep;
export const officeAddress = (l: string) => officeOf(l).address;
/** 외국어 쪽 보조 한 줄(작은 글씨) 문구. ko 는 빈 문자열(보조 줄 없음). */
export const officeKoLine = (l: string) =>
  l === "ko" || !(l in OFFICE_L10N) ? "" : `${officeOf(l).koLabel}: ${COMPANY.nameKo} · ${COMPANY.representative}`;

export const SITE = {
  domain: "lawinkorea.com",
  url: "https://lawinkorea.com",
  defaultLocale: "ko",
  locales: ["ko", "en", "zh", "ja", "vi"] as const,
  gaId: "G-8DH9HJG4GS",
};

export const ACCENT = {
  primary: "#0056B3",
  primaryHover: "#001F3F",
  soft: "#E6EFFA",
  navy: "#001F3F",
  navySoft: "#0a2a52",
  navyText: "#afc8f0",
  cyan: "#82d3de",
  bg: "#F8F9FA",
  text: "#191c1d",
  textMute: "#43474e",
  textMuteSoft: "#74777f",
  border: "#E9ECEF",
  borderSoft: "#C4C6CF",
};
