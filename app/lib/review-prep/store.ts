// 신청인 입력은 이 기기(localStorage)에만 저장한다 — 서버에 보내지 않는다.
import { emptyPrep, type PrepState } from "./rules";

const K = { prep: "rp.prep.v1", stmt: "rp.statement.v1", owner: "rp.owner.v1", pet: "rp.pet.v1" } as const;
export type OwnerRef = { caseId: string; ownerKey: string; exp: number; sharedName?: string; summary?: string };

function read<T>(k: string): T | null {
  try { const s = localStorage.getItem(k); return s ? (JSON.parse(s) as T) : null; } catch { return null; }
}
function write(k: string, v: unknown) {
  try { localStorage.setItem(k, JSON.stringify(v)); } catch { /* 저장 공간 부족 등 — 화면 상태는 유지 */ }
}
export const loadPrep = (): PrepState => ({ ...emptyPrep(), ...(read<PrepState>(K.prep) || {}) });
export const savePrep = (p: PrepState) => write(K.prep, { ...p, updatedAt: new Date().toISOString() });
export const loadStmt = <T,>() => read<T>(K.stmt);
export const saveStmt = (v: unknown) => write(K.stmt, v);
export const loadOwner = () => { const o = read<OwnerRef>(K.owner); return o && o.exp > Date.now() ? o : null; };
export const saveOwner = (o: OwnerRef | null) => (o ? write(K.owner, o) : localStorage.removeItem(K.owner));
export const petDraftKey = (inviteId: string) => `${K.pet}.${inviteId}`;
export const loadPetLocal = <T,>(id: string) => read<T>(petDraftKey(id));
export const savePetLocal = (id: string, v: unknown) => write(petDraftKey(id), v);
export function clearAll() {
  try { Object.keys(localStorage).filter((k) => k.startsWith("rp.")).forEach((k) => localStorage.removeItem(k)); } catch { /* */ }
}
