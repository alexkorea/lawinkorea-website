// DEPLOY-FAIL-ALERT(맥7, 2026-12-06): 블로그 본문 HTML 은 워커 번들에 넣지 않는다 — 12-03~05 Pages Function 25 MiB 초과(8000101)로
// 일일 글 배포가 3일 실패했다. 본문 원천 = public/_post-body/<locale>/<slug>.json (scripts/build-blog-data.mjs 생성물, .gitignore).
//   · Cloudflare 워커(라이브·프리뷰): env.ASSETS 로 정적 자산을 직접 읽는다. 바깥 요청 /_post-body/* 는
//     _routes.json 에 exclude 가 없어 워커(OpenNext)가 404 로 답한다 → 공개 주소가 아니다.
//   · next build 프리렌더·next start(사업자번호 게이트): Cloudflare 컨텍스트가 없으니 파일에서 읽는다.
// 본문이 없으면 null — 페이지가 notFound() 한다(목록 정보와 본문은 같은 실행에서 같이 만들어진다). f6visa lib/post-body.ts 와 같은 구조.
import { getCloudflareContext } from "@opennextjs/cloudflare";

const SAFE = /^[a-z0-9][a-z0-9-]*$/;

type AssetsBinding = { fetch: (req: Request | string) => Promise<Response> };

function assetsBinding(): AssetsBinding | null {
  try {
    const env = getCloudflareContext().env as unknown as { ASSETS?: AssetsBinding };
    return env?.ASSETS ?? null;
  } catch {
    return null; // 빌드·next start: 컨텍스트 없음
  }
}

export type PostBody = { html: string; faq: { q: string; a: string }[] };

export async function getPostBody(locale: string, slug: string): Promise<PostBody | null> {
  if (!SAFE.test(locale) || !SAFE.test(slug)) return null;
  const rel = `/_post-body/${locale}/${slug}.json`;
  const assets = assetsBinding();
  if (assets) {
    const res = await assets.fetch(new Request(`https://assets.local${rel}`));
    if (!res.ok) return null;
    return (await res.json()) as PostBody;
  }
  const { readFile } = await import("node:fs/promises");
  const { join } = await import("node:path");
  try {
    return JSON.parse(await readFile(join(/* turbopackIgnore: true */ process.cwd(), "public", rel), "utf8")) as PostBody;
  } catch {
    return null;
  }
}
