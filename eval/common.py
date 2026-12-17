"""評価で共通に使うもの。アプリ（web/）と同じデータ・同じプロンプト・同じ埋め込みを使う。"""
import json
from functools import cache
from pathlib import Path

import anthropic
import boto3

ROOT = Path(__file__).resolve().parent.parent
DATA = ROOT / "data"
REGION = "ap-northeast-1"

RULES = json.loads((DATA / "rules.json").read_text())
QUESTIONS = json.loads((DATA / "questions.json").read_text())
PROMPTS = json.loads((DATA / "prompts.json").read_text())
RULE_BY_ID = {r["id"]: r for r in RULES}

# 1M トークンあたりのドル（2026-12 時点の公式の値段）
PRICES = {
    "claude-opus-5-5": (4.00, 20.00),
    "claude-sonnet-5-5": (2.00, 10.00),
    "claude-haiku-5-5": (0.10, 0.50),
}


def memo_text(m: dict) -> str:
    # web/src/lib/schema.ts の memoText と同じ形（変えるときは両方）
    return f"{m['title']}\n条件：{m['condition']}\n判断：{m['judgment']}\n理由：{m['reason']}\n境目：{m['boundary']}"


@cache
def bedrock():
    return boto3.client("bedrock-runtime", region_name=REGION)


def _invoke(model_id: str, body: dict) -> dict:
    r = bedrock().invoke_model(modelId=model_id, contentType="application/json", body=json.dumps(body))
    return json.loads(r["body"].read())


def embed(embedder: str, texts: list[str], kind: str) -> list[list[float]]:
    """web/src/lib/embed.ts と同じ呼び方。kind は document か query"""
    if embedder == "titan-v2":
        return [_invoke("amazon.titan-embed-text-v2:0", {"inputText": t, "dimensions": 1024})["embedding"] for t in texts]
    if embedder == "cohere-v4":
        out = []
        for i in range(0, len(texts), 96):
            r = _invoke("cohere.embed-v4:0", {
                "texts": texts[i:i + 96],
                "input_type": "search_document" if kind == "document" else "search_query",
                "embedding_types": ["float"],
            })
            out += r["embeddings"]["float"]
        return out
    raise ValueError(embedder)


def memo_vectors(embedder: str) -> dict[str, list[float]]:
    return json.loads((DATA / "embeddings" / f"{embedder}.json").read_text())["vectors"]


def cosine(a: list[float], b: list[float]) -> float:
    dot = sum(x * y for x, y in zip(a, b))
    na = sum(x * x for x in a) ** 0.5
    nb = sum(y * y for y in b) ** 0.5
    return dot / (na * nb)


def top_k(q: list[float], vectors: dict[str, list[float]], k: int = 3) -> list[str]:
    return [i for i, _ in sorted(((i, cosine(q, v)) for i, v in vectors.items()), key=lambda x: -x[1])[:k]]


@cache
def claude() -> anthropic.Anthropic:
    # キーは SSM から読む。画面にもファイルにも出さない
    key = boto3.client("ssm", region_name=REGION).get_parameter(
        Name="/kotsu-bank/anthropic-api-key", WithDecryption=True)["Parameter"]["Value"]
    return anthropic.Anthropic(api_key=key, max_retries=3)


def cost(model: str, usage) -> float:
    i, o = PRICES[model]
    return (usage.input_tokens * i + usage.output_tokens * o) / 1_000_000
