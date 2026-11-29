/* 进阶章节配套练习：每章至少两题，参考答案由真实 Pyodide 判题回归。 */
EXERCISES.push(...[
  {
    "id": 101,
    "layer": 7,
    "diff": 2,
    "title": "矩形对象",
    "point": "类 / 实例方法",
    "brief": "定义 Rectangle(width, height)，area() 返回面积。",
    "starter": "class Rectangle:\n    # 添加初始化和 area 方法\n    pass\n",
    "solution": "class Rectangle:\n    def __init__(self, width, height):\n        self.width, self.height = width, height\n    def area(self):\n        return self.width * self.height\n",
    "tests": [
      {
        "name": "普通矩形",
        "expr": "assert Rectangle(3, 4).area() == 12"
      },
      {
        "name": "零宽度",
        "expr": "assert Rectangle(0, 9).area() == 0"
      },
      {
        "name": "独立实例",
        "expr": "a, b = Rectangle(2,3), Rectangle(4,5)\nassert a.area() == 6 and b.area() == 20"
      }
    ],
    "hints": [
      "用 __init__ 把参数保存到 self。",
      "area 方法通过 self.width 和 self.height 取值。"
    ],
    "wrongTitle": "检查边界与返回值",
    "wrongWhy": "先运行普通输入，再检查空输入、零或重复值。注意返回结果与打印输出的区别。"
  },
  {
    "id": 102,
    "layer": 7,
    "diff": 2,
    "title": "带名字的动物",
    "point": "继承 / 方法覆盖",
    "brief": "定义 Animal(name) 和继承它的 Dog；Dog.speak() 返回「name: 汪」。",
    "starter": "class Animal:\n    def __init__(self, name):\n        self.name = name\n\nclass Dog(Animal):\n    pass\n",
    "solution": "class Animal:\n    def __init__(self, name):\n        self.name = name\nclass Dog(Animal):\n    def speak(self):\n        return f\"{self.name}: 汪\"\n",
    "tests": [
      {
        "name": "继承关系",
        "expr": "assert issubclass(Dog, Animal)"
      },
      {
        "name": "实例输出",
        "expr": "assert Dog(\"小白\").speak() == \"小白: 汪\""
      }
    ],
    "hints": [
      "Dog 可以直接继承 Animal 的 __init__。",
      "在 Dog 中定义 speak(self)。"
    ],
    "wrongTitle": "检查边界与返回值",
    "wrongWhy": "先运行普通输入，再检查空输入、零或重复值。注意返回结果与打印输出的区别。"
  },
  {
    "id": 103,
    "layer": 9,
    "diff": 2,
    "title": "UTF-8 编码",
    "point": "str / bytes",
    "brief": "定义 to_utf8(text)，将文本编码成 UTF-8 字节串。",
    "starter": "def to_utf8(text):\n    pass\n",
    "solution": "def to_utf8(text):\n    return text.encode(\"utf-8\")\n",
    "tests": [
      {
        "name": "中文",
        "expr": "assert to_utf8(\"你好\") == b\"\\xe4\\xbd\\xa0\\xe5\\xa5\\xbd\""
      },
      {
        "name": "空串",
        "expr": "assert to_utf8(\"\") == b\"\""
      },
      {
        "name": "往返",
        "expr": "assert to_utf8(\"A🙂\").decode(\"utf-8\") == \"A🙂\""
      }
    ],
    "hints": [
      "字符串的 encode 方法返回 bytes。",
      "显式指定 utf-8。"
    ],
    "wrongTitle": "检查边界与返回值",
    "wrongWhy": "先运行普通输入，再检查空输入、零或重复值。注意返回结果与打印输出的区别。"
  },
  {
    "id": 104,
    "layer": 9,
    "diff": 2,
    "title": "大端整数",
    "point": "字节序 / int.from_bytes",
    "brief": "定义 read_u16(data)，把恰好两字节按大端无符号整数读取。长度不为 2 时抛 ValueError。",
    "starter": "def read_u16(data):\n    pass\n",
    "solution": "def read_u16(data):\n    if len(data) != 2:\n        raise ValueError(\"需要两字节\")\n    return int.from_bytes(data, \"big\")\n",
    "tests": [
      {
        "name": "端序",
        "expr": "assert read_u16(bytes([1, 0])) == 256"
      },
      {
        "name": "最大值",
        "expr": "assert read_u16(bytes([255,255])) == 65535"
      },
      {
        "name": "非法长度",
        "expr": "try:\n    read_u16(b\"x\")\n    assert False, \"必须拒绝一字节\"\nexcept ValueError:\n    pass"
      }
    ],
    "hints": [
      "先检查 len(data)。",
      "int.from_bytes 的 byteorder 参数使用 big。"
    ],
    "wrongTitle": "检查边界与返回值",
    "wrongWhy": "先运行普通输入，再检查空输入、零或重复值。注意返回结果与打印输出的区别。"
  },
  {
    "id": 105,
    "layer": 11,
    "diff": 2,
    "title": "偶数生成器",
    "point": "yield / range",
    "brief": "定义 evens(n)，用生成器依次产出 0 到 n（不含 n）之间的偶数。",
    "starter": "def evens(n):\n    # 使用 yield\n    pass\n",
    "solution": "def evens(n):\n    for value in range(0, n, 2):\n        yield value\n",
    "tests": [
      {
        "name": "普通输入",
        "expr": "assert list(evens(7)) == [0,2,4,6]"
      },
      {
        "name": "边界",
        "expr": "assert list(evens(0)) == [] and list(evens(-3)) == []"
      },
      {
        "name": "确实是生成器",
        "expr": "import inspect\nassert inspect.isgenerator(evens(2))"
      }
    ],
    "hints": [
      "range 可以设置步长 2。",
      "使用 yield，不要直接返回列表。"
    ],
    "wrongTitle": "检查边界与返回值",
    "wrongWhy": "先运行普通输入，再检查空输入、零或重复值。注意返回结果与打印输出的区别。"
  },
  {
    "id": 106,
    "layer": 11,
    "diff": 2,
    "title": "保序去重生成器",
    "point": "迭代器 / set",
    "brief": "定义 unique(items)，对可哈希元素保留第一次出现的顺序，逐个 yield。",
    "starter": "def unique(items):\n    pass\n",
    "solution": "def unique(items):\n    seen = set()\n    for item in items:\n        if item not in seen:\n            seen.add(item)\n            yield item\n",
    "tests": [
      {
        "name": "保序",
        "expr": "assert list(unique([3,1,3,2,1])) == [3,1,2]"
      },
      {
        "name": "一次性迭代器",
        "expr": "assert list(unique(iter([1,1,2]))) == [1,2]"
      },
      {
        "name": "空输入",
        "expr": "assert list(unique([])) == []"
      }
    ],
    "hints": [
      "用 seen 集合记录出现过的元素。",
      "不要直接用 set(items)，它不能表达首次出现顺序。"
    ],
    "wrongTitle": "检查边界与返回值",
    "wrongWhy": "先运行普通输入，再检查空输入、零或重复值。注意返回结果与打印输出的区别。"
  },
  {
    "id": 107,
    "layer": 12,
    "diff": 2,
    "title": "执行两次的装饰器",
    "point": "装饰器 / wraps",
    "brief": "定义 twice(fn)，包装后函数调用原函数两次，返回第二次结果，并保留原函数名称。",
    "starter": "from functools import wraps\ndef twice(fn):\n    pass\n",
    "solution": "from functools import wraps\ndef twice(fn):\n    @wraps(fn)\n    def wrapper(*args, **kwargs):\n        fn(*args, **kwargs)\n        return fn(*args, **kwargs)\n    return wrapper\n",
    "tests": [
      {
        "name": "次数与返回",
        "expr": "calls=[]\n@twice\ndef add(x):\n    calls.append(x)\n    return len(calls)\nassert add(3) == 2 and calls == [3,3]"
      },
      {
        "name": "元信息与关键字",
        "expr": "@twice\ndef greet(*, name):\n    return name\nassert greet(name=\"明\") == \"明\" and greet.__name__ == \"greet\""
      }
    ],
    "hints": [
      "wrapper 接收 *args 和 **kwargs。",
      "使用 @wraps(fn)，并 return wrapper。"
    ],
    "wrongTitle": "检查边界与返回值",
    "wrongWhy": "先运行普通输入，再检查空输入、零或重复值。注意返回结果与打印输出的区别。"
  },
  {
    "id": 108,
    "layer": 12,
    "diff": 2,
    "title": "临时列表标记",
    "point": "contextmanager / finally",
    "brief": "定义 tagged(items, tag) 上下文管理器：进入时 append(tag)，退出时 pop()，即使 with 内抛异常也清理。假定 with 内不再修改列表。",
    "starter": "from contextlib import contextmanager\n@contextmanager\ndef tagged(items, tag):\n    pass\n",
    "solution": "from contextlib import contextmanager\n@contextmanager\ndef tagged(items, tag):\n    items.append(tag)\n    try:\n        yield items\n    finally:\n        items.pop()\n",
    "tests": [
      {
        "name": "正常清理",
        "expr": "items=[1]\nwith tagged(items, 2) as value:\n    assert value is items and items == [1,2]\nassert items == [1]"
      },
      {
        "name": "异常清理",
        "expr": "items=[]\ntry:\n    with tagged(items, \"x\"):\n        raise RuntimeError(\"test\")\nexcept RuntimeError:\n    pass\nassert items == []"
      }
    ],
    "hints": [
      "yield 前进入，yield 后退出。",
      "把清理放进 finally。"
    ],
    "wrongTitle": "检查边界与返回值",
    "wrongWhy": "先运行普通输入，再检查空输入、零或重复值。注意返回结果与打印输出的区别。"
  },
  {
    "id": 109,
    "layer": 13,
    "diff": 2,
    "title": "学生数据类",
    "point": "dataclass / 默认值",
    "brief": "定义数据类 Student，含 name: str 和 score: int，score 默认 0。",
    "starter": "from dataclasses import dataclass\n# 定义 Student\n",
    "solution": "from dataclasses import dataclass\n@dataclass\nclass Student:\n    name: str\n    score: int = 0\n",
    "tests": [
      {
        "name": "默认值",
        "expr": "assert Student(\"明\").score == 0"
      },
      {
        "name": "比较",
        "expr": "assert Student(\"明\", 9) == Student(\"明\", 9)"
      },
      {
        "name": "注解",
        "expr": "assert Student.__annotations__[\"name\"] is str"
      }
    ],
    "hints": [
      "类前面加 @dataclass。",
      "直接在类体里写字段注解和默认值。"
    ],
    "wrongTitle": "检查边界与返回值",
    "wrongWhy": "先运行普通输入，再检查空输入、零或重复值。注意返回结果与打印输出的区别。"
  },
  {
    "id": 110,
    "layer": 13,
    "diff": 2,
    "title": "带类型的求和",
    "point": "类型注解 / typing",
    "brief": "定义 total(values: List[int]) -> int，返回整数列表之和。空列表返回 0。",
    "starter": "from typing import List\ndef total(values: List[int]) -> int:\n    pass\n",
    "solution": "from typing import List\ndef total(values: List[int]) -> int:\n    return sum(values)\n",
    "tests": [
      {
        "name": "求和",
        "expr": "assert total([1,-2,4]) == 3"
      },
      {
        "name": "空列表",
        "expr": "assert total([]) == 0"
      },
      {
        "name": "返回注解",
        "expr": "assert total.__annotations__[\"return\"] is int"
      }
    ],
    "hints": [
      "类型注解描述约定，不会自动计算结果。",
      "sum 对空列表返回 0。"
    ],
    "wrongTitle": "检查边界与返回值",
    "wrongWhy": "先运行普通输入，再检查空输入、零或重复值。注意返回结果与打印输出的区别。"
  },
  {
    "id": 111,
    "layer": 14,
    "diff": 2,
    "title": "异步翻倍",
    "point": "async def / await",
    "brief": "定义 async 函数 double(n)，返回 n 的两倍。",
    "starter": "async def double(n):\n    pass\n",
    "solution": "async def double(n):\n    return n * 2\n",
    "tests": [
      {
        "name": "协程函数",
        "expr": "import inspect\nassert inspect.iscoroutinefunction(double)"
      },
      {
        "name": "异步结果",
        "expr": "import asyncio\nassert asyncio.run(double(4)) == 8"
      },
      {
        "name": "负数",
        "expr": "import asyncio\nassert asyncio.run(double(-2)) == -4"
      }
    ],
    "hints": [
      "使用 async def，函数体仍可使用 return。",
      "调用时得到协程，交给事件循环取结果。"
    ],
    "wrongTitle": "检查边界与返回值",
    "wrongWhy": "先运行普通输入，再检查空输入、零或重复值。注意返回结果与打印输出的区别。"
  },
  {
    "id": 112,
    "layer": 14,
    "diff": 2,
    "title": "并发收集结果",
    "point": "asyncio.gather",
    "brief": "定义 async collect(coros)，并发等待协程列表，按输入顺序返回结果列表。",
    "starter": "import asyncio\nasync def collect(coros):\n    pass\n",
    "solution": "import asyncio\nasync def collect(coros):\n    return list(await asyncio.gather(*coros))\n",
    "tests": [
      {
        "name": "顺序",
        "expr": "import asyncio\nasync def value(x):\n    await asyncio.sleep(0)\n    return x\nassert asyncio.run(collect([value(3), value(1)])) == [3,1]"
      },
      {
        "name": "空列表",
        "expr": "import asyncio\nassert asyncio.run(collect([])) == []"
      }
    ],
    "hints": [
      "gather 使用 *coros 解包。",
      "await 后把结果转换为 list。"
    ],
    "wrongTitle": "检查边界与返回值",
    "wrongWhy": "先运行普通输入，再检查空输入、零或重复值。注意返回结果与打印输出的区别。"
  },
  {
    "id": 113,
    "layer": 18,
    "diff": 2,
    "title": "读取 JSON 配置",
    "point": "json / 输入验证",
    "brief": "定义 read_config(text)，解析 JSON，并要求顶层为字典，否则抛 ValueError。",
    "starter": "import json\ndef read_config(text):\n    pass\n",
    "solution": "import json\ndef read_config(text):\n    value = json.loads(text)\n    if not isinstance(value, dict):\n        raise ValueError(\"配置必须是对象\")\n    return value\n",
    "tests": [
      {
        "name": "对象",
        "expr": "assert read_config('{\"port\": 8080}') == {\"port\":8080}"
      },
      {
        "name": "拒绝列表",
        "expr": "try:\n    read_config(\"[]\")\n    assert False\nexcept ValueError:\n    pass"
      },
      {
        "name": "拒绝非法 JSON",
        "expr": "try:\n    read_config(\"{\")\n    assert False\nexcept ValueError:\n    pass"
      }
    ],
    "hints": [
      "json.loads 把文本解析成 Python 值。",
      "用 isinstance 判断字典类型。"
    ],
    "wrongTitle": "检查边界与返回值",
    "wrongWhy": "先运行普通输入，再检查空输入、零或重复值。注意返回结果与打印输出的区别。"
  },
  {
    "id": 114,
    "layer": 18,
    "diff": 2,
    "title": "命令行参数",
    "point": "argparse / 可测试接口",
    "brief": "定义 parse_args(args)，解析 --count 整数参数，默认 1，返回整数值。args 是字符串列表。",
    "starter": "import argparse\ndef parse_args(args):\n    pass\n",
    "solution": "import argparse\ndef parse_args(args):\n    parser = argparse.ArgumentParser()\n    parser.add_argument(\"--count\", type=int, default=1)\n    return parser.parse_args(args).count\n",
    "tests": [
      {
        "name": "默认值",
        "expr": "assert parse_args([]) == 1"
      },
      {
        "name": "指定值",
        "expr": "assert parse_args([\"--count\", \"3\"]) == 3"
      },
      {
        "name": "零",
        "expr": "assert parse_args([\"--count\", \"0\"]) == 0"
      }
    ],
    "hints": [
      "给 add_argument 指定 type=int。",
      "把 args 传给 parse_args，避免读取浏览器进程参数。"
    ],
    "wrongTitle": "检查边界与返回值",
    "wrongWhy": "先运行普通输入，再检查空输入、零或重复值。注意返回结果与打印输出的区别。"
  },
  {
    "id": 115,
    "layer": 19,
    "diff": 2,
    "title": "限制属性的点",
    "point": "__slots__",
    "brief": "定义 Point(x,y)，仅允许 x、y 两个实例属性，禁止新增 z。",
    "starter": "class Point:\n    pass\n",
    "solution": "class Point:\n    __slots__ = (\"x\", \"y\")\n    def __init__(self, x, y):\n        self.x, self.y = x, y\n",
    "tests": [
      {
        "name": "坐标",
        "expr": "p=Point(2,3)\nassert (p.x,p.y) == (2,3)"
      },
      {
        "name": "禁止新属性",
        "expr": "try:\n    Point(1,2).z = 9\n    assert False\nexcept AttributeError:\n    pass"
      }
    ],
    "hints": [
      "在类体设置 __slots__。",
      "初始化仍用 self.x、self.y。"
    ],
    "wrongTitle": "检查边界与返回值",
    "wrongWhy": "先运行普通输入，再检查空输入、零或重复值。注意返回结果与打印输出的区别。"
  },
  {
    "id": 116,
    "layer": 19,
    "diff": 2,
    "title": "深拷贝嵌套数据",
    "point": "copy.deepcopy",
    "brief": "定义 clone(data)，返回深拷贝，修改嵌套列表时不影响原对象。",
    "starter": "def clone(data):\n    pass\n",
    "solution": "from copy import deepcopy\ndef clone(data):\n    return deepcopy(data)\n",
    "tests": [
      {
        "name": "嵌套独立",
        "expr": "a={\"items\":[1]}\nb=clone(a)\nb[\"items\"].append(2)\nassert a == {\"items\":[1]} and b == {\"items\":[1,2]}"
      },
      {
        "name": "空数据",
        "expr": "assert clone([]) == []"
      }
    ],
    "hints": [
      "浅拷贝无法复制内层可变对象。",
      "使用 copy 模块的 deepcopy。"
    ],
    "wrongTitle": "检查边界与返回值",
    "wrongWhy": "先运行普通输入，再检查空输入、零或重复值。注意返回结果与打印输出的区别。"
  },
  {
    "id": 117,
    "layer": 20,
    "diff": 2,
    "title": "统计单词",
    "point": "文本处理 / Counter",
    "brief": "定义 word_counts(text)，只统计英文字母组成的词，忽略大小写，返回字典。",
    "starter": "def word_counts(text):\n    pass\n",
    "solution": "import re\nfrom collections import Counter\ndef word_counts(text):\n    return dict(Counter(re.findall(r\"[a-z]+\", text.lower())))\n",
    "tests": [
      {
        "name": "大小写与标点",
        "expr": "assert word_counts(\"Hi, hi! Python.\") == {\"hi\":2,\"python\":1}"
      },
      {
        "name": "空文本",
        "expr": "assert word_counts(\"\") == {}"
      },
      {
        "name": "数字不计词",
        "expr": "assert word_counts(\"123\") == {}"
      }
    ],
    "hints": [
      "先 lower，再用正则提取 [a-z]+。",
      "用 Counter 计数。"
    ],
    "wrongTitle": "检查边界与返回值",
    "wrongWhy": "先运行普通输入，再检查空输入、零或重复值。注意返回结果与打印输出的区别。"
  },
  {
    "id": 118,
    "layer": 20,
    "diff": 2,
    "title": "成绩 CSV 平均分",
    "point": "csv / io / 聚合",
    "brief": "定义 mean_score(text)，读取含 name,score 表头的 CSV，返回 score 平均值；无数据行时返回 0。",
    "starter": "def mean_score(text):\n    pass\n",
    "solution": "import csv\nimport io\ndef mean_score(text):\n    rows = list(csv.DictReader(io.StringIO(text)))\n    return sum(float(row[\"score\"]) for row in rows) / len(rows) if rows else 0\n",
    "tests": [
      {
        "name": "多行",
        "expr": "assert mean_score(\"name,score\\n明,80\\n华,100\\n\") == 90"
      },
      {
        "name": "无数据",
        "expr": "assert mean_score(\"name,score\\n\") == 0"
      },
      {
        "name": "小数",
        "expr": "assert mean_score(\"name,score\\nA,2.5\\n\") == 2.5"
      }
    ],
    "hints": [
      "StringIO 让字符串像文件一样被 csv 读取。",
      "先处理没有数据行的情况，避免除以零。"
    ],
    "wrongTitle": "检查边界与返回值",
    "wrongWhy": "先运行普通输入，再检查空输入、零或重复值。注意返回结果与打印输出的区别。"
  }
]);
