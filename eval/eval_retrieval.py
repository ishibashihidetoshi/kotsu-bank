"""埋め込み2種の比較：正解のメモが検索の上位3件・5件（と1位）に入るか。AI を使わず機械で数える。

実行：cd eval && uv run eval_retrieval.py
"""
import json
from datetime import date

from common import QUESTIONS, embed, memo_vectors, top_k

answerable = [q for q in QUESTIONS if q["rule_ids"]]
result = {"date": date.today().isoformat(), "questions": len(answerable), "embedders": {}}

for e in ["titan-v2", "cohere-v4"]:
    vecs = memo_vectors(e)
    qv = embed(e, [q["question"] for q in answerable], "query")
    rows = []
    for q, v in zip(answerable, qv):
        top = top_k(v, vecs, 5)
        rows.append({
            "id": q["id"], "kind": q["kind"], "gold": q["rule_ids"], "top5": top,
            "all_in_top3": all(r in top[:3] for r in q["rule_ids"]),
            "all_in_top5": all(r in top for r in q["rule_ids"]),
            "any_in_top1": top[0] in q["rule_ids"],
        })
    n = len(rows)
    result["embedders"][e] = {
        "recall_at_3": sum(r["all_in_top3"] for r in rows) / n,
        "recall_at_5": sum(r["all_in_top5"] for r in rows) / n,
        "hit_at_1": sum(r["any_in_top1"] for r in rows) / n,
        "misses_at_3": [r for r in rows if not r["all_in_top3"]],
    }
    print(f"{e}: 正解が全部 上位3件に {sum(r['all_in_top3'] for r in rows)}/{n}・上位5件に {sum(r['all_in_top5'] for r in rows)}/{n}、1位が正解 {sum(r['any_in_top1'] for r in rows)}/{n}")

out = __import__("pathlib").Path(__file__).parent / "results" / "retrieval.json"
out.write_text(json.dumps(result, ensure_ascii=False, indent=2) + "\n")
print("保存:", out)
