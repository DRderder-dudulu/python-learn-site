import csv
import io
import argparse
from pathlib import Path

def analyze(text):
    reader = csv.DictReader(io.StringIO(text))
    if not reader.fieldnames or "name" not in reader.fieldnames:
        raise ValueError("CSV 必须包含 name 列")
    subjects = [key for key in reader.fieldnames if key != "name"]
    if not subjects:
        raise ValueError("至少需要一个成绩列")
    records = []
    for number, row in enumerate(reader, 2):
        try:
            scores = {key: float(row[key]) for key in subjects}
        except (ValueError, TypeError):
            raise ValueError(f"第 {number} 行有缺失或非数字成绩") from None
        records.append({"name": row["name"], "total": sum(scores.values()), "scores": scores})
    means = {key: round(sum(row["scores"][key] for row in records) / len(records), 2) if records else 0 for key in subjects}
    return means, sorted(records, key=lambda row: row["total"], reverse=True)

if __name__ == "__main__":
    parser = argparse.ArgumentParser()
    parser.add_argument("csv_file")
    args = parser.parse_args()
    means, ranking = analyze(Path(args.csv_file).read_text(encoding="utf-8-sig"))
    print("各科平均分：", means)
    for rank, row in enumerate(ranking, 1):
        print(rank, row["name"], row["total"])
