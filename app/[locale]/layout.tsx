import type { Metadata } from "next";
import { siteGraph } from "../lib/schema";
import { officeName } from "../lib/constants";
import { ROOT_OPEN_GRAPH, hreflangOf, siteOgImages } from "../lib/seo";
import SiteHeader from "../components/SiteHeader";
import SiteFooter from "../components/SiteFooter";
import HtmlShell from "../components/HtmlShell";
import MobileContactBar from "../components/MobileContactBar";


const VALID_LOCALES = ["ko", "en", "ja", "zh", "vi"] as const;

// <html lang> 값(BCP 47). URL·hreflang 의 로캘 코드는 그대로 두고, 문서 언어만 간체 중국어를 명시한다.
const HTML_LANG: Record<(typeof VALID_LOCALES)[number], string> = {
  ko: "ko",
  en: "en",
  ja: "ja",
  zh: "zh-Hans",
  vi: "vi",
};

const LAYOUT_OG: Record<string, { title: string; description: string }> = {
  en: { title: "Korea Immigration Offense Review · Law in Korea", description: "Administrative agent support for immigration offense review, DUI and criminal cases, and visa problems in Korea. Vision Administrative Office, Seoul." },
  ja: { title: "韓国 出入国事犯審査 · Law in Korea", description: "飲酒運転・刑事事件・在留の危機に対応する出入国事犯審査の行政士。ビジョン行政士事務所、ソウル。" },
  zh: { title: "韩国出入境事犯审查 · Law in Korea", description: "为酒驾、刑事案件及签证危机提供出入境事犯审查行政士服务。飞展行政士事务所，首尔。" },
  vi: { title: "Thẩm tra vi phạm xuất nhập cảnh Hàn Quốc · Law in Korea", description: "Hành chính sĩ hỗ trợ thẩm tra vi phạm xuất nhập cảnh, lái xe say rượu, án hình sự và rủi ro thị thực. Văn phòng Hành chính sĩ Vision, Seoul." },
};

export async function generateStaticParams() {
  return VALID_LOCALES.map((locale) => ({ locale }));
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ locale: string }>;
}): Promise<Metadata> {
  const { locale } = await params;
  // canonical/hreflang 은 각 페이지가 자기 경로로 직접 선언한다(레이아웃에서 홈 URL을
  // 상속시키면 하위 페이지의 hreflang 이 전부 홈을 가리키는 오류가 생긴다).
  return {
    // og:image 언어별 기본값(QA1014-FIX L3). 루트와 같은 openGraph 값에 이미지만 언어별로 바꾼다 —
    // openGraph 는 얕게 덮어써지므로 값은 ROOT_OPEN_GRAPH 단일 원천에서 가져온다.
    // LAW-L10N-1207 — 외국어 쪽 기본 og 제목·설명은 그 언어로(ko 는 루트 값 그대로)
    openGraph: { ...ROOT_OPEN_GRAPH, ...(LAYOUT_OG[locale] ?? {}), images: siteOgImages(locale) },
    other: {
      "content-language": hreflangOf(locale),
    },
    // LAW-L10N-1207 — 외국어 쪽 author·publisher 는 그 언어 상호(ko 는 루트 값 그대로 상속)
    ...(locale !== "ko" && VALID_LOCALES.includes(locale as (typeof VALID_LOCALES)[number])
      ? {
          authors: [{ name: officeName(locale) }],
          publisher: officeName(locale),
          // 설명을 따로 두지 않은 쪽(약관·준비 중 쪽 등)이 루트 한국어 설명을 상속하지 않게
          description: LAYOUT_OG[locale]?.description,
          keywords: ["Korea immigration offense review", "DUI Korea visa", "Law in Korea", officeName(locale)],
          // 루트의 한국어 twitter 제목·설명을 상속하지 않게(없으면 X 는 og:title·og:description 을 쓴다)
          twitter: { card: "summary_large_image" },
        }
      : {}),
  };
}


export default async function LocaleLayout({
  children,
  params,
}: {
  children: React.ReactNode;
  params: Promise<{ locale: string }>;
}) {
  const { locale } = await params;
  const safeLocale = VALID_LOCALES.includes(locale as (typeof VALID_LOCALES)[number])
    ? locale
    : "ko";

  const htmlLang = HTML_LANG[safeLocale as (typeof VALID_LOCALES)[number]];

  // 서버 HTML 의 <html lang> 을 언어별로 낸다(LAW-V1 P0-3). 예전에는 루트의 lang="ko" 를
  // 클라이언트 스크립트로 바꿨는데, 크롤러가 받는 HTML 에는 전부 ko 로 찍혔다.
  return (
    <HtmlShell lang={htmlLang}>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(siteGraph(safeLocale)) }}
      />
      <SiteHeader />
      {children}
      <SiteFooter />
      <MobileContactBar locale={safeLocale as (typeof VALID_LOCALES)[number]} />
    </HtmlShell>
  );
}
