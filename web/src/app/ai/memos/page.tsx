import { MemoList } from "@/components/MemoList";
import { Seg } from "@/components/Seg";
import { memos } from "@/lib/memos";

export const metadata = { title: "棟梁の判断メモ | コツバンク" };

export default function Page() {
  // 検索の元データ（data/rules.json）をそのまま読む。二重に持たない
  const list = memos.map(({ id, title, condition, judgment, reason, boundary }) => ({ id, title, condition, judgment, reason, boundary }));
  return (
    <div className="stack">
      <div className="head">
        <div>
          <p className="sub">AI はこのメモだけを根拠に答えます</p>
          <h1 className="big">AI</h1>
        </div>
      </div>
      <Seg label="AI の切り替え" current="/ai/memos" items={[{ href: "/ai", label: "聞く" }, { href: "/ai/memos", label: `棟梁の判断メモ ${memos.length}` }]} />
      <MemoList memos={list} />
    </div>
  );
}
