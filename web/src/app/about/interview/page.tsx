import Link from "next/link";
import { memos as rules } from "@/lib/memos";
import m1 from "../../../../../eval/results/interviews-v2/method-1.json";
import m2 from "../../../../../eval/results/interviews-v2/method-2.json";
import m3 from "../../../../../eval/results/interviews-v2/method-3.json";

export const metadata = { title: "聞き取りの例 | コツバンク" };

type Match = { rule_id: string; judgment_ok: boolean; boundary_ok: boolean; reason_ok: boolean };
type Run = {
  asks: number; transcript: { q: string; a: string }[];
  memos: { title: string; condition: string; judgment: string; reason: string; boundary: string }[];
  grades: { memo_index: number; matches: Match[] }[]; found: string[]; found_complete: string[];
};

// 評価で録った「手法あり」3回のうち、判断・境目・理由が全部合った数が一番多い回。ファイルを読むだけで AI は呼ばない
const run = ([m1, m2, m3] as unknown as Run[]).reduce((a, b) => (b.found_complete.length > a.found_complete.length ? b : a));
const title = (id: string) => rules.find((r) => r.id === id)?.title ?? id;

export default function Page() {
  return (
    <div className="stack">
      <div className="head"><div><p className="sub"><Link href="/">‹ ホーム</Link></p><h1>聞き取りの例</h1></div></div>
      <section className="glass card stack-s">
        <p>聞き手の AI（Claude Sonnet 5.5）が、聞き出し方の手法に沿って、棟梁役の AI（Claude Haiku 5.5）に {run.transcript.length} 回質問した記録です。評価で録った3回のうち、一番よかった回を載せています。</p>
        <p className="strong">30件のうち {run.found.length} 件の判断を聞き出し、{run.found_complete.length} 件は境目と理由まで合っていました。</p>
        <p className="hint">棟梁役も AI で、話の中身はすべて架空です。この画面は記録を読むだけで、AI は呼びません。</p>
      </section>

      <h2 className="lab">質問と答え</h2>
      <div className="chat">
        {run.transcript.map((t, i) => (
          <div key={i} className="stack-s">
            <p className="me">{t.q}</p>
            <div className="toryo"><span className="avatar ink" aria-hidden="true">木</span><p className="glass">{t.a}</p></div>
          </div>
        ))}
      </div>

      <h2 className="lab">残した判断メモ（{run.memos.length} 件）と採点</h2>
      <ul className="stack-s">
        {run.memos.map((m, i) => {
          const ms = run.grades.find((g) => g.memo_index === i)?.matches ?? [];
          return (
            <li key={i} className="glass card stack-s">
              <p className="strong">{m.title}</p>
              <dl className="detail flat">
                <dt>条件</dt><dd>{m.condition}</dd>
                <dt>判断</dt><dd>{m.judgment}</dd>
                <dt>理由</dt><dd>{m.reason}</dd>
                <dt>境目</dt><dd>{m.boundary}</dd>
              </dl>
              <div className="chips">
                {ms.length === 0 && <span className="st wait-y">隠しルールに当たらず</span>}
                {ms.map((x) => (
                  <span key={x.rule_id} className={x.judgment_ok && x.boundary_ok && x.reason_ok ? "st here" : "st acc"}>
                    {x.rule_id} {title(x.rule_id)}：判断{x.judgment_ok ? "○" : "×"} 境目{x.boundary_ok ? "○" : "×"} 理由{x.reason_ok ? "○" : "×"}
                  </span>
                ))}
              </div>
            </li>
          );
        })}
      </ul>
      <p className="hint center"><Link href="/about">評価の表は「このデモについて」へ</Link></p>
    </div>
  );
}
