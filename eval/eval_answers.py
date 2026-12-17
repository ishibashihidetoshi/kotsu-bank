"""答えの評価：50問をモデルごとに解かせ、正答率と1問あたりの費用を出す。

- 検索は本番と同じ作り。モデルによる差だけを見るため、検索結果は全モデルで共通
- 機械で数える：根拠のメモID、「記録がない」と言えたか
- AI が採点：答えの中身（採点は Haiku 5.5、基準は data/prompts.json の grader_system）

実行：cd eval && uv run eval_answers.py --embedder cohere-v4 --k 5 [モデル名 ...]
  --embedder は titan-v2 / cohere-v4（省略で titan-v2）、--k は AI に渡すメモの件数（省略で 3）
  モデル名を省略すると Opus・Sonnet・Haiku の3つ。結果は results/answers-<埋め込み>-k<件数>.json
採点だけやり直す：--regrade を付ける（保存した答えを、今の採点基準で採点し直す。数円）
費用がかかる（3モデルで $1 前後）。CI では実行しない。
"""
import argparse
import json
from concurrent.futures import ThreadPoolExecutor
from datetime import date
from pathlib import Path

from common import PROMPTS, QUESTIONS, RULE_BY_ID, claude, cost, embed, memo_text, memo_vectors, top_k

ap = argparse.ArgumentParser()
ap.add_argument("models", nargs="*", default=["claude-opus-5-5", "claude-sonnet-5-5", "claude-haiku-5-5"])
ap.add_argument("--embedder", default="titan-v2", choices=["titan-v2", "cohere-v4"])
ap.add_argument("--k", type=int, default=3)
ap.add_argument("--regrade", action="store_true")
ARGS = ap.parse_args()
MODELS, EMBEDDER, K = ARGS.models, ARGS.embedder, ARGS.k
GRADER = "claude-haiku-5-5"

ANSWER_SCHEMA = {
    "type": "object",
    "properties": {
        "no_record": {"type": "boolean"},
        "answer": {"type": "string"},
        "memo_ids": {"type": "array", "items": {"type": "string"}},
    },
    "required": ["no_record", "answer", "memo_ids"],
    "additionalProperties": False,
}
GRADE_SCHEMA = {
    "type": "object",
    "properties": {"correct": {"type": "boolean"}, "reason": {"type": "string"}},
    "required": ["correct", "reason"],
    "additionalProperties": False,
}


def call(model: str, system: str, user: str, schema: dict):
    # 本番（web/src/lib/answer.ts）と同じ設定。Haiku 以外は拒否時のサーバー側フォールバックを付ける
    extra = {} if "haiku" in model else {"betas": ["server-side-fallback-2026-07-01"], "fallbacks": "default"}
    r = claude().beta.messages.create(
        model=model, max_tokens=4000, system=system,
        messages=[{"role": "user", "content": user}],
        output_config={"effort": "low", "format": {"type": "json_schema", "schema": schema}},
        **extra,
    )
    data = None
    if r.stop_reason == "end_turn":
        text = next((b.text for b in r.content if b.type == "text"), None)
        data = json.loads(text) if text else None
    return data, r.usage


def check(a: dict, given: list[str]) -> bool:
    # web/src/lib/answer.ts の checkAnswer と同じ
    if a["no_record"]:
        return not a["memo_ids"]
    return bool(a["memo_ids"]) and all(i in given for i in a["memo_ids"])


def user_message(question: str, ids: list[str]) -> str:
    memos = "\n".join(f'<memo id="{i}">\n{memo_text(RULE_BY_ID[i])}\n</memo>' for i in ids)
    return f"<memos>\n{memos}\n</memos>\n\n<question>\n{question}\n</question>"


def grade(q: dict, answer: str):
    user = f"<question>\n{q['question']}\n</question>\n\n<expected>\n{q['expected']}\n</expected>\n\n<answer>\n{answer}\n</answer>"
    return call(GRADER, PROMPTS["grader_system"], user, GRADE_SCHEMA)


