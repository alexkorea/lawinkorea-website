import { cloneElement, Fragment, isValidElement, type ReactElement, type ReactNode } from "react";
import { HOME_CARD_ALT, HOME_CARD_PHOTOS, OFFENSES_CARD_PHOTOS, type CardPhoto } from "../lib/card-photos";
import { withCodeWrap } from "../lib/visa-code"; // CODEWRAP-1124
import { PAGE_PHOTOS, type PL } from "../lib/page-photos"; // ALLIMG-1207

// QA1103-FIX 3(맥7 2026-11-04) — 상세 페이지(사건 유형·받은 처분) 본문 사진 0 → 허브 카드 사진을 상단 히어로로.
// 같은 주제의 사진을 그 주제 상세에서 크게 보여 주는 것이라 '돌려쓰기'(다른 주제에 같은 사진)가 아니다.
//  - /offenses/<slug>: /ko/offenses 허브 카드 사진(OFFENSES_CARD_PHOTOS). immigration-fines 는 허브 '신고의무 위반' 칸(=/ko/fines) 사진.
//  - /dispositions/<slug>: 처분 허브에는 카드 사진이 없어 홈 '주요 업무 분야' 카드 사진(HOME_CARD_PHOTOS).
// 사진은 이미 있는 480·960 webp 만 쓴다(새 파일 없음). 첫 화면 이미지라 lazy 아님.
type AnyEl = ReactElement<{ children?: ReactNode; style?: Record<string, unknown> }>;

// QA1108-F4-LAW 4(맥7 2026-11-08): 960px 히어로가 PC(필요 1,354px)에서 흐렸던 두 쪽만 1600px 원본 전용 사진으로.
// 옛 사진은 글자가 많아(단속 표지판·출발 안내판) 새 Pexels 사진(미사용 ID, OCR 0)으로 바꿨다. 허브 카드 사진은 그대로.
type HiresHero = CardPhoto & { hires: true; ratio?: "12/5" | "16/9" };
const HIRES_HEROES: Record<string, { file: string; alt: Record<string, string> }> = {
  "offenses/dui": {
    file: "dui-hero-silhouette-car-10975618",
    alt: { ko: "운전석에서 병째 술을 마시는 사람의 실루엣", en: "Silhouette of a person drinking from a bottle in the driver's seat", ja: "運転席で瓶から酒を飲む人のシルエット", zh: "在驾驶座上对瓶饮酒的人的剪影", vi: "Bóng người uống rượu từ chai ở ghế lái" },
  },
  "dispositions/departure-order": {
    file: "departure-hero-sunset-plane-10357472",
    alt: { ko: "노을 진 하늘을 나는 여객기 실루엣", en: "Silhouette of a passenger plane against a sunset sky", ja: "夕焼け空を飛ぶ旅客機のシルエット", zh: "晚霞中飞行的客机剪影", vi: "Bóng máy bay chở khách trên nền trời hoàng hôn" },
  },
};

// QA01-FIX-1114 2(맥7 2026-11-14): 허브 카드와 같은 사진을 그대로 쓰되 1600px 판만 더한 쪽(사진 교체 없음).
// 원본 Pexels 에서 12:5 가운데를 다시 잘라 만든 파일 — 지시 범위가 ko 쪽뿐이라 ko 에만 붙인다(다른 언어는 후보 보고).
const HIRES_SAME_PHOTO: Record<string, string[]> = {
  "offenses/property-crime": ["ko"],
};

export function heroPhotoFor(kind: "offenses" | "dispositions", slug: string, locale: string): CardPhoto | null {
  const hi = HIRES_HEROES[`${kind}/${slug}`];
  if (hi) return { file: hi.file, alt: hi.alt[locale] ?? "", hires: true } as HiresHero;
  if (kind === "offenses") {
    const key = slug === "immigration-fines" ? "/ko/fines" : `/ko/offenses/${slug}`;
    const p = OFFENSES_CARD_PHOTOS[key];
    if (p && HIRES_SAME_PHOTO[`${kind}/${slug}`]?.includes(locale)) return { file: p.file, alt: locale === "ko" ? p.alt : "", hires: true } as HiresHero;
    // 사건 유형 허브 사진의 대체 텍스트는 ko 만 있다 → 외국어판은 장식 이미지(alt="")로 둔다(제목이 바로 아래 있음).
    return p ? { file: p.file, alt: locale === "ko" ? p.alt : "" } : null;
  }
  const key = `/ko/dispositions/${slug}`;
  const p = HOME_CARD_PHOTOS[key];
  // ALLIMG-1207: 홈 카드 사진이 없는 처분(출국권고)은 쪽 전용 사진
  const own = PAGE_PHOTOS[slug];
  if (!p && own) return { file: own.file, alt: own.alt[locale as PL] ?? "", hires: true, ratio: own.ratio } as HiresHero;
  if (!p) return null;
  const alt = locale === "ko" ? p.alt : (HOME_CARD_ALT as Record<string, Record<string, string>>)[locale]?.[key] ?? "";
  return { file: p.file, alt };
}

