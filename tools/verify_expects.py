"""Compare declared example outputs to local Python, using exact site data."""
import sys
import tempfile
from verification_data import examples, load_data, needs_input, run_code


def main():
    only = sys.argv[1] if len(sys.argv) > 1 else ""
    failures = []
    passed = skipped = 0
    for name, block in examples(load_data()):
        if not block.get("expect") or (only and only not in name):
            continue
        if needs_input(block["code"]):
            skipped += 1
            continue
        with tempfile.TemporaryDirectory() as folder:
            result = run_code(block["code"], folder)
        if result.returncode:
            failures.append(name + ": " + result.stderr.strip().splitlines()[-1])
        elif result.stdout.strip() != block["expect"].strip():
            failures.append(f"{name}: 输出不符\n  期望 {block['expect'][:120]!r}\n  实际 {result.stdout[:120]!r}")
        else:
            passed += 1
    print(f"输出一致：{passed}；交互输入跳过：{skipped}；失败：{len(failures)}")
    if failures:
        print("\n".join(failures))
        return 1
    print("EXPECT OK")
    return 0


if __name__ == "__main__":
    sys.exit(main())
