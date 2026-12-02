from pathlib import Path
import argparse
from openpyxl import Workbook, load_workbook

def merge(folder, output):
    destination = Path(output).resolve()
    result = Workbook()
    sheet = result.active
    header = None
    for file in sorted(Path(folder).glob("*.xlsx")):
        if file.resolve() == destination or file.name.startswith("~$"):
            continue
        source = load_workbook(file, read_only=True, data_only=True)
        try:
            rows = iter(source.active.values)
            current = next(rows, None)
            if current is None:
                continue
            if header is None:
                header = current
                sheet.append(list(header))
            elif current != header:
                raise ValueError(f"表头不一致：{file.name}")
            for row in rows:
                sheet.append(list(row))
        finally:
            source.close()
    if header is None:
        raise ValueError("没有可合并的工作表")
    if destination.exists():
        raise FileExistsError("输出文件已存在，请更换文件名")
    result.save(destination)

if __name__ == "__main__":
    parser = argparse.ArgumentParser()
    parser.add_argument("folder")
    parser.add_argument("output")
    args = parser.parse_args()
    merge(args.folder, args.output)