// LAW-QA-1123 #25(맥7 2026-11-23): 허브 3쪽(ko 사범심사·벌금기준·준비서류) 상단 주제 사진 — 새 Pexels 사진(전사이트 미사용 ID, 원본에서 12:5 잘라 1600/960/480).
//  8465063 cottonbro studio(사무 창구) · 5466808 olia danilevich(계산기, 지폐 빠지게 왼쪽 자름) · 17065813 Jakub Zerdzicki(서류철).
// ALLIMG-MAC4-1207(맥7, 보스 10508): 사진 표는 app/lib/page-photos.ts 로 옮기고 5언어 모두에 붙인다(외국어판 alt 추가).
//  '<쪽>#mid' 키는 긴 글 중간 사진(첫 화면 밖이라 lazy).
function PageHero__Raw({ page, locale, maxWidth }: { page: string; locale: string; maxWidth?: number }) {
  const p = PAGE_PHOTOS[page];
  if (!p) return null;
  const photo = { file: p.file, alt: p.alt[locale as PL] ?? "", hires: true, ratio: p.ratio } as HiresHero;
  return maxWidth ? <div style={{ maxWidth, margin: "16px auto 0", padding: "0 24px" }}><Hero photo={photo} /></div> : <Hero photo={photo} />;
}

// 긴 글 중간 사진 — PAGE_PHOTOS['<쪽>#mid']. 첫 화면 밖이라 lazy·fetchPriority 없음.
export function PageMid({ page, locale }: { page: string; locale: string }) {
  const p = PAGE_PHOTOS[`${page}#mid`];
  if (!p) return null;
  return <Hero key="page-mid" photo={{ file: p.file, alt: p.alt[locale as PL] ?? "", hires: true, ratio: p.ratio } as HiresHero} lazy />;
}

// ALLIMG-1207: 16:9(세로로 긴 주제)는 PC 에서 첫 화면을 다 차지하지 않게 560px 까지만.
function Hero({ photo, lazy }: { photo: CardPhoto; lazy?: boolean }) {
  const base = `/cards/${photo.file}`;
  const hires = (photo as Partial<HiresHero>).hires === true;
  const wide = (photo as Partial<HiresHero>).ratio !== "16/9";
  return (
    <figure style={{ margin: lazy ? "28px 0" : "0 0 28px" }}>
      <img
        src={`${base}-${hires ? 1600 : 960}.webp`}
        srcSet={`${base}-480.webp 480w, ${base}-960.webp 960w${hires ? `, ${base}-1600.webp 1600w` : ""}`}
        sizes={wide ? "(max-width: 848px) calc(100vw - 48px), 752px" : "(max-width: 608px) calc(100vw - 48px), 560px"}
        width={960}
        height={wide ? 400 : 540}
        alt={photo.alt}
        {...(lazy ? { loading: "lazy" as const } : { fetchPriority: "high" as const })}
        decoding="async"
        style={{ display: "block", width: "100%", maxWidth: wide ? undefined : 560, height: "auto", aspectRatio: wide ? "12 / 5" : "16 / 9", objectFit: "cover", borderRadius: 8, background: "#e2e8f0" }}
      />
    </figure>
  );
}

// ALLIMG-1207: 트리에서 n번째 <h2> 바로 앞에 el 을 넣는다(호스트 요소만 따라 내려감 — 컴포넌트 안쪽은 못 본다).
export function withMid(node: ReactNode, el: ReactNode, nth: number): ReactNode {
  if (!el) return node;
  let seen = 0;
  let done = false;
  const list = (kids: ReactNode[]): [ReactNode[], boolean] => {
    const out: ReactNode[] = [];
    let changed = false;
    for (const k of kids) {
      if (!done && isValidElement(k) && (k as AnyEl).type === "h2") {
        seen++;
        if (seen === nth) { out.push(el); done = true; changed = true; }
        out.push(k);
        continue;
      }
      if (Array.isArray(k)) {
        const [o, c] = list(k);
        if (c) changed = true;
        out.push(c ? o : k);
        continue;
      }
      const r = walk(k);
      if (r !== k) changed = true;
      out.push(r);
    }
    return [out, changed];
  };
  const walk = (n: ReactNode): ReactNode => {
    if (done || !isValidElement(n)) return n;
    const e = n as AnyEl;
    if (typeof e.type !== "string" && (e.type as unknown) !== Fragment) return n;
    const ch = e.props.children;
    if (ch === undefined || ch === null || typeof ch === "string") return n;
    const [out, changed] = list(Array.isArray(ch) ? ch : [ch]);
    return changed ? cloneElement(e, undefined, ...out) : n;
  };
  return walk(node);
}

// <main> 의 첫 div(본문 컨테이너) 맨 앞에 넣는다. 구조가 다르면 main 맨 앞에.
export function withHero(node: ReactNode, photo: CardPhoto | null): ReactNode {
  if (!photo || !isValidElement(node)) return node;
  const el = node as AnyEl;
  if (el.type === "main") {
    const kids = Array.isArray(el.props.children) ? [...el.props.children] : [el.props.children];
    const i = kids.findIndex((k) => isValidElement(k) && (k as AnyEl).type === "div");
    if (i >= 0) {
      const box = kids[i] as AnyEl;
      kids[i] = cloneElement(box, undefined, <Hero key="detail-hero" photo={photo} />, box.props.children);
    } else {
      kids.unshift(<Hero key="detail-hero" photo={photo} />);
    }
    return cloneElement(el, undefined, ...kids);
  }
  // Fragment 등 — 자식 중 main 을 찾아 적용
  if (el.props.children !== undefined) {
    const kids = Array.isArray(el.props.children) ? el.props.children : [el.props.children];
    let done = false;
    const next = kids.map((k) => {
      if (done || !isValidElement(k)) return k;
      const r = withHero(k, photo);
      if (r !== k) done = true;
      return r;
    });
    return done ? cloneElement(el, undefined, ...next) : node;
  }
  return node;
}

// CODEWRAP-1124: 체류자격 코드 nowrap 스팬(app/lib/visa-code.tsx)
export const PageHero = withCodeWrap(PageHero__Raw);
