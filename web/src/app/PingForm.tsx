"use client";
import { useState } from "react";

// Turnstile はフォームの中に cf-turnstile-response という隠し項目を自動で入れる
export function PingForm({ siteKey }: { siteKey: string }) {
  const [msg, setMsg] = useState("");
  async function onSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const token = String(new FormData(e.currentTarget).get("cf-turnstile-response") ?? "");
    setMsg("確認しています…");
    const res = await fetch("/api/ping", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ token }),
    });
    const data = await res.json();
    setMsg(res.ok ? `つながりました（埋め込み ${data.dims} 次元）` : `${data.error}（ID: ${data.requestId}）`);
    (window as unknown as { turnstile?: { reset: () => void } }).turnstile?.reset();
  }
  return (
    <form onSubmit={onSubmit}>
      <div className="cf-turnstile" data-sitekey={siteKey} />
      <button type="submit">AWS までつながるか試す</button>
      <p aria-live="polite">{msg}</p>
    </form>
  );
}
