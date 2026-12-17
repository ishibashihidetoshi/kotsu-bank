import { headers } from "next/headers";
import Script from "next/script";

// CSP の nonce をつけて Turnstile を読み込む（AI を呼ぶ画面だけ）
export async function TurnstileScript() {
  const nonce = (await headers()).get("x-nonce") ?? undefined;
  return <Script src="https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit" strategy="afterInteractive" nonce={nonce} />;
}

export const SITE_KEY = process.env.NEXT_PUBLIC_TURNSTILE_SITE_KEY ?? "";
