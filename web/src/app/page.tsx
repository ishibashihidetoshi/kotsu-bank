import { headers } from "next/headers";
import Script from "next/script";
import { PingForm } from "./PingForm";

export default async function Page() {
  const nonce = (await headers()).get("x-nonce") ?? undefined; // 毎回の描画で nonce を受け取る（動的描画）
  return (
    <main>
      <h1>こんにちは、kotsu-bank です</h1>
      <p>熟練者の判断を聞き出し、残し、使い、測る AI のデモを作っています。登場する会社・人物・数字はすべて架空です。</p>
      <p className="note">個人情報や会社の情報は入力しないでください。</p>
      <Script src="https://challenges.cloudflare.com/turnstile/v0/api.js" strategy="afterInteractive" nonce={nonce} />
      <PingForm siteKey={process.env.NEXT_PUBLIC_TURNSTILE_SITE_KEY ?? ""} />
    </main>
  );
}
