"use client";
import { useCallback, useEffect, useRef, useState } from "react";

type TS = {
  render: (el: HTMLElement, o: { sitekey: string; callback: (t: string) => void; "expired-callback": () => void; "error-callback": () => void }) => string;
  reset: (id: string) => void;
  remove: (id: string) => void;
};

// Turnstile の確認が済むまで token は空。AI を呼ぶボタンは token が空なら押せない。
// 1回使ったら take() でトークンを受け取り、すぐに取り直す（同じトークンは2回使えない）
export function useTurnstile(siteKey: string) {
  const ref = useRef<HTMLDivElement>(null);
  const id = useRef<string | null>(null);
  const [token, setToken] = useState("");

  useEffect(() => {
    const timer = setInterval(() => {
      const ts = (window as unknown as { turnstile?: TS }).turnstile;
      if (!ts || !ref.current || id.current) return;
      clearInterval(timer);
      id.current = ts.render(ref.current, {
        sitekey: siteKey,
        callback: setToken,
        "expired-callback": () => setToken(""),
        "error-callback": () => setToken(""),
      });
    }, 200);
    return () => {
      clearInterval(timer);
      const ts = (window as unknown as { turnstile?: TS }).turnstile;
      if (ts && id.current) ts.remove(id.current);
      id.current = null;
    };
  }, [siteKey]);

  const take = useCallback(() => {
    const t = token;
    setToken("");
    const ts = (window as unknown as { turnstile?: TS }).turnstile;
    if (ts && id.current) ts.reset(id.current);
    return t;
  }, [token]);

  return { ref, ready: token !== "", take };
}
