// 신청인 입력은 이 기기(localStorage)에만 저장한다 — 서버에 보내지 않는다.
// LAW-STORE-1201(보스 8705·8707):
//  · 저장할 때마다 마지막 수정 시각을 rp.touch.v1 에 남긴다(신청인 몫 "app", 탄원인 몫 "pet:<초대id>").
//  · 마지막 수정 뒤 7일이 지나면 다음 접속 때 그 저장분을 자동으로 지운다(purgeExpired).
//  · 내려받은 직후 [지우기]를 고르면 지우고, 이 화면에서는 더 저장하지 않는다(pauseSaving).
import { emptyPrep, migratePrep, type PrepState } from "./rules";

const K = { prep: "rp.prep.v1", stmt: "rp.statement.v1", owner: "rp.owner.v1", pet: "rp.pet.v1", touch: "rp.touch.v1" } as const;
export const KEEP_DAYS = 7;
const KEEP_MS = KEEP_DAYS * 86400_000;
const APP_KEYS = [K.prep, K.stmt, K.owner];
export type OwnerRef = { caseId: string; ownerKey: string; exp: number; sharedName?: string; summary?: string };

let paused = false; // 내려받은 뒤 지운 화면 — 새로고침 전까지 다시 저장하지 않는다
export const pauseSaving = () => { paused = true; };
export const savingPaused = () => paused;

function read<T>(k: string): T | null {
  try { const s = localStorage.getItem(k); return s ? (JSON.parse(s) as T) : null; } catch { return null; }
}
function rawWrite(k: string, v: unknown) {
  try { localStorage.setItem(k, JSON.stringify(v)); } catch { /* 저장 공간 부족 등 — 화면 상태는 유지 */ }
}
type Touch = Record<string, number>;
const readTouch = (): Touch => read<Touch>(K.touch) || {};
function touch(scope: string) { const t = readTouch(); t[scope] = Date.now(); rawWrite(K.touch, t); }
function untouch(scope: string) { const t = readTouch(); delete t[scope]; if (Object.keys(t).length) rawWrite(K.touch, t); else try { localStorage.removeItem(K.touch); } catch { /* */ } }
function write(k: string, v: unknown, scope: string) {
  if (paused) return;
  // 내용이 같으면 쓰지 않는다 — 화면을 열기만 해도 '마지막 수정 시각'이 바뀌지 않게
  try { if (localStorage.getItem(k) === JSON.stringify(v)) return; } catch { /* */ }
  rawWrite(k, v);
  touch(scope);
}
const petScope = (inviteId: string) => `pet:${inviteId.replace(/\.ai$/, "")}`;

export const loadPrep = (): PrepState => migratePrep({ ...emptyPrep(), ...(read<PrepState>(K.prep) || {}) });
export function savePrep(p: PrepState) {
  const strip = (x: unknown) => { const { updatedAt: _u, ...r } = (x || {}) as Record<string, unknown>; void _u; return JSON.stringify(r); };
  const prev = read<PrepState & { updatedAt?: string }>(K.prep);
  if (prev && strip(prev) === strip(p)) return;
  write(K.prep, { ...p, updatedAt: new Date().toISOString() }, "app");
}
export const loadStmt = <T,>() => read<T>(K.stmt);
export const saveStmt = (v: unknown) => write(K.stmt, v, "app");
export const loadOwner = () => { const o = read<OwnerRef>(K.owner); return o && o.exp > Date.now() ? o : null; };
export const saveOwner = (o: OwnerRef | null) => (o ? write(K.owner, o, "app") : localStorage.removeItem(K.owner));
export const petDraftKey = (inviteId: string) => `${K.pet}.${inviteId}`;
export const loadPetLocal = <T,>(id: string) => read<T>(petDraftKey(id));
export const savePetLocal = (id: string, v: unknown) => write(petDraftKey(id), v, petScope(id));
export function clearAll() {
  try { Object.keys(localStorage).filter((k) => k.startsWith("rp.")).forEach((k) => localStorage.removeItem(k)); } catch { /* */ }
}
/** 신청인 몫(필요서류·반성문·탄원 요청 기록)만 지운다 — 같은 기기의 탄원인 작성분은 그대로 */
export function clearApp() {
  try { APP_KEYS.forEach((k) => localStorage.removeItem(k)); } catch { /* */ }
  untouch("app");
}
export function clearPet(inviteId: string) {
  try { localStorage.removeItem(petDraftKey(inviteId)); localStorage.removeItem(petDraftKey(`${inviteId}.ai`)); localStorage.removeItem(petDraftKey(`${inviteId}.tr`)); } catch { /* */ }
  untouch(petScope(inviteId));
}

/** 신청인 저장분이 있으면 마지막 수정 시각(ms), 없으면 0 */
export function appSavedAt(): number {
  try {
    const has = APP_KEYS.some((k) => {
      if (k === K.prep) { const p = read<PrepState>(k); return !!p && (!!p.situation || p.offenses?.length > 0 || p.immig?.length > 0 || Object.keys(p.answers || {}).length > 0); }
      return localStorage.getItem(k) !== null;
    });
    if (!has) return 0;
    const t = readTouch().app;
    if (t) return t;
    const u = Date.parse(read<{ updatedAt?: string }>(K.prep)?.updatedAt || "");
    return Number.isFinite(u) ? u : Date.now();
  } catch { return 0; }
}
export function petSavedAt(inviteId: string): number {
  try { return localStorage.getItem(petDraftKey(inviteId)) !== null ? readTouch()[petScope(inviteId)] || Date.now() : 0; } catch { return 0; }
}

/**
 * 마지막 수정 뒤 7일이 지난 저장분을 지운다. 시각 기록이 없는 옛 저장분은 지금 시각을 처음 기록으로 삼는다(바로 지우지 않음).
 * 지운 것이 있으면 { app, pets } 를 돌려준다(화면 안내 1줄).
 */
export function purgeExpired(): { app: boolean; pets: number } {
  const res = { app: false, pets: 0 };
  try {
    const now = Date.now();
    const t = readTouch();
    let changed = false;
    // 시각이 없는 옛 저장분 — 기록만 시작
    if (t.app === undefined && APP_KEYS.some((k) => localStorage.getItem(k) !== null)) {
      const u = Date.parse(read<{ updatedAt?: string }>(K.prep)?.updatedAt || "");
      t.app = Number.isFinite(u) ? u : now; changed = true;
    }
    for (const k of Object.keys(localStorage)) {
      if (!k.startsWith(`${K.pet}.`) || k.endsWith(".ai")) continue;
      const sc = petScope(k.slice(K.pet.length + 1));
      if (t[sc] === undefined) { t[sc] = now; changed = true; }
    }
    if (changed) rawWrite(K.touch, t);
    if (t.app !== undefined && now - t.app > KEEP_MS) { clearApp(); res.app = true; }
    for (const [sc, at] of Object.entries(readTouch())) {
      if (sc.startsWith("pet:") && now - at > KEEP_MS) { clearPet(sc.slice(4)); res.pets++; }
    }
  } catch { /* 저장소 사용 불가 */ }
  return res;
}

// 한 번 고른 뒤(이어서/새로 시작)에는 같은 탭에서 화면을 옮겨 다녀도 다시 묻지 않는다
const SESSION = "rp.session.choice";
export const sessionChosen = (scope: string) => { try { return sessionStorage.getItem(`${SESSION}.${scope}`) === "1"; } catch { return true; } };
export const markChosen = (scope: string) => { try { sessionStorage.setItem(`${SESSION}.${scope}`, "1"); } catch { /* */ } };
