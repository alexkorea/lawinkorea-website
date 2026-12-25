// 접수 뒤 화면이 폼 아래쪽에 머물러 «접수됨»이 안 보이던 것 — 접수 문구가 나타나는 순간 화면 가운데로 올린다. ref={showDone} 으로 쓴다.
export function showDone(el: HTMLElement | null) {
  el?.scrollIntoView({ block: "center", behavior: "instant" });
}
