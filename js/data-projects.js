/* ===== 项目实战数据 =====
 * 第三方库选型四要素：适用场景 / 入门门槛 / 维护状态 / 官方文档链接。
 * 不使用下载量作为推荐依据；维护状态与链接单独定期核对（最后核对：2026-09）。
 */
const PROJECTS = [
  {
    id: 1, title: "下载文件夹整理器",
    unlock: "学完第三层解锁", skills: "pathlib、shutil、循环、字典",
    brief: "遍历下载目录，把图片/文档/压缩包按类型自动移动到子文件夹。",
    scene: "个人文件批处理、定时整理",
    level: "低（纯标准库，零安装）",
    maintenance: "标准库，随 Python 版本持续维护",
    doc: "https://docs.python.org/zh-cn/3.14/library/pathlib.html",
  },
  {
    id: 2, title: "成绩分析器",
    unlock: "学完第三层解锁", skills: "csv、字典、排序",
    brief: "读取 CSV 成绩表，输出每科平均分和总分排名。",
    scene: "表格数据统计的入门场景",
    level: "低（纯标准库，零安装）",
    maintenance: "标准库，随 Python 版本持续维护",
    doc: "https://docs.python.org/zh-cn/3.14/library/csv.html",
  },
  {
    id: 3, title: "Excel 合并机器人",
    unlock: "进阶（pip install openpyxl）", skills: "openpyxl、glob",
    brief: "把一个目录里所有 .xlsx 报表合并成一张总表。",
    scene: "办公报表自动化（财务/人事高频）",
    level: "低（API 直观，文档示例丰富）",
    maintenance: "活跃，近年持续发布新版本",
    doc: "https://openpyxl.readthedocs.io/",
  },
  {
    id: 4, title: "天气推送小爬虫",
    unlock: "进阶（pip install requests，需自行申请 API key）", skills: "requests、JSON、定时",
    brief: "调用天气 API 取数据，定时推送到群机器人 webhook。",
    scene: "公开 API 调用 + 消息通知",
    level: "低-中（需理解 HTTP 与 API key）",
    maintenance: "活跃，成熟稳定",
    doc: "https://requests.readthedocs.io/",
  },
  {
    id: 5, title: "个人记账 CLI",
    unlock: "进阶（pip install typer）", skills: "typer、文件读写、JSON",
    brief: "命令行记账工具：add / list / stat 子命令，JSON 文件存储。",
    scene: "把脚本升级为命令行工具",
    level: "低-中（装饰器 + 类型注解，需第二阶段知识）",
    maintenance: "活跃（FastAPI 同作者）",
    doc: "https://typer.tiangolo.com/",
  },
  {
    id: 6, title: "FastAPI 待办接口",
    unlock: "毕业项目（需第二阶段知识）", skills: "fastapi、类型注解、uvicorn",
    brief: "待办事项后端：增删改查 + 自动生成的接口文档。",
    scene: "Web API 后端入门",
    level: "中（需装饰器与类型注解基础）",
    maintenance: "非常活跃，社区生态大",
    doc: "https://fastapi.tiangolo.com/zh/",
  },
];

