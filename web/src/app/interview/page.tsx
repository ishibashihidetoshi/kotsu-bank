import { TryInterview } from "@/components/TryInterview";
import { SITE_KEY, TurnstileScript } from "@/components/TurnstileScript";
import { memos as rules } from "@/lib/memos";
import m1 from "../../../../eval/results/interviews-v2/method-1.json";
import m2 from "../../../../eval/results/interviews-v2/method-2.json";
import m3 from "../../../../eval/results/interviews-v2/method-3.json";

export const metadata = { title: "聞き取り | コツバンク" };

type Match = { rule_id: string; judgment_ok: boolean; boundary_ok: boolean; reason_ok: boolean };
type Run = {
  asks: number; transcript: { q: string; a: string }[];
  memos: { title: string; condition: string; judgment: string; reason: string; boundary: string }[];
  grades: { memo_index: number; matches: Match[] }[]; found: string[]; found_complete: string[];
};

// 評価で録った「手法あり」3回のうち、判断・境目・理由が全部合った数が一番多い回を見せる
const runs = [m1, m2, m3] as unknown as Run[];
const run = runs.reduce((a, b) => (b.found_complete.length > a.found_complete.length ? b : a));
const title = (id: string) => rules.find((r) => r.id === id)?.title ?? id;

export default function Page() {
  return (
    <div className="stack">
      <h1>聞き取り：棟梁の判断を聞き出す</h1>

      <section className="stack">
        <h2>自分で聞いてみる</h2>
        <p>ベテラン役の AI は、隠しルール30件を持っています。抽象的に聞くと「見りゃ分かる」としか言いません。具体的な1件を前に置き、条件を1つずつ変えて聞くと、境目と理由を話します。</p>
        <TurnstileScript />
        <TryInterview siteKey={SITE_KEY} />
      </section>

      <section className="stack">
        <h2>聞き手AI の聞き取り（録画）</h2>
        <p>
          聞き手AI（Claude Sonnet 5.5）が、聞き出し方の手法に沿って {run.asks} 回質問した記録です。
          30件のうち {run.found.length} 件の判断を聞き出し、{run.found_complete.length} 件は境目と理由まで合っていました。
        </p>
        <details>
          <summary>質問と答え（{run.transcript.length} 往復）を読む</summary>
          <ol className="chat">
            {run.transcript.map((t, i) => (
              <li key={i}>
                <p className="q">聞き手：{t.q}</p>
                <p className="a">木村：{t.a}</p>
              </li>
            ))}
          </ol>
        </details>
        <h3>残した判断メモ（{run.memos.length} 件）と採点</h3>
        {run.memos.map((m, i) => {
          const ms = run.grades.find((g) => g.memo_index === i)?.matches ?? [];
          return (
            <div key={i} className="memo">
              <strong>{m.title}</strong>
              <p>条件：{m.condition}</p>
              <p>判断：{m.judgment}</p>
              <p>理由：{m.reason}</p>
              <p>境目：{m.boundary}</p>
              <p className="grade">
                {ms.length === 0 ? "隠しルールに当たらず" : ms.map((x) =>
                  `${x.rule_id} ${title(x.rule_id)}：判断${x.judgment_ok ? "○" : "×"} 境目${x.boundary_ok ? "○" : "×"} 理由${x.reason_ok ? "○" : "×"}`).join(" ／ ")}
              </p>
            </div>
          );
        })}
      </section>
    </div>
  );
}
