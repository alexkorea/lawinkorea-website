// LAW-SAMPLE-1202(보스 msg 9100·9103) — '완성 견본' 표시.
// LAW-WALK-1202(보스 msg 9108): 썸네일·팝업 금지 → 처음부터 원본 크기(모바일 화면 폭 100%, PC 최대 800px)로 펼쳐서 보여 준다.
//  · BigDoc: 견본 한 종을 큰 그림으로(외국어는 '확인용 번역본' → '한국어 제출본' 순서로 세로로 이어서). pages 미지정이면 첫 쪽만.
//  · SampleGallery variant="all": 도구 첫 화면 — 반성문 견본 첫 쪽 + 견본 모두 보기·신청 방법 연결
//    variant="one": 반성문·탄원서 화면 상단 — 그 견본 첫 쪽 + '완성까지 미리 보기 →'
//    variant="docs": /review-prep/samples 맨 아래 '견본 문서 모아 보기' — 5종 전 쪽
//  · WalkCta: 도구 첫 화면 맨 위 '처음이세요? 신청 방법 보기' 단추
//  서버 렌더(/review-prep/samples)와 도구 화면(클라이언트)이 함께 쓴다 — i18n.ts 를 쓰지 않는다. 상태·스크립트 없음.
import { SAMPLE_IDS, S_TITLE, PAGES, su, altOf, IMG_W, IMG_H, DIR, type SampleId, type SLang } from "./samples-data";
import "./samples.css";

const WALK = (l: SLang) => `/${l}/review-prep/samples`;

export function BigDoc({ id, lang, pages, eager = false, titled = true }: { id: SampleId; lang: SLang; pages?: number[]; eager?: boolean; titled?: boolean }) {
  const foreign = lang !== "ko";
  const ps = pages || [1];
  const one = (l: SLang, p: number, which: "tr" | "kr") => (
    <figure className="rp-big-page" data-src={`${DIR}/${id}.${l}.p${p}.webp`}>
      <figcaption className={`rp-big-tag ${which}`}>{foreign ? su(which, lang) : ""}{foreign && PAGES[id] > 1 ? " · " : ""}{PAGES[id] > 1 ? su("page", lang, p) : ""}<span className="rp-big-badge">{su("badge", lang)}</span></figcaption>
      <img src={`${DIR}/${id}.${l}.p${p}.webp`} width={IMG_W} height={IMG_H} loading={eager ? "eager" : "lazy"} decoding="async" alt={`${altOf(id, lang, which)}${PAGES[id] > 1 ? `, ${su("page", lang, p)}` : ""}`} />
    </figure>
  );
  return (
    <div className="rp-big" data-rp="big-doc" data-sample={id}>
      {titled && <p className="rp-big-title">{S_TITLE[id][lang]}</p>}
      {ps.map((p) => (
        <div key={p} className={foreign ? "rp-big-pair" : "rp-big-single"}>
          {foreign && one(lang, p, "tr")}
          {one("ko", p, "kr")}
        </div>
      ))}
    </div>
  );
}

export function WalkCta({ lang }: { lang: SLang }) {
  return (
    <a className="rp-walk-cta" href={WALK(lang)} data-rp="walk-cta">
      <b>{su("walk", lang)}</b>
      <span>{su("walkSub", lang)}</span>
    </a>
  );
}

export default function SampleGallery({ lang, variant = "all", only, heading = true }: { lang: SLang; variant?: "all" | "one" | "docs"; only?: SampleId; heading?: boolean; headingLevel?: 2 | 3 }) {
  const foreign = lang !== "ko";
  if (variant === "docs") {
    return (
      <section className="rp-smp rp-smp-docs" data-rp="samples" data-variant="docs" id="docs" aria-label={su("heading", lang)}>
        {SAMPLE_IDS.map((id) => <BigDoc key={id} id={id} lang={lang} pages={Array.from({ length: PAGES[id] }, (_, i) => i + 1)} />)}
      </section>
    );
  }
  const id: SampleId = variant === "one" && only ? only : "statement-dui";
  return (
    <section className={`rp-smp rp-smp-${variant}`} data-rp="samples" data-variant={variant} aria-label={su("heading", lang)}>
      {heading && <p className="rp-smp-h">{variant === "all" ? su("heading", lang) : su("one", lang)}</p>}
      {heading && variant === "all" && <p className="rp-smp-lead">{su("lead", lang)}{foreign ? " " + su("pairV", lang) : ""}</p>}
      <p className="rp-smp-all">
        <a href={WALK(lang)} data-rp="walk-link">{su("preview", lang)}</a>
        <a href={`${WALK(lang)}#docs-h`} data-rp="samples-link">{su("allDocs", lang)}</a>
      </p>
      <BigDoc id={id} lang={lang} />
    </section>
  );
}
