"""Shared UTF-8 execution and exact website data loading for local checks."""
import ast
import json
import os
import subprocess
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
ENV = {**os.environ, "PYTHONIOENCODING": "utf-8"}
if hasattr(sys.stdout, "reconfigure"):
    sys.stdout.reconfigure(encoding="utf-8")


def load_data():
    result = subprocess.run(["node", str(ROOT / "tools/export-data.cjs")],
                            capture_output=True, text=True, encoding="utf-8", check=True)
    return json.loads(result.stdout)


def examples(data):
    for chapter in data["course"]:
        for section in chapter["sections"]:
            yield "课程 " + section["id"], section
    for topic in data["topics"]:
        if topic.get("code"):
            yield "速查 " + topic["id"], topic


def needs_input(code):
    return any(isinstance(node, ast.Call) and isinstance(node.func, ast.Name)
               and node.func.id == "input" for node in ast.walk(ast.parse(code)))


def run_code(code, cwd):
    return subprocess.run([sys.executable, "-c", code], capture_output=True,
                          text=True, encoding="utf-8", errors="replace", env=ENV,
                          cwd=cwd, timeout=30)