/* 每个项目的步骤、素材、参考实现与验收清单。 */
const PROJECT_DETAILS = [
  {
    "id": 1,
    "steps": [
      "准备一个练习文件夹，放入图片、PDF、压缩包和一个未知扩展名文件。",
      "用 pathlib 遍历普通文件，按 suffix.lower() 决定目标分类。",
      "先只打印移动计划；确认分类后使用 --apply 执行。",
      "重复运行，检查分类目录与重名文件没有被错误处理。"
    ],
    "checks": [
      "图片、文档和压缩包分类正确",
      "默认预览不会移动文件",
      "重名文件被跳过，重复运行不破坏数据"
    ],
    "command": "python project-1.py ./practice\npython project-1.py ./practice --apply",
    "starter": "from pathlib import Path\n\ndef plan(folder):\n    # TODO: 遍历普通文件并打印分类计划\n    pass\n",
    "solution": "from pathlib import Path\nimport argparse\nimport shutil\n\ndef organize(folder, apply=False):\n    root = Path(folder).resolve()\n    if not root.is_dir():\n        raise ValueError(\"请选择存在的目录\")\n    groups = {\".jpg\":\"图片\", \".png\":\"图片\", \".pdf\":\"文档\", \".txt\":\"文档\", \".zip\":\"压缩包\"}\n    moves = []\n    for source in sorted(root.iterdir()):\n        if not source.is_file() or source.is_symlink():\n            continue\n        category = groups.get(source.suffix.lower(), \"其他\")\n        target = root / category / source.name\n        if target.exists():\n            print(\"跳过重名文件：\", source.name)\n            continue\n        moves.append((source, target))\n        print(source.name, \"->\", target.relative_to(root))\n        if apply:\n            target.parent.mkdir(exist_ok=True)\n            shutil.move(str(source), str(target))\n    return moves\n\nif __name__ == \"__main__\":\n    parser = argparse.ArgumentParser()\n    parser.add_argument(\"folder\")\n    parser.add_argument(\"--apply\", action=\"store_true\", help=\"实际移动；默认只预览\")\n    args = parser.parse_args()\n    organize(args.folder, args.apply)\n"
  },
  {
    "id": 2,
    "steps": [
      "下载 scores.csv，确认 name、math、english 表头。",
      "用 csv.DictReader 读取数据，把成绩字符串转成数字。",
      "按科目累计求平均分，按每人总分降序排序。",
      "加入空表和非法成绩测试，给出清晰错误。"
    ],
    "checks": [
      "平均分 math=85，english=90",
      "总分排名小红在前，小明在后",
      "空表返回零均分，非法成绩提示行号"
    ],
    "command": "python project-2.py scores.csv",
    "starter": "import csv\nimport io\n\ndef analyze(text):\n    # TODO: 读取成绩、求各科均分与总分排名\n    pass\n",
    "solution": "import csv\nimport io\nimport argparse\nfrom pathlib import Path\n\ndef analyze(text):\n    reader = csv.DictReader(io.StringIO(text))\n    if not reader.fieldnames or \"name\" not in reader.fieldnames:\n        raise ValueError(\"CSV 必须包含 name 列\")\n    subjects = [key for key in reader.fieldnames if key != \"name\"]\n    if not subjects:\n        raise ValueError(\"至少需要一个成绩列\")\n    records = []\n    for number, row in enumerate(reader, 2):\n        try:\n            scores = {key: float(row[key]) for key in subjects}\n        except (ValueError, TypeError):\n            raise ValueError(f\"第 {number} 行有缺失或非数字成绩\") from None\n        records.append({\"name\": row[\"name\"], \"total\": sum(scores.values()), \"scores\": scores})\n    means = {key: round(sum(row[\"scores\"][key] for row in records) / len(records), 2) if records else 0 for key in subjects}\n    return means, sorted(records, key=lambda row: row[\"total\"], reverse=True)\n\nif __name__ == \"__main__\":\n    parser = argparse.ArgumentParser()\n    parser.add_argument(\"csv_file\")\n    args = parser.parse_args()\n    means, ranking = analyze(Path(args.csv_file).read_text(encoding=\"utf-8-sig\"))\n    print(\"各科平均分：\", means)\n    for rank, row in enumerate(ranking, 1):\n        print(rank, row[\"name\"], row[\"total\"])\n"
  },
  {
    "id": 3,
    "steps": [
      "本地安装 openpyxl，准备两张表头一致的小型 .xlsx 文件。",
      "逐个打开工作簿，第一张表写入表头，后续只追加数据行。",
      "排除输出文件和 Excel 临时文件，并检查所有表头一致。",
      "保存新文件，核对合并后的行数与金额等数值。"
    ],
    "checks": [
      "只保留一个表头",
      "总数据行数等于各表数据行数之和",
      "表头不一致和输出重名时明确报错"
    ],
    "command": "python -m pip install openpyxl\npython project-3.py ./reports merged.xlsx",
    "starter": "from openpyxl import Workbook, load_workbook\n\ndef merge(folder, output):\n    # TODO: 遍历工作簿，校验表头，合并数据\n    pass\n",
    "solution": "from pathlib import Path\nimport argparse\nfrom openpyxl import Workbook, load_workbook\n\ndef merge(folder, output):\n    destination = Path(output).resolve()\n    result = Workbook()\n    sheet = result.active\n    header = None\n    for file in sorted(Path(folder).glob(\"*.xlsx\")):\n        if file.resolve() == destination or file.name.startswith(\"~$\"):\n            continue\n        source = load_workbook(file, read_only=True, data_only=True)\n        try:\n            rows = iter(source.active.values)\n            current = next(rows, None)\n            if current is None:\n                continue\n            if header is None:\n                header = current\n                sheet.append(list(header))\n            elif current != header:\n                raise ValueError(f\"表头不一致：{file.name}\")\n            for row in rows:\n                sheet.append(list(row))\n        finally:\n            source.close()\n    if header is None:\n        raise ValueError(\"没有可合并的工作表\")\n    if destination.exists():\n        raise FileExistsError(\"输出文件已存在，请更换文件名\")\n    result.save(destination)\n\nif __name__ == \"__main__\":\n    parser = argparse.ArgumentParser()\n    parser.add_argument(\"folder\")\n    parser.add_argument(\"output\")\n    args = parser.parse_args()\n    merge(args.folder, args.output)\n"
  },
  {
    "id": 4,
    "steps": [
      "先下载 weather-fixture.json，仅练习从 JSON 生成消息文字。",
      "按天气服务商文档配置接口；将返回值适配为 city、temperature 两个字段。",
      "设置 WEATHER_API_URL 与 BOT_WEBHOOK 环境变量；按机器人文档调整消息格式。",
      "测试成功和超时场景，再使用系统定时任务安排运行。"
    ],
    "checks": [
      "示例数据生成「示例城：23℃」",
      "HTTP 错误与超时有明确异常",
      "机器人消息格式按实际服务文档适配"
    ],
    "command": "python -m pip install requests\npython project-4.py",
    "starter": "def weather_message(payload):\n    # TODO: 返回城市和温度组成的文字\n    pass\n",
    "solution": "import os\nimport requests\n\ndef weather_message(payload):\n    # 先用 fixture.json 验证；真实服务返回不同字段时只修改这一层。\n    return f\"{payload['city']}：{float(payload['temperature']):g}℃\"\n\ndef push_weather(api_url, webhook):\n    response = requests.get(api_url, timeout=10)\n    response.raise_for_status()\n    message = weather_message(response.json())\n    # 示例采用常见 text webhook 格式，按群机器人文档调整。\n    sent = requests.post(webhook, json={\"msgtype\":\"text\", \"text\":{\"content\":message}}, timeout=10)\n    sent.raise_for_status()\n    return message\n\nif __name__ == \"__main__\":\n    api_url = os.environ.get(\"WEATHER_API_URL\")\n    webhook = os.environ.get(\"BOT_WEBHOOK\")\n    if not api_url or not webhook:\n        raise SystemExit(\"请设置 WEATHER_API_URL 与 BOT_WEBHOOK；接口须返回 city、temperature 字段\")\n    print(push_weather(api_url, webhook))\n"
  },
  {
    "id": 5,
    "steps": [
      "本地安装 typer，先完成 add、list、stat 三个命令。",
      "金额使用 Decimal，拒绝非数字与负数。",
      "把记录写入 JSON，读取后进行汇总。",
      "关闭后重新运行，核对记录仍存在；测试损坏 JSON 的报错。"
    ],
    "checks": [
      "add 后 list 可看到记录",
      "重启后记录仍可读取",
      "stat 金额准确且无浮点误差"
    ],
    "command": "python -m pip install typer\npython project-5.py add 12.50 --note 午餐\npython project-5.py list\npython project-5.py stat",
    "starter": "import typer\napp = typer.Typer()\n\n@app.command()\ndef add(amount: str, note: str = \"\"):\n    # TODO: 保存账单\n    pass\n",
    "solution": "import json\nfrom pathlib import Path\nfrom decimal import Decimal, InvalidOperation\nimport typer\n\napp = typer.Typer()\nSTORE = Path(\"ledger.json\")\n\ndef load_entries():\n    if not STORE.exists():\n        return []\n    value = json.loads(STORE.read_text(encoding=\"utf-8\"))\n    if not isinstance(value, list):\n        raise ValueError(\"账本格式错误\")\n    return value\n\n@app.command()\ndef add(amount: str, note: str = \"\"):\n    try:\n        value = Decimal(amount)\n        if not value.is_finite() or value <= 0:\n            raise InvalidOperation\n    except InvalidOperation:\n        raise typer.BadParameter(\"金额必须为正数\")\n    entries = load_entries()\n    entries.append({\"amount\":str(value.quantize(Decimal(\"0.01\"))), \"note\":note})\n    temp = STORE.with_suffix(\".tmp\")\n    temp.write_text(json.dumps(entries, ensure_ascii=False, indent=2), encoding=\"utf-8\")\n    temp.replace(STORE)\n    print(\"已记录\")\n\n@app.command(\"list\")\ndef list_entries():\n    for row in load_entries():\n        print(row[\"amount\"], row[\"note\"])\n\n@app.command()\ndef stat():\n    print(sum((Decimal(row[\"amount\"]) for row in load_entries()), Decimal(\"0\")))\n\nif __name__ == \"__main__\":\n    app()\n"
  },
  {
    "id": 6,
    "steps": [
      "安装 fastapi 与 uvicorn，把参考实现保存为 project-6.py；复制为 app.py 方便启动。",
      "运行 python -m uvicorn app:app --reload，打开 http://127.0.0.1:8000/docs。",
      "用文档页依次测试新增、列表、修改与删除。",
      "检查不存在的 ID 返回 404；说明内存版重启后清空，尝试扩展 SQLite 持久化。"
    ],
    "checks": [
      "POST 返回 201，列表包含新增记录",
      "PUT 更新内容，DELETE 后查不到记录",
      "无效 ID 返回 404，空标题无法提交"
    ],
    "command": "python -m pip install fastapi uvicorn\n# 将 project-6.py 另存为 app.py\npython -m uvicorn app:app --reload",
    "starter": "from fastapi import FastAPI\napp = FastAPI()\n\n@app.get(\"/todos\")\ndef list_todos():\n    # TODO: 返回事项列表\n    return []\n",
    "solution": "from fastapi import FastAPI, HTTPException\nfrom pydantic import BaseModel, Field\n\napp = FastAPI()\nitems = {}\nnext_id = 1\n\nclass TodoInput(BaseModel):\n    title: str = Field(min_length=1, max_length=200)\n    done: bool = False\n\n@app.get(\"/todos\")\ndef list_todos():\n    return [{\"id\":key, **value} for key, value in items.items()]\n\n@app.post(\"/todos\", status_code=201)\ndef create_todo(todo: TodoInput):\n    global next_id\n    key = next_id\n    next_id += 1\n    items[key] = todo.model_dump()\n    return {\"id\":key, **items[key]}\n\n@app.put(\"/todos/{key}\")\ndef update_todo(key: int, todo: TodoInput):\n    if key not in items:\n        raise HTTPException(404, \"事项不存在\")\n    items[key] = todo.model_dump()\n    return {\"id\":key, **items[key]}\n\n@app.delete(\"/todos/{key}\", status_code=204)\ndef delete_todo(key: int):\n    if key not in items:\n        raise HTTPException(404, \"事项不存在\")\n    del items[key]\n"
  }
];
