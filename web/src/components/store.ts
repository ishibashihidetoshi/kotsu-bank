"use client";
import { useEffect, useState } from "react";
import { SAMPLE_MEMOS, type CaseMemo, type Status } from "@/lib/sample";

// その端末の中だけに覚える（サーバーには送らない）。知らない人が書いたものを、ほかの人に見せないため
export type Role = "young" | "senpai" | "toryo";
export type LocalMemo = { id: string; title: string; condition: string; judgment: string; reason: string; boundary: string; question: string };
type Review = { status: Status; comment?: string };
export type Draft = { q: string; ids: string[]; answer: string };

const KEY = { role: "kb.role", memos: "kb.localMemos", cases: "kb.caseMemos", reviews: "kb.reviews", noRecord: "kb.noRecord", seen: "kb.seen", draft: "kb.draft" } as const;

function read<T>(k: string, fallback: T, store: Storage | undefined = globalThis.localStorage): T {
  try { const v = store?.getItem(k); return v ? (JSON.parse(v) as T) : fallback; } catch { return fallback; }
}
function write(k: string, v: unknown, store: Storage | undefined = globalThis.localStorage) {
  try { store?.setItem(k, JSON.stringify(v)); } catch { /* 容量や設定で書けなくても、画面は動かす */ }
}

export const getRole = () => read<Role>(KEY.role, "young");
export const setRole = (r: Role) => write(KEY.role, r);
export const getLocalMemos = () => read<LocalMemo[]>(KEY.memos, []);
export const seenIntro = () => read<boolean>(KEY.seen, false);
export const markIntroSeen = () => write(KEY.seen, true);

// 棟梁に聞いて残した判断メモに R31, R32… と番号を振る（本番の判断メモ30件には足さない）
export function addLocalMemo(m: Omit<LocalMemo, "id">): LocalMemo {
  const list = getLocalMemos();
  const memo = { ...m, id: `R${31 + list.length}` };
  write(KEY.memos, [...list, memo]);
  return memo;
}

// 「記録がありません」だった質問を数える（棟梁のホームに出す）
export const getNoRecord = () => read<string[]>(KEY.noRecord, []);
export const logNoRecord = (q: string) => write(KEY.noRecord, [...getNoRecord(), q].slice(-50));

// AI の答えから案件メモへ渡す下書き。タブを閉じれば消える
export const setDraft = (d: Draft) => write(KEY.draft, d, globalThis.sessionStorage);
export const getDraft = () => read<Draft | null>(KEY.draft, null, globalThis.sessionStorage);
export const clearDraft = () => globalThis.sessionStorage?.removeItem(KEY.draft);

// 案件メモ＝見本＋この端末で書いたもの。先輩の確認（合ってる・コメント）もこの端末にだけ覚える
export function getCaseMemos(): CaseMemo[] {
  const reviews = read<Record<string, Review>>(KEY.reviews, {});
  const mine = read<CaseMemo[]>(KEY.cases, []);
  return [...mine.slice().reverse(), ...SAMPLE_MEMOS].map((m) => ({ ...m, ...reviews[m.id] }));
}
export function addCaseMemo(m: Omit<CaseMemo, "id" | "date" | "author">): CaseMemo {
  const now = new Date();
  const memo = { ...m, id: `my${Date.now()}`, date: `${now.getMonth() + 1}/${now.getDate()}`, author: "佐々木さん" };
  write(KEY.cases, [...read<CaseMemo[]>(KEY.cases, []), memo]);
  return memo;
}
export function review(id: string, r: Review) {
  write(KEY.reviews, { ...read<Record<string, Review>>(KEY.reviews, {}), [id]: r });
}

// 端末の中のデータを読む。最初の描画（サーバー）では見本だけを出し、読み終わったら入れ替える
export function useCaseMemos() {
  const [memos, set] = useState<CaseMemo[]>(SAMPLE_MEMOS);
  const refresh = () => set(getCaseMemos());
  useEffect(() => { refresh(); }, []);
  return { memos, refresh };
}
