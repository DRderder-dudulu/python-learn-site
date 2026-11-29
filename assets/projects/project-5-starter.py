import typer
app = typer.Typer()

@app.command()
def add(amount: str, note: str = ""):
    # TODO: 保存账单
    pass
