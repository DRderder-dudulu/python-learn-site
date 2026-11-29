from fastapi import FastAPI, HTTPException
from pydantic import BaseModel, Field

app = FastAPI()
items = {}
next_id = 1

class TodoInput(BaseModel):
    title: str = Field(min_length=1, max_length=200)
    done: bool = False

@app.get("/todos")
def list_todos():
    return [{"id":key, **value} for key, value in items.items()]

@app.post("/todos", status_code=201)
def create_todo(todo: TodoInput):
    global next_id
    key = next_id
    next_id += 1
    items[key] = todo.model_dump()
    return {"id":key, **items[key]}

@app.put("/todos/{key}")
def update_todo(key: int, todo: TodoInput):
    if key not in items:
        raise HTTPException(404, "事项不存在")
    items[key] = todo.model_dump()
    return {"id":key, **items[key]}

@app.delete("/todos/{key}", status_code=204)
def delete_todo(key: int):
    if key not in items:
        raise HTTPException(404, "事项不存在")
    del items[key]
