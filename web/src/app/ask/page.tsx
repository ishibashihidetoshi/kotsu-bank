import { AskForm } from "@/components/AskForm";
import { SITE_KEY, TurnstileScript } from "@/components/TurnstileScript";

export const metadata = { title: "質問 | コツバンク" };

export default function Page() {
  return (
    <div className="stack">
      <h1>質問：若手として聞く</h1>
      <p>聞き出した判断メモ30件から近いものを探し、メモだけを根拠に答えます。メモにないことは作らずに「記録がありません」と答えます。</p>
      <TurnstileScript />
      <AskForm siteKey={SITE_KEY} />
    </div>
  );
}
