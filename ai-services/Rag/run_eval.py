"""Baseline evaluation.  Run from the rag/ folder:  python -m eval.run_eval eval/golden.jsonl

golden.jsonl line format:
{"tenant_id":"demo","lang":"en","question":"...","must_contain":["85,000"],"should_refuse":false}
Metrics: retrieval hit-rate@k, answer correctness (substring match), correct refusal rate, per language.
"""
import json
import sys
from collections import defaultdict
from answer import answer
from retrieve import retrieve

rows = [json.loads(l) for l in open(sys.argv[1], encoding="utf-8") if l.strip()]
stats = defaultdict(lambda: {"n": 0, "retr": 0, "correct": 0, "refuse_ok": 0, "refuse_n": 0})

for r in rows:
    s = stats[r.get("lang", "?")]
    s["n"] += 1
    if r.get("should_refuse"):
        s["refuse_n"] += 1
        s["refuse_ok"] += answer(r["question"], r["tenant_id"])["escalate"]
        continue
    hits = retrieve(r["question"], r["tenant_id"])
    joined = " ".join(h["content"] for h in hits).lower()
    s["retr"] += all(m.lower() in joined for m in r["must_contain"])
    out = answer(r["question"], r["tenant_id"])
    s["correct"] += (not out["escalate"]) and all(m.lower() in out["answer"].lower() for m in r["must_contain"])

print(f"{'lang':6} {'n':>4} {'retrieval@5':>12} {'correct':>9} {'refusal_ok':>11}")
for lang, s in stats.items():
    ans_n = s["n"] - s["refuse_n"]
    print(f"{lang:6} {s['n']:>4} {s['retr']/max(ans_n,1):>12.0%} {s['correct']/max(ans_n,1):>9.0%} "
          f"{(s['refuse_ok']/s['refuse_n'] if s['refuse_n'] else float('nan')):>11.0%}")
