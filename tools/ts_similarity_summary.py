#!/usr/bin/env python3
from __future__ import annotations
import json
from pathlib import Path
import sys

sys.path.insert(0, str(Path('.').resolve()))
from code_similarity_analyzer import CodeSimilarityAnalyzer

def main(src: str, dst: str, out: str):
    an = CodeSimilarityAnalyzer(src, dst)
    res = an.analyze_typescript_files()
    summary = {
        "statistics": res.get("statistics", {}),
        "identical_files": res.get("identical_files", []),
        "highly_similar": res.get("highly_similar", []),
        "moderately_similar": res.get("moderately_similar", []),
        "low_similar": res.get("low_similar", []),
        "different_count": len(res.get("different_files", [])),
    }
    Path(out).write_text(json.dumps(summary, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")
    print(json.dumps(summary["statistics"], ensure_ascii=False))

if __name__ == "__main__":
    if len(sys.argv) < 4:
        print("Usage: ts_similarity_summary.py <src_dir> <dst_dir> <out_json>")
        sys.exit(2)
    main(sys.argv[1], sys.argv[2], sys.argv[3])

