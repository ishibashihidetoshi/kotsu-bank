import ret from "../../../../eval/results/retrieval.json";
import ck3 from "../../../../eval/results/answers-cohere-v4-k3.json";
import ck5 from "../../../../eval/results/answers-cohere-v4-k5.json";
import tk3 from "../../../../eval/results/answers-titan-v2-k3.json";
import tk5 from "../../../../eval/results/answers-titan-v2-k5.json";
import v1old from "../../../../eval/results/interview-v1-old-grading.json";
import v1new from "../../../../eval/results/interview-v1-regraded.json";
import v2 from "../../../../eval/results/interview-v2.json";

export const metadata = { title: "評価 | コツバンク" };

const pct = (x: number) => `${Math.round(x * 100)}%`;
type S = { avg: number; min: number; max: number };
const range = (s?: S) => (s ? `${s.avg.toFixed(1)}（${s.min}〜${s.max}）` : "−");
const MODEL: Record<string, string> = { "claude-sonnet-5-5": "Sonnet 5.5", "claude-haiku-5-5": "Haiku 5.5" };
const EMB: Record<string, string> = { "titan-v2": "Titan V2", "cohere-v4": "Cohere Embed v4" };

type Answers = { embedder: string; k: number; models: Record<string, { summary: { accuracy: number; answerable_accuracy: number; evidence_ok: number; no_record_ok: number; cost_per_question_usd: number } }> };
type Iv = { conditions: Record<string, { found: S; found_with_boundary: S; found_with_reason?: S; found_complete?: S }> };

const answerRows = ([tk3, ck3, tk5, ck5] as unknown as Answers[]).flatMap((a) =>
  Object.entries(a.models).map(([m, d]) => ({ search: `${EMB[a.embedder]}・${a.k}件`, model: MODEL[m] ?? m, s: d.summary, live: a.embedder === "cohere-v4" && a.k === 5 && m === "claude-haiku-5-5" })));
const ivRows = ([["1回目・旧採点", v1old], ["1回目・新採点", v1new], ["2回目", v2]] as [string, Iv][]).flatMap(([label, d]) =>
  (["none", "method"] as const).map((c) => ({ label, cond: c === "method" ? "あり" : "なし", s: d.conditions[c] })));

export default function Page() {
  return (
    <div className="stack">
      <h1>評価：問題を決めて数える</h1>
      <p>「よく答えているように見える」を数字にしています。正解のメモID や「記録がない」はコードで数え、答えの中身だけを AI が採点します（採点基準は公開しています）。評価は手元で実行し、この画面は保存した結果を表示しています。</p>

      <section className="stack">
        <h2>答え：問題50問</h2>
        <p>答えられる40問と、記録にない10問です。本番は <strong>Cohere Embed v4・上位5件・Haiku 5.5</strong>（色つきの行）です。</p>
        <div className="table">
          <table>
            <thead><tr><th>検索</th><th>答えるモデル</th><th>正答率</th><th>根拠のメモが正しい</th><th>記録にない10問</th><th>1問の費用</th></tr></thead>
            <tbody>
              {answerRows.map((r) => (
                <tr key={r.search + r.model} className={r.live ? "live" : ""}>
                  <td>{r.search}</td><td>{r.model}</td><td>{pct(r.s.accuracy)}</td><td>{pct(r.s.evidence_ok)}</td><td>{pct(r.s.no_record_ok)}</td>
                  <td>約{(r.s.cost_per_question_usd * 150).toFixed(2)}円</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <p className="note">Cohere・3件の方が正答率は1問分高いですが、AI の採点をやり直すと1問ほど判定が変わるため、その差は採点のぶれの範囲です。コードで数える「根拠のメモが正しい」が高い5件を選びました。</p>
      </section>

      <section className="stack">
        <h2>検索：正解のメモを探せるか</h2>
        <div className="table">
          <table>
            <thead><tr><th>埋め込み</th><th>上位3件に正解が全部</th><th>上位5件に正解が全部</th><th>1位が正解</th></tr></thead>
            <tbody>
              {Object.entries(ret.embedders).map(([e, s]) => (
                <tr key={e}><td>{EMB[e] ?? e}</td><td>{pct(s.recall_at_3)}</td><td>{pct(s.recall_at_5)}</td><td>{pct(s.hit_at_1)}</td></tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      <section className="stack">
        <h2>聞き出し：隠しルール30件のうち何件</h2>
        <p>聞き手AI が最大40回質問します。聞き出し方の手法（具体的な1件を前に置く、条件を1つ振る、境目と理由を聞く、痛い目を見た例を先に、深追いしない）の「なし」「あり」を、各3回ずつ比べました。平均（最小〜最大）です。</p>
        <div className="table">
          <table>
            <thead><tr><th>回</th><th>手法</th><th>判断</th><th>＋境目</th><th>＋理由</th><th>全部</th></tr></thead>
            <tbody>
              {ivRows.map((r) => (
                <tr key={r.label + r.cond}>
                  <td>{r.label}</td><td>{r.cond}</td><td>{range(r.s.found)}</td><td>{range(r.s.found_with_boundary)}</td>
                  <td>{range(r.s.found_with_reason)}</td><td>{range(r.s.found_complete)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <p className="note">1回目は、ベテラン役が設定と違って広い質問にも答えすぎていたこと、採点が理由を数えていなかったことが分かりました。どちらも作りの不具合として直し、直す前と後を両方載せています。各3回の小さな実験なので、傾向として読んでください。</p>
      </section>
    </div>
  );
}
