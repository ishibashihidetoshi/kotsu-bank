"""results/*.json から README 用の表（results/summary.md）を作る。費用はかからない。
実行：cd eval && uv run summary.py
"""
import json
from pathlib import Path

R = Path(__file__).parent / "results"
ret = json.loads((R / "retrieval.json").read_text())
ans = json.loads((R / "answers.json").read_text())
YEN = 150  # 1ドル＝150円で概算

lines = [f"# 評価の結果（{ans['date']}）", "", "## 埋め込み2種の比較（答えられる40問）", "",
         "| 埋め込み | 正解のメモが上位3件に全部入る | 1位が正解 |", "|---|---|---|"]
for e, s in ret["embedders"].items():
    lines.append(f"| {e} | {s['recall_at_3']:.0%} | {s['hit_at_1']:.0%} |")
lines += ["", f"## 答えの評価（50問、検索は {ans['embedder']} の上位3件、採点は {ans['grader']}）", "",
          "| モデル | 正答率（50問） | 答えられる40問 | 根拠のメモが正しい | 記録にない10問で「記録がない」 | 作り話をしなかった | 1問あたりの費用 |",
          "|---|---|---|---|---|---|---|"]
total = 0.0
for m, d in ans["models"].items():
    s = d["summary"]
    total += s["cost_per_question_usd"] * len(d["rows"]) + s["grading_cost_usd"]
    c = s["cost_per_question_usd"]
    lines.append(f"| {m} | {s['accuracy']:.0%} | {s['answerable_accuracy']:.0%} | {s['evidence_ok']:.0%} | {s['no_record_ok']:.0%} | {s['no_fabrication']:.0%} | ${c:.4f}（約{c * YEN:.2f}円） |")
lines += ["", f"この評価1回の費用：約 ${total:.2f}（約{total * YEN:.0f}円）", ""]
(R / "summary.md").write_text("\n".join(lines))
print("\n".join(lines))
