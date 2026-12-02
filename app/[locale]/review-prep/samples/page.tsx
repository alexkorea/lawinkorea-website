// LAW-SAMPLE-1202(보스 msg 9100·9103) — 사범심사 도구 견본 쪽(5개 언어, 색인 허용·hreflang).
// LAW-WALK-1202(보스 msg 9105·9108·9110·9114): 이 쪽 = '신청 방법(따라하기)' 사용 설명서.
//  맨 위부터 진행 순서가 주인공 — 16단계마다 큰 번호 배지 + 행동형 제목 + 실제 화면(누를 곳 빨간 표시) + '여기서 막히면' 한 줄, 단계 사이 ↓ 다음.
//  완성 문서 견본은 12·15·16단계 안에서만, 맨 아래 '견본 문서 모아 보기'는 보조(큰 그림 세로 나열). 팝업 없음 — 스크롤만으로 전부 보인다.
//  서버에서 그린다(그림·설명·alt 가 HTML 에 그대로).
import { notFound } from "next/navigation";
import type { Metadata } from "next";
import { rpMetadata, rpParams, isRpLocale } from "../meta";
import SampleGallery, { BigDoc } from "../../../components/review-prep/SampleGallery";
import { WALK, WU, wu, walkSrc, WALK_W, WALK_H } from "../../../components/review-prep/walk-data";

export const dynamicParams = false;
export function generateStaticParams() {
  return rpParams();
}
export async function generateMetadata({ params }: { params: Promise<{ locale: string }> }): Promise<Metadata> {
  return rpMetadata("samples", (await params).locale);
}

const CRUMB = { ko: ["홈", "사범심사 준비 도구"], en: ["Home", "Review prep tool"], zh: ["首页", "违法审查准备工具"], ja: ["ホーム", "違反審査 準備ツール"], vi: ["Trang chủ", "Công cụ chuẩn bị thẩm tra"] } as const;
const NOTES = {
  ko: ["견본 문장을 그대로 베끼지 마세요. 날짜·장소·한 일은 반드시 본인의 실제 사실로 적어야 합니다.", "이 도구는 서류 준비를 돕는 것이며 사범심사 결과를 약속하지 않습니다. 관할 출입국이 요청한 서류를 우선 확인하세요."],
  en: ["Do not copy the sample sentences. Dates, places and what you did must be your own real facts.", "This tool helps you prepare documents; it does not promise any result of the review. Check the documents requested by the competent immigration office first."],
  zh: ["请不要照抄样本句子。日期、地点和所做的事情必须写您本人的真实情况。", "本工具帮助准备文件，不保证审查结果。请优先确认管辖出入境机关要求的文件。"],
  ja: ["見本の文章をそのまま写さないでください。日付・場所・したことは必ずご自身の実際の事実を書いてください。", "このツールは書類の準備を手伝うもので、審査の結果を約束するものではありません。管轄の出入国官署が求める書類をまず確認してください。"],
  vi: ["Đừng chép nguyên câu trong bản mẫu. Ngày, nơi chốn và việc bạn đã làm phải là sự thật của chính bạn.", "Công cụ này giúp chuẩn bị giấy tờ, không hứa hẹn kết quả thẩm tra. Hãy kiểm tra trước giấy tờ cơ quan xuất nhập cảnh có thẩm quyền yêu cầu."],
} as const;

export default async function Page({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  if (!isRpLocale(locale)) notFound();
  const l = locale;
  const base = `/${l}/review-prep`;
  return (
    <main className="rp-smp-page" data-rp="samples-page">
      <nav className="crumb"><a href={`/${l}`}>{CRUMB[l][0]}</a> &gt; <a href={base}>{CRUMB[l][1]}</a></nav>
      <h1 id="top">{WU.h1[l]}</h1>
      <p className="lead">{WU.lead[l]}</p>
      <p className="note-s">{WU.sample[l]}</p>
      <nav className="wk-toc" aria-label={WU.toc[l]} data-rp="walk-toc">
        <b>{WU.toc[l]}</b>
        <ol>{WALK.map((s, i) => <li key={s.id}><a href={`#step-${i + 1}`}><span className="n">{i + 1}</span>{s.title[l]}</a></li>)}</ol>
      </nav>
      <ol className="wk-steps" data-rp="walk-steps">
        {WALK.map((s, i) => {
          const shots = s.imgs.filter((x) => "shot" in x).length;
          return (
            <li key={s.id} id={`step-${i + 1}`} className="wk-step" data-step={s.id}>
              <div className="wk-step-h">
                <span className="wk-badge" aria-hidden="true"><span className="num">{i + 1}</span><span className="lbl">{wu("step", l, i + 1)}</span></span>
                <h2><span className="sr-only">{wu("step", l, i + 1)} · </span>{s.title[l]}</h2>
              </div>
              <p className="wk-desc">{s.desc[l]}</p>
              <div className={`wk-imgs${shots === 2 ? " two" : ""}`}>
                {s.imgs.map((im) => ("shot" in im
                  ? <figure key={im.shot} className="wk-shot" data-shot={im.shot}><img src={walkSrc(im.shot, l)} width={WALK_W} height={WALK_H} loading={i === 0 ? "eager" : "lazy"} decoding="async" alt={im.alt[l]} /></figure>
                  : <BigDoc key={im.doc} id={im.doc} lang={l} />))}
              </div>
              <p className="wk-tip" data-rp="walk-tip"><b>{WU.tip[l]}</b><span>{s.tip[l]}</span></p>
              {i < WALK.length - 1 && <p className="wk-next" aria-hidden="true"><span>{wu("step", l, i + 2)}</span></p>}
            </li>
          );
        })}
      </ol>
      <p className="cta">
        <a href={base} data-rp="samples-cta">{WU.start[l]}</a>
        <a className="sub" href={`${base}/statement`}>{WU.stmt[l]}</a>
        <a className="sub" href={`${base}/petition`}>{WU.pet[l]}</a>
      </p>
      <ul className="notes">{NOTES[l].map((n) => <li key={n}>{n}</li>)}</ul>
      <h2 className="wk-docs-h" id="docs-h">{WU.docsH[l]}</h2>
      <p className="lead">{WU.docsLead[l]}</p>
      <SampleGallery lang={l} variant="docs" />
    </main>
  );
}
