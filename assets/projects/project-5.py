import json
from pathlib import Path
from decimal import Decimal, InvalidOperation
import typer

app = typer.Typer()
STORE = Path("ledger.json")

def load_entries():
    if not STORE.exists():
        return []
    value = json.loads(STORE.read_text(encoding="utf-8"))
    if not isinstance(value, list):
        raise ValueError("账本格式错误")
    return value

@app.command()
def add(amount: str, note: str = ""):
    try:
        value = Decimal(amount)
        if not value.is_finite() or value <= 0:
            raise InvalidOperation
    except InvalidOperation:
        raise typer.BadParameter("金额必须为正数")
    entries = load_entries()
    entries.append({"amount":str(value.quantize(Decimal("0.01"))), "note":note})
    temp = STORE.with_suffix(".tmp")
    temp.write_text(json.dumps(entries, ensure_ascii=False, indent=2), encoding="utf-8")
    temp.replace(STORE)
    print("已记录")

@app.command("list")
def list_entries():
    for row in load_entries():
        print(row["amount"], row["note"])

@app.command()
def stat():
    print(sum((Decimal(row["amount"]) for row in load_entries()), Decimal("0")))

if __name__ == "__main__":
    app()
