"use client";
import { useEffect } from "react";

// iPhone でキーボードが出たら、タブバーを隠して入力欄をキーボードのすぐ上に出す。
// 入力欄に触れている間を「キーボードが出ている」とみなし、visualViewport で隠れた高さを --kb に入れる
export function useKeyboard() {
  useEffect(() => {
    const root = document.documentElement;
    const vv = window.visualViewport;
    const isText = (el: EventTarget | null) => el instanceof HTMLInputElement || el instanceof HTMLTextAreaElement;
    const update = () => {
      const kb = vv ? Math.max(0, window.innerHeight - vv.height - vv.offsetTop) : 0;
      root.style.setProperty("--kb", `${kb}px`);
    };
    const onIn = (e: FocusEvent) => { if (isText(e.target)) { root.classList.add("kb-open"); update(); } };
    const onOut = (e: FocusEvent) => { if (isText(e.target)) { root.classList.remove("kb-open"); root.style.setProperty("--kb", "0px"); } };
    document.addEventListener("focusin", onIn);
    document.addEventListener("focusout", onOut);
    vv?.addEventListener("resize", update);
    return () => {
      document.removeEventListener("focusin", onIn);
      document.removeEventListener("focusout", onOut);
      vv?.removeEventListener("resize", update);
      root.classList.remove("kb-open");
      root.style.removeProperty("--kb");
    };
  }, []);
}
