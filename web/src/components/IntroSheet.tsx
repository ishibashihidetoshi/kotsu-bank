"use client";
import Link from "next/link";
import { useEffect, useState } from "react";
import { markIntroSeen, seenIntro } from "./store";

// 初めて開いた人に、下から「これは何か」を出す。右上の ⓘ でいつでも開ける
export function IntroSheet() {
  const [open, setOpen] = useState(false);
  useEffect(() => { if (!seenIntro()) setOpen(true); }, []);
  const close = () => { markIntroSeen(); setOpen(false); };
  return (
    <>
      <button type="button" className="glass info" aria-label="このデモについて" onClick={() => setOpen(true)}>i</button>
      {open && (
        <div className="sheet-back" onClick={close}>
          <div className="glass sheet" role="dialog" aria-modal="true" aria-labelledby="intro" onClick={(e) => e.stopPropagation()}>
            <h2 id="intro">コツバンクへようこそ</h2>
            <p>熟練者の判断を「聞き出す・残す・使う・確かめる」AI のデモです。会社・人物・現場・天気は、すべて架空です。</p>
            <ul>
              <li>ホーム：右上で 若手／先輩／棟梁 を切り替えられます</li>
              <li>AI：棟梁の判断メモ30件だけを根拠に答えます（1日20回まで）</li>
              <li>案件メモ：この端末の中にだけ残り、サーバーには送りません</li>
            </ul>
            <div className="btns">
              <Link href="/about" className="ghost-btn grow" onClick={markIntroSeen}>くわしく見る</Link>
              <button type="button" className="dark-btn grow" onClick={close}>はじめる</button>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
