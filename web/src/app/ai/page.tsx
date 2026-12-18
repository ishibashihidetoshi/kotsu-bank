import { AskChat } from "@/components/AskChat";
import { Seg } from "@/components/Seg";
import { SITE_KEY, TurnstileScript } from "@/components/TurnstileScript";
import { memos } from "@/lib/memos";

export const metadata = { title: "AI | コツバンク" };

export default function Page() {
  return (
    <div className="stack">
      <TurnstileScript />
      <AskChat siteKey={SITE_KEY} base={memos.length}
        seg={<Seg label="AI の切り替え" current="/ai" items={[{ href: "/ai", label: "聞く" }, { href: "/ai/memos", label: `棟梁の判断メモ ${memos.length}` }]} />} />
    </div>
  );
}
