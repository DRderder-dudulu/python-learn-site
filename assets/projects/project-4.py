import os
import requests

def weather_message(payload):
    # 先用 fixture.json 验证；真实服务返回不同字段时只修改这一层。
    return f"{payload['city']}：{float(payload['temperature']):g}℃"

def push_weather(api_url, webhook):
    response = requests.get(api_url, timeout=10)
    response.raise_for_status()
    message = weather_message(response.json())
    # 示例采用常见 text webhook 格式，按群机器人文档调整。
    sent = requests.post(webhook, json={"msgtype":"text", "text":{"content":message}}, timeout=10)
    sent.raise_for_status()
    return message

if __name__ == "__main__":
    api_url = os.environ.get("WEATHER_API_URL")
    webhook = os.environ.get("BOT_WEBHOOK")
    if not api_url or not webhook:
        raise SystemExit("请设置 WEATHER_API_URL 与 BOT_WEBHOOK；接口须返回 city、temperature 字段")
    print(push_weather(api_url, webhook))
