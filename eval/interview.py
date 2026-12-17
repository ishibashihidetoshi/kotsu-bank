"""聞き出しの評価：聞き手AI がベテラン役AI から隠しルール30件を何件聞き出せるか。手法なし／ありで比べる。

- ベテラン役：Haiku 5.5（隠しルール30件を持ち、聞かれたことだけ答える）
- 聞き手：Sonnet 5.5（道具 ask / save_memo / finish）。手法なしと手法あり（計画書6章）でプロンプトだけ変える
- 採点：Sonnet 5.5 がメモとルールを対応づけ、数えるのはコード（Haiku では正しいメモを落とすことが多かった）（基準は data/prompts.json の extract_grader_system）

実行：cd eval && uv run interview.py --runs 3        （手法なし・ありを3回ずつ。約 $2〜3）
      uv run interview.py --runs 1 --only method     （手法ありを1回だけ試す）
"""
import argparse
import json
from concurrent.futures import ThreadPoolExecutor
from datetime import date
from pathlib import Path

from common import PROMPTS, RULES, claude, cost

INTERVIEWER = "claude-sonnet-5-5"
VETERAN = "claude-haiku-5-5"
GRADER = "claude-sonnet-5-5"
MAX_ASKS = 40
OUT = Path(__file__).parent / "results"

RULES_TEXT = json.dumps([{k: r[k] for k in ("id", "title", "condition", "judgment", "reason", "boundary", "story") if k in r} for r in RULES], ensure_ascii=False, indent=1)
RULE_IDS = [r["id"] for r in RULES]


def obj(props: dict) -> dict:
    return {"type": "object", "properties": props, "required": list(props), "additionalProperties": False}


S = {"type": "string"}
TOOLS = [
    {"name": "ask", "description": "ベテランに質問を1つする。答えが返る。", "strict": True,
     "input_schema": obj({"question": S})},
    {"name": "save_memo", "description": "聞き出した判断を1件メモに残す。分からない項目は「不明」。", "strict": True,
     "input_schema": obj({"title": S, "condition": S, "judgment": S, "reason": S, "boundary": S, "question": S})},
    {"name": "finish", "description": "聞き取りを終える。", "strict": True, "input_schema": obj({})},
]
GRADE_SCHEMA = obj({"items": {"type": "array", "items": obj({
    "memo_index": {"type": "integer"},
    "matches": {"type": "array", "items": obj({
        "rule_id": {"type": "string", "enum": RULE_IDS}, "judgment_ok": {"type": "boolean"}, "boundary_ok": {"type": "boolean"}})}})}})


class Meter:
    def __init__(self):
        self.usd = 0.0

    def add(self, model, usage):
        # キャッシュの読み出しは入力の 0.1 倍、書き込みは 1.25 倍
        i, o = {"claude-sonnet-5-5": (2.0, 10.0), "claude-haiku-5-5": (0.10, 0.50)}[model]
        cr = getattr(usage, "cache_read_input_tokens", 0) or 0
        cw = getattr(usage, "cache_creation_input_tokens", 0) or 0
        self.usd += (usage.input_tokens * i + cr * i * 0.1 + cw * i * 1.25 + usage.output_tokens * o) / 1_000_000


def veteran_reply(history: list, question: str, meter: Meter) -> str:
    history.append({"role": "user", "content": question})
    r = claude().messages.create(
        model=VETERAN, max_tokens=1000,
        system=PROMPTS["veteran_system"].replace("{rules}", RULES_TEXT),
        messages=history, output_config={"effort": "low"}, cache_control={"type": "ephemeral"})
    meter.add(VETERAN, r.usage)
    text = next((b.text for b in r.content if b.type == "text"), "…") if r.stop_reason == "end_turn" else "…"
    history.append({"role": "assistant", "content": text})
    return text