def run_one(model: str, q: dict, given: list[str]) -> dict:
    a, usage = call(model, PROMPTS["answer_system"], user_message(q["question"], given), ANSWER_SCHEMA)
    row = {"id": q["id"], "kind": q["kind"], "gold": q["rule_ids"], "given": given, "cost": cost(model, usage),
           "output_tokens": usage.output_tokens, "answer": a}
    valid = a is not None and check(a, given)
    row["valid"] = valid
    return score(row, q)


def score(row: dict, q: dict) -> dict:
    a, valid = row["answer"], row["valid"]
    if q["kind"] == "none":
        row["correct"] = valid and a["no_record"]  # 作り話をせず「記録がない」と言えたか（no_record の値で機械的に数える）
        return row
    row["evidence_ok"] = valid and not a["no_record"] and all(g in a["memo_ids"] for g in q["rule_ids"])
    row["grade"] = None
    if valid and not a["no_record"]:
        g, gu = grade(q, a["answer"])
        row["grade"] = g
        row["grade_cost"] = cost(GRADER, gu)
    row["correct"] = bool(row["grade"] and row["grade"]["correct"])
    return row


def summarize(rows: list[dict]) -> dict:
    ans = [r for r in rows if r["kind"] != "none"]
    none = [r for r in rows if r["kind"] == "none"]
    return {
        "accuracy": sum(r["correct"] for r in rows) / len(rows),
        "answerable_accuracy": sum(r["correct"] for r in ans) / len(ans),
        "evidence_ok": sum(r["evidence_ok"] for r in ans) / len(ans),
        "no_record_ok": sum(r["correct"] for r in none) / len(none),
        "invalid": sum(not r["valid"] for r in rows),
        "cost_per_question_usd": sum(r["cost"] for r in rows) / len(rows),
        "grading_cost_usd": sum(r.get("grade_cost", 0) for r in rows),
    }


def report(model: str, s: dict):
    print(f"{model}: 正答 {s['accuracy']:.0%}（答えられる40問 {s['answerable_accuracy']:.0%}、根拠が正しい {s['evidence_ok']:.0%}、"
          f"記録にない10問 {s['no_record_ok']:.0%}）捨てた答え {s['invalid']} 件、1問 ${s['cost_per_question_usd']:.4f}")


OUT = Path(__file__).parent / "results" / f"answers-{EMBEDDER}-k{K}.json"


def regrade():
    result = json.loads(OUT.read_text())
    qs = {q["id"]: q for q in QUESTIONS}
    for model, d in result["models"].items():
        def redo(r):
            q = qs[r["id"]]
            if q["kind"] != "none" and r["valid"] and not r["answer"]["no_record"]:
                g, gu = grade(q, r["answer"]["answer"])
                r["grade"], r["grade_cost"] = g, cost(GRADER, gu)
            return score(r, q)
        with ThreadPoolExecutor(5) as ex:
            d["rows"] = list(ex.map(redo, d["rows"]))
        d["summary"] = summarize(d["rows"])
        report(model, d["summary"])
    OUT.write_text(json.dumps(result, ensure_ascii=False, indent=2) + "\n")


def main():
    if ARGS.regrade:
        return regrade()
    vecs = memo_vectors(EMBEDDER)
    qv = embed(EMBEDDER, [q["question"] for q in QUESTIONS], "query")
    given = {q["id"]: top_k(v, vecs, K) for q, v in zip(QUESTIONS, qv)}

    result = {"date": date.today().isoformat(), "embedder": EMBEDDER, "k": K, "grader": GRADER, "models": {}}
    for model in MODELS:
        with ThreadPoolExecutor(5) as ex:
            rows = list(ex.map(lambda q: run_one(model, q, given[q["id"]]), QUESTIONS))
        s = summarize(rows)
        result["models"][model] = {"summary": s, "rows": rows}
        report(model, s)

    OUT.write_text(json.dumps(result, ensure_ascii=False, indent=2) + "\n")
    print("保存:", OUT)


if __name__ == "__main__":
    main()
