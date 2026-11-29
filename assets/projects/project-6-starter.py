from fastapi import FastAPI
app = FastAPI()

@app.get("/todos")
def list_todos():
    # TODO: 返回事项列表
    return []