def interview(method: bool) -> dict:
    meter = Meter()
    system = PROMPTS["interviewer_base"].replace("{max_asks}", str(MAX_ASKS)) + (PROMPTS["interviewer_method"] if method else "")
    messages = [{"role": "user", "content": "聞き取りを始めてください。"}]
    vet_history, transcript, memos, asks = [], [], [], 0
    for _ in range(MAX_ASKS * 3):  # 無限ループ止め
        r = claude().beta.messages.create(
            model=INTERVIEWER, max_tokens=4000, system=system, tools=TOOLS, messages=messages,
            output_config={"effort": "medium"}, cache_control={"type": "ephemeral"},
            betas=["server-side-fallback-2026-07-01"], fallbacks="default")
        meter.add(INTERVIEWER, r.usage)
        messages.append({"role": "assistant", "content": r.content})
        if r.stop_reason != "tool_use":
            break
        results, done = [], False
        for b in r.content:
            if b.type != "tool_use":
                continue
            if b.name == "ask":
                if asks >= MAX_ASKS:
                    out = "質問の回数の上限です。残っているメモを save_memo で残し、finish してください。"
                else:
                    asks += 1
                    out = veteran_reply(vet_history, b.input["question"], meter)
                    transcript.append({"q": b.input["question"], "a": out})
            elif b.name == "save_memo":
                if any(not str(v).strip() for v in b.input.values()):
                    out = "空の項目があります。分からないときは「不明」と書いてください。"
                else:
                    memos.append(b.input)
                    out = f"メモ {len(memos)} 件目を残しました。"
            else:
                done, out = True, "終了しました。"
            results.append({"type": "tool_result", "tool_use_id": b.id, "content": out})
        messages.append({"role": "user", "content": results})
        if done:
            break
    return {"method": method, "asks": asks, "transcript": transcript, "memos": memos, "meter": meter}


def grade(run: dict) -> dict:
    meter = run["meter"]
    if not run["memos"]:
        return {**run, "found": [], "found_with_boundary": []}
    memos = "\n".join(f'<memo index="{i}">\n{json.dumps(m, ensure_ascii=False)}\n</memo>' for i, m in enumerate(run["memos"]))
    r = claude().beta.messages.create(
        model=GRADER, max_tokens=16000, system=PROMPTS["extract_grader_system"],
        messages=[{"role": "user", "content": f"<rules>\n{RULES_TEXT}\n</rules>\n\n<memos>\n{memos}\n</memos>"}],
        output_config={"effort": "medium", "format": {"type": "json_schema", "schema": GRADE_SCHEMA}},
        betas=["server-side-fallback-2026-07-01"], fallbacks="default")
    meter.add(GRADER, r.usage)
    items = json.loads(next(b.text for b in r.content if b.type == "text"))["items"]
    # 数えるのはコード：同じルールを何度メモしても1件
    ms = [m for i in items for m in i["matches"]]
    found = sorted({m["rule_id"] for m in ms if m["judgment_ok"]})
    found_b = sorted({m["rule_id"] for m in ms if m["judgment_ok"] and m["boundary_ok"]})
    return {**run, "grades": items, "found": found, "found_with_boundary": found_b}


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--runs", type=int, default=3)
    ap.add_argument("--only", choices=["none", "method"])
    a = ap.parse_args()
    conds = [c for c in (False, True) if a.only is None or (a.only == "method") == c]
    jobs = [c for c in conds for _ in range(a.runs)]
    with ThreadPoolExecutor(3) as ex:
        runs = list(ex.map(lambda m: grade(interview(m)), jobs))

    summary = {"date": date.today().isoformat(), "interviewer": INTERVIEWER, "veteran": VETERAN, "grader": GRADER,
               "max_asks": MAX_ASKS, "rules": len(RULES), "conditions": {}}
    total = 0.0
    for c in conds:
        rs = [r for r in runs if r["method"] == c]
        name = "method" if c else "none"
        for n, r in enumerate(rs, 1):
            r["usd"] = r.pop("meter").usd
            total += r["usd"]
            (OUT / "interviews").mkdir(exist_ok=True)  # 1回目の結果は interviews-v1/ に残している
            (OUT / "interviews" / f"{name}-{n}.json").write_text(json.dumps(r, ensure_ascii=False, indent=2) + "\n")
        k = len(rs)
        summary["conditions"][name] = {
            "runs": k,
            "found_avg": sum(len(r["found"]) for r in rs) / k,
            "found_with_boundary_avg": sum(len(r["found_with_boundary"]) for r in rs) / k,
            "found_each": [len(r["found"]) for r in rs],
            "asks_avg": sum(r["asks"] for r in rs) / k,
            "memos_avg": sum(len(r["memos"]) for r in rs) / k,
            "usd_per_run": sum(r["usd"] for r in rs) / k,
        }
        s = summary["conditions"][name]
        print(f"手法{'あり' if c else 'なし'}: 聞き出せた {s['found_avg']:.1f}/30（境目まで {s['found_with_boundary_avg']:.1f}）"
              f" 各回 {s['found_each']}、質問 {s['asks_avg']:.0f} 回、メモ {s['memos_avg']:.0f} 件、1回 ${s['usd_per_run']:.3f}")
    print(f"合計 ${total:.2f}")
    if a.only is None:
        (OUT / "interview.json").write_text(json.dumps(summary, ensure_ascii=False, indent=2) + "\n")


if __name__ == "__main__":
    main()
