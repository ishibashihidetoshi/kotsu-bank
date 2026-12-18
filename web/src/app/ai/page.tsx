import { AskChat } from "@/components/AskChat";
import { Seg } from "@/components/Seg";
import { SITE_KEY, TurnstileScript } from "@/components/TurnstileScript";
import { headers } from "next/headers";
import { config } from "@/lib/config";
import { memos } from "@/lib/memos";
import { hashIp, remainingToday } from "@/lib/rateLimit";
import { clientIp } from "@/lib/request";
import { secret } from "@/lib/secrets";

export const metadata = { title: "AI | コツバンク" };

async function left(perIp: number): Promise<number | null> {
  try {
    const ip = clientIp(await headers());
    return await remainingToday(hashIp(ip ?? "unknown", await secret("ip-hash-salt")), perIp);
  } catch {
    return null; // 秘密の値が読めないときなど。画面は「1日○回まで」を出す
  }
}

export default async function Page() {
  const perIp = config().DAILY_LIMIT_PER_IP;
  return (
    <div className="stack">
      <TurnstileScript />
      <AskChat siteKey={SITE_KEY} perIp={perIp} initialLeft={await left(perIp)}
        seg={<Seg label="AI の切り替え" current="/ai" items={[{ href: "/ai", label: "聞く" }, { href: "/ai/memos", label: `棟梁の判断メモ ${memos.length}` }]} />} />
    </div>
  );
}
