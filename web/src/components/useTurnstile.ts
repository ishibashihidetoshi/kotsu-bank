"use client";
import { useCallback, useEffect, useRef, useState } from "react";

type TS = {
  render: (el: HTMLElement, o: Record<string, unknown>) => string;
  reset: (id: string) => void;
  remove: (id: string) => void;
};
const ts = () => (window as unknown as { turnstile?: TS }).turnstile;

// Turnstile の確認が済むまで ready は false。AI を呼ぶボタンは ready でなければ押せない。
// next() はトークンを1つ受け取り、すぐに取り直す（同じトークンは2回使えない）。まだなら済むまで待つ
export function useTurnstile(siteKey: string) {
  const ref = useRef<HTMLDivElement>(null);
  const id = useRef<string | null>(null);
  const token = useRef("");
  const waiting = useRef<((t: string) => void)[]>([]);
  const [ready, setReady] = useState(false);

  useEffect(() => {
    const got = (t: string) => {
      const w = waiting.current.shift();
      if (w) { w(t); refresh(); return; }
      token.current = t;
      setReady(true);
    };
    const lost = () => { token.current = ""; setReady(false); };
    const refresh = () => { lost(); if (id.current) ts()?.reset(id.current); };
    const timer = setInterval(() => {
      if (!ts() || !ref.current || id.current) return;
      clearInterval(timer);
      id.current = ts()!.render(ref.current, {
        sitekey: siteKey, appearance: "interaction-only", callback: got, "expired-callback": lost, "error-callback": lost,
      });
    }, 200);
    return () => {
      clearInterval(timer);
      if (id.current) ts()?.remove(id.current);
      id.current = null;
    };
  }, [siteKey]);

  const next = useCallback((): Promise<string> => {
    if (token.current) {
      const t = token.current;
      token.current = "";
      setReady(false);
      if (id.current) ts()?.reset(id.current);
      return Promise.resolve(t);
    }
    return new Promise((resolve) => waiting.current.push(resolve));
  }, []);

  return { ref, ready, next };
}
