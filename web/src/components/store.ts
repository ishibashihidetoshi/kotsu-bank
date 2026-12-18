"use client";
// その端末の中だけに覚える（サーバーには送らない）。知らない人が書いたものを、ほかの人に見せないため
export type Role = "young" | "senpai" | "toryo";
export type LocalMemo = { id: string; title: string; condition: string; judgment: string; reason: string; boundary: string; question: string };

const KEY = { role: "kb.role", memos: "kb.localMemos" } as const;

function read<T>(k: string, fallback: T): T {
  try { const v = localStorage.getItem(k); return v ? (JSON.parse(v) as T) : fallback; } catch { return fallback; }
}
function write(k: string, v: unknown) {
  try { localStorage.setItem(k, JSON.stringify(v)); } catch { /* 容量や設定で書けなくても、画面は動かす */ }
}

export const getRole = () => read<Role>(KEY.role, "young");
export const setRole = (r: Role) => write(KEY.role, r);
export const getLocalMemos = () => read<LocalMemo[]>(KEY.memos, []);

// 棟梁に聞いて残した判断メモに R31, R32… と番号を振る（本番の判断メモ30件には足さない）
export function addLocalMemo(m: Omit<LocalMemo, "id">): LocalMemo {
  const list = getLocalMemos();
  const memo = { ...m, id: `R${31 + list.length}` };
  write(KEY.memos, [...list, memo]);
  return memo;
}
