"""results/*.json から README 用の表（results/summary.md）を作る。費用はかからない。
実行：cd eval && uv run summary.py
"""
import json
from pathlib import Path

R = Path(__file__).parent / "results"
YEN = 150  # 1ドル＝150円で概算
ret = json.loads((R / "retrieval.json").read_text())

lines = [f"# 評価の結果（{ret['date']}）", "", "## 埋め込み2種の比較（答えられる40問、AI を使わず機械で数える）", "",
         "| 埋め込み | 正解のメモが上位3件に全部入る | 上位5件に全部入る | 1位が正解 |", "|---|---|---|---|"]
for e, s in ret["embedders"].items():
    lines.append(f"| {e} | {s['recall_at_3']:.0%} | {s['recall_at_5']:.0%} | {s['hit_at_1']:.0%} |")

lines += ["", "## 答えの評価（50問。答えられる40問は AI が採点、記録にない10問は no_record の値で機械的に数える）", "",
          "| 検索 | モデル | 正答率（50問） | 答えられる40問 | 根拠のメモが正しい | 記録にない10問で「記録がない」 | 1問あたりの費用 |",
          "|---|---|---|---|---|---|---|"]
for f in sorted(R.glob("answers-*.json")):
    ans = json.loads(f.read_text())
    for m, d in ans["models"].items():
        s, c = d["summary"], d["summary"]["cost_per_question_usd"]
        lines.append(f"| {ans['embedder']}・{ans['k']}件 | {m} | {s['accuracy']:.0%} | {s['answerable_accuracy']:.0%} | {s['evidence_ok']:.0%} | {s['no_record_ok']:.0%} | ${c:.4f}（約{c * YEN:.2f}円） |")
lines.append("")
(R / "summary.md").write_text("\n".join(lines))
print("\n".join(lines))
