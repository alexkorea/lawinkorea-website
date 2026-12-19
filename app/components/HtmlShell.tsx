import { SITE } from "../lib/constants";
import { INQUIRY_TRACK_JS } from "../lib/inquiry-track";
import Webfonts from "@/components/Webfonts";
import { RSS_TITLE, rssLocale, rssPath } from "../lib/rss-meta";

// <html>·<head>·<body> 셸 — 원래 app/layout.tsx 에 있던 것을 그대로 옮겼다(LAW-V1 P0-3).
// <html lang> 을 서버 HTML 에서 언어별로 내보내려면 [locale]/layout 이 <html> 을 그려야 하므로,
// 루트 layout 은 children 만 넘기고 각 최상위 레이아웃([locale]·(legacy)·not-found)이 이 셸을 쓴다.
export default function HtmlShell({
  lang,
  children,
}: Readonly<{
  lang: string;
  children: React.ReactNode;
}>) {
  return (
    <html lang={lang} className="h-full antialiased">
      <head>
        {/* GA-FAST-1213(맥7, 보스 11577): 표준 gtag — <head> async 로더 + 즉시 config. 예전 '첫 상호작용 또는
            load+2.5초' 지연 로더는 page_view 가 3.4초 뒤에 나가 빠른 이탈 방문이 집계되지 않았다. 지연으로 되돌리지 말 것. */}
        {SITE.gaId && (
          <>
            <script async src={`https://www.googletagmanager.com/gtag/js?id=${SITE.gaId}`} />
            <script dangerouslySetInnerHTML={{ __html: `window.dataLayer=window.dataLayer||[];function gtag(){dataLayer.push(arguments);}gtag('js',new Date());gtag('config','${SITE.gaId}');` }} />
            {/* GA4-INQ2-1219: 문의 클릭 inquiry_click(method·page) — 문서 전체 위임. */}
            <script dangerouslySetInnerHTML={{ __html: INQUIRY_TRACK_JS }} />
          </>
        )}
        <Webfonts />
        {RSS_TITLE[rssLocale(lang)] && (
          <link rel="alternate" type="application/rss+xml" title={RSS_TITLE[rssLocale(lang)].title} href={`${SITE.url}${rssPath(rssLocale(lang))}`} />
        )}
        {/* Organization JSON-LD 는 [locale]/layout 의 siteGraph(@id #organization) 한 곳에서만 선언한다.
            여기서 같은 @id 로 ProfessionalService 를 또 내면 엔티티가 2번 선언된다(I3b, 맥7 2026-10-03). */}
      </head>
      <body className="min-h-full font-sans">
        {children}
      </body>
    </html>
  );
}
