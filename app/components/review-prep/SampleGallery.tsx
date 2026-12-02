"use client";
// LAW-SAMPLE-1202(보스 msg 9100·9103) — '완성 견본' 갤러리: 썸네일 → 누르면 크게(<dialog>), 모바일은 옆으로 넘기기(scroll-snap).
//  variant="all": 견본 5종 전체(도구 첫 화면·/review-prep/samples) · variant="one": 견본 1장(반성문·탄원서 화면 상단) + 모음 쪽 링크
//  외국어 화면은 '확인용 번역본 + 한국어 제출본'을 나란히. 서버 렌더 가능(쪽 /review-prep/samples 는 색인 대상) — i18n.ts 를 쓰지 않는다.
import { useCallback, useEffect, useRef, useState } from "react";
import { SAMPLE_IDS, S_TITLE, su, slidesOf, thumbOf, altOf, TH_W, TH_H, IMG_W, IMG_H, type SampleId, type SLang, type Slide } from "./samples-data";
import "./samples.css";

export default function SampleGallery({ lang, variant = "all", only, heading = true, headingLevel = 2 }: { lang: SLang; variant?: "all" | "one"; only?: SampleId; heading?: boolean; headingLevel?: 2 | 3 }) {
  const ids: SampleId[] = variant === "one" && only ? [only] : SAMPLE_IDS;
  const slides: Slide[] = ids.flatMap((id) => slidesOf(id, lang));
  const dlg = useRef<HTMLDialogElement>(null);
  const track = useRef<HTMLDivElement>(null);
  const [cur, setCur] = useState(0);
  const [open, setOpen] = useState(false);
  const foreign = lang !== "ko";

  const go = useCallback((i: number, smooth = true) => {
    const tr = track.current;
    if (!tr) return;
    const el = tr.children[Math.max(0, Math.min(slides.length - 1, i))] as HTMLElement | undefined;
    if (el) tr.scrollTo({ left: el.offsetLeft - tr.offsetLeft, behavior: smooth ? "smooth" : "auto" });
  }, [slides.length]);
  const show = (i: number) => {
    dlg.current?.showModal();
    setOpen(true);
    setCur(i);
    requestAnimationFrame(() => go(i, false));
  };
  // 넘긴 위치 → 지금 쪽 번호
  useEffect(() => {
    const tr = track.current;
    if (!tr || !open) return;
    const on = () => { const w = (tr.children[0] as HTMLElement | undefined)?.offsetWidth || 1; setCur(Math.round(tr.scrollLeft / w)); };
    tr.addEventListener("scroll", on, { passive: true });
    return () => tr.removeEventListener("scroll", on);
  }, [open]);
  const step = (d: number) => {
    const tr = track.current;
    const w = (tr?.children[0] as HTMLElement | undefined)?.offsetWidth || 1;
    const per = tr ? Math.max(1, Math.round(tr.clientWidth / w)) : 1; // 넓은 화면은 두 장씩
    go(cur + d * per);
  };
  const onKey = (e: React.KeyboardEvent) => { if (e.key === "ArrowRight") { e.preventDefault(); step(1); } if (e.key === "ArrowLeft") { e.preventDefault(); step(-1); } };
  const firstOf = (id: SampleId) => slides.findIndex((s) => s.id === id);
  const H = headingLevel === 3 ? "h3" : "h2";

  return (
    <section className={`rp-smp rp-smp-${variant}`} data-rp="samples" data-variant={variant} aria-label={su("heading", lang)}>
      {heading && (variant === "all" ? <H className="rp-smp-h">{su("heading", lang)}</H> : <p className="rp-smp-h">{su("one", lang)}</p>)}
      {heading && variant === "all" && <p className="rp-smp-lead">{su("lead", lang)}{foreign ? " " + su("pair", lang) : ""}</p>}
      <ul className="rp-smp-grid">
        {ids.map((id) => (
          <li key={id} className="rp-smp-card" data-sample={id}>
            <button type="button" className="rp-smp-open" onClick={() => show(firstOf(id))} aria-label={`${S_TITLE[id][lang]} — ${su("open", lang)}`} data-rp="sample-open">
              <span className={foreign ? "rp-smp-pair" : "rp-smp-single"}>
                {foreign && (
                  <span className="rp-smp-th">
                    <img src={thumbOf(id, lang)} width={TH_W} height={TH_H} loading="lazy" decoding="async" alt={altOf(id, lang, "tr")} />
                    <span className="rp-smp-tag">{su("tr", lang)}</span>
                  </span>
                )}
                <span className="rp-smp-th">
                  <img src={thumbOf(id, "ko")} width={TH_W} height={TH_H} loading="lazy" decoding="async" alt={altOf(id, lang, "kr")} />
                  {foreign && <span className="rp-smp-tag kr">{su("kr", lang)}</span>}
                </span>
                <span className="rp-smp-badge" aria-hidden="true">{su("badge", lang)}</span>
              </span>
              <span className="rp-smp-cap">{S_TITLE[id][lang]}<span className="rp-smp-more">{su("open", lang)}</span></span>
            </button>
          </li>
        ))}
      </ul>
      {variant === "one" && <p className="rp-smp-all"><a href={`/${lang}/review-prep/samples`} data-rp="samples-link">{su("all", lang)} →</a></p>}

      <dialog ref={dlg} className="rp-smp-dlg" data-rp="sample-dialog" aria-label={su("heading", lang)} onClose={() => setOpen(false)} onKeyDown={onKey}
        onClick={(e) => { if (e.target === dlg.current) dlg.current?.close(); }}>
        <div className="rp-smp-bar">
          <span className="rp-smp-count" aria-live="polite">{Math.min(cur + 1, slides.length)} / {slides.length}</span>
          <span className="rp-smp-hint">{su("swipe", lang)}</span>
          <button type="button" className="rp-smp-x" onClick={() => dlg.current?.close()} data-rp="sample-close">{su("close", lang)} ✕</button>
        </div>
        <div className="rp-smp-track" ref={track} data-rp="sample-track">
          {slides.map((s, i) => (
            <figure key={s.src + i} className="rp-smp-slide" data-src={s.src}>
              {open && Math.abs(i - cur) <= 3 ? <img src={s.src} width={IMG_W} height={IMG_H} alt={s.alt} decoding="async" /> : <span className="rp-smp-ph" aria-hidden="true" />}
              <figcaption>{s.cap}</figcaption>
            </figure>
          ))}
        </div>
        <button type="button" className="rp-smp-nav prev" onClick={() => step(-1)} disabled={cur <= 0} aria-label={su("prev", lang)} data-rp="sample-prev">‹</button>
        <button type="button" className="rp-smp-nav next" onClick={() => step(1)} disabled={cur >= slides.length - 1} aria-label={su("next", lang)} data-rp="sample-next">›</button>
      </dialog>
    </section>
  );
}
