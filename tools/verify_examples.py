"""Run every example and every exercise assertion from the actual site data.
Usage: python tools/verify_examples.py. Browser-runtime checks: npm test.
"""
import sys
import tempfile
from verification_data import examples, load_data, needs_input, run_code


def main():
    data = load_data()
    failures = []
    passed = skipped = cases = 0
    blocks = list(examples(data))
    for name, block in blocks:
        if needs_input(block["code"]):
            skipped += 1
            continue
        with tempfile.TemporaryDirectory() as folder:
            result = run_code(block["code"], folder)
        if result.returncode:
            failures.append(name + ": " + result.stderr.strip().splitlines()[-1])
        else:
            passed += 1
    print(f"课程与速查：{passed}/{len(blocks)} 通过，交互输入跳过 {skipped}")
    for exercise in data["exercises"]:
        if not exercise["tests"]:
            failures.append(exercise["title"] + ": 缺少测试用例")
            continue
        code = exercise["solution"] + "\n\n" + "\n\n".join(t["expr"] for t in exercise["tests"])
        cases += len(exercise["tests"])
        with tempfile.TemporaryDirectory() as folder:
            result = run_code(code, folder)
        if result.returncode:
            failures.append(exercise["title"] + ": " + result.stderr.strip().splitlines()[-1])
    print(f"习题：{len(data['exercises'])} 个参考答案，共 {cases} 条断言用例")
    diagnoses = [entry for entry in data["errors"] if entry.get("bug")]
    for entry in diagnoses:
        with tempfile.TemporaryDirectory() as folder:
            broken = run_code(entry["bug"], folder)
            fixed = run_code(entry["fix"], folder)
        if broken.returncode == 0 or fixed.returncode != 0:
            failures.append("报错训练 " + entry["sec"] + ": 错误/修复片段验证不符")
    print(f"新增报错训练：{len(diagnoses)} 组错误均复现，修复片段均验证")
    if failures:
        print("\n".join(failures))
        return 1
    print("全部示例与习题验证通过")
    return 0


if __name__ == "__main__":
    sys.exit(main())
