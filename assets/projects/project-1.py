from pathlib import Path
import argparse
import shutil

def organize(folder, apply=False):
    root = Path(folder).resolve()
    if not root.is_dir():
        raise ValueError("请选择存在的目录")
    groups = {".jpg":"图片", ".png":"图片", ".pdf":"文档", ".txt":"文档", ".zip":"压缩包"}
    moves = []
    for source in sorted(root.iterdir()):
        if not source.is_file() or source.is_symlink():
            continue
        category = groups.get(source.suffix.lower(), "其他")
        target = root / category / source.name
        if target.exists():
            print("跳过重名文件：", source.name)
            continue
        moves.append((source, target))
        print(source.name, "->", target.relative_to(root))
        if apply:
            target.parent.mkdir(exist_ok=True)
            shutil.move(str(source), str(target))
    return moves

if __name__ == "__main__":
    parser = argparse.ArgumentParser()
    parser.add_argument("folder")
    parser.add_argument("--apply", action="store_true", help="实际移动；默认只预览")
    args = parser.parse_args()
    organize(args.folder, args.apply)
