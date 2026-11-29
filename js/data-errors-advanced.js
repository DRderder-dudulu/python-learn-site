/* 进阶报错训练：实际执行错误与修复片段，覆盖全部进阶课程小节。 */
ERRORS.push(...[
  {
    "id": 101,
    "sec": "7.1",
    "title": "类名需要先定义",
    "traceback": "Traceback (most recent call last):\n  File \"main.py\", line 1, in <module>\n    item = Student()\n           ^^^^^^^\nNameError: name 'Student' is not defined",
    "options": [
      "Student 尚未定义，先声明类再实例化。",
      "类名必须全部小写",
      "实例化必须传入数字"
    ],
    "answer": 0,
    "explain": "Student 尚未定义，先声明类再实例化。",
    "fix": "class Student:\n    pass\nitem = Student()",
    "bug": "item = Student()"
  },
  {
    "id": 102,
    "sec": "7.2",
    "title": "忘记保存实例属性",
    "traceback": "Traceback (most recent call last):\n  File \"main.py\", line 4, in <module>\n    print(User(\"明\").name)\n          ^^^^^^^^^^^^^^^\nAttributeError: 'User' object has no attribute 'name'",
    "options": [
      "构造函数必须返回 name",
      "局部变量 name 不会自动成为实例属性，需要赋给 self.name。",
      "name 不能使用中文值"
    ],
    "answer": 1,
    "explain": "局部变量 name 不会自动成为实例属性，需要赋给 self.name。",
    "fix": "class User:\n    def __init__(self, name):\n        self.name = name\nprint(User(\"明\").name)",
    "bug": "class User:\n    def __init__(self, name):\n        name = name\nprint(User(\"明\").name)"
  },
  {
    "id": 103,
    "sec": "7.3",
    "title": "实例方法漏写 self",
    "traceback": "Traceback (most recent call last):\n  File \"main.py\", line 4, in <module>\n    Cat().speak()\n    ~~~~~~~~~~~^^\nTypeError: Cat.speak() takes 0 positional arguments but 1 was given",
    "options": [
      "speak 必须接收字符串参数",
      "类里不能定义函数",
      "通过实例调用方法会自动传入实例，第一个参数通常命名为 self。"
    ],
    "answer": 2,
    "explain": "通过实例调用方法会自动传入实例，第一个参数通常命名为 self。",
    "fix": "class Cat:\n    def speak(self):\n        return \"喵\"\nprint(Cat().speak())",
    "bug": "class Cat:\n    def speak():\n        return \"喵\"\nCat().speak()"
  },
  {
    "id": 104,
    "sec": "7.4",
    "title": "类对象访问仅实例存在的属性",
    "traceback": "Traceback (most recent call last):\n  File \"main.py\", line 4, in <module>\n    print(User.name)\n          ^^^^^^^^^\nAttributeError: type object 'User' has no attribute 'name'",
    "options": [
      "self.name 是每个实例自己的属性，不存在于类 User 上。",
      "所有实例属性必须声明为全局变量",
      "属性名 name 被 Python 保留"
    ],
    "answer": 0,
    "explain": "self.name 是每个实例自己的属性，不存在于类 User 上。",
    "fix": "class User:\n    def __init__(self):\n        self.name = \"明\"\nprint(User().name)",
    "bug": "class User:\n    def __init__(self):\n        self.name = \"明\"\nprint(User.name)"
  },
  {
    "id": 105,
    "sec": "7.5",
    "title": "子类忘记初始化父类",
    "traceback": "Traceback (most recent call last):\n  File \"main.py\", line 7, in <module>\n    print(Child().value)\n          ^^^^^^^^^^^^^\nAttributeError: 'Child' object has no attribute 'value'",
    "options": [
      "继承后会禁止访问父类属性",
      "覆盖 __init__ 后需要显式调用 super().__init__ 初始化父类部分。",
      "super 只能在类外使用"
    ],
    "answer": 1,
    "explain": "覆盖 __init__ 后需要显式调用 super().__init__ 初始化父类部分。",
    "fix": "class Base:\n    def __init__(self):\n        self.value = 1\nclass Child(Base):\n    def __init__(self):\n        super().__init__()\nprint(Child().value)",
    "bug": "class Base:\n    def __init__(self):\n        self.value = 1\nclass Child(Base):\n    def __init__(self):\n        pass\nprint(Child().value)"
  },
  {
    "id": 106,
    "sec": "7.6",
    "title": "__len__ 必须返回整数",
    "traceback": "Traceback (most recent call last):\n  File \"main.py\", line 4, in <module>\n    print(len(Box()))\n          ~~~^^^^^^^\nTypeError: 'str' object cannot be interpreted as an integer",
    "options": [
      "len 只能用于列表",
      "__len__ 必须打印而不是返回",
      "len() 协议要求 __len__ 返回非负整数，字符串不符合约定。"
    ],
    "answer": 2,
    "explain": "len() 协议要求 __len__ 返回非负整数，字符串不符合约定。",
    "fix": "class Box:\n    def __len__(self):\n        return 3\nprint(len(Box()))",
    "bug": "class Box:\n    def __len__(self):\n        return \"3\"\nprint(len(Box()))"
  },
  {
    "id": 107,
    "sec": "7.7",
    "title": "只有 getter 的属性不能直接赋值",
    "traceback": "Traceback (most recent call last):\n  File \"main.py\", line 6, in <module>\n    u.name = \"华\"\n    ^^^^^^\nAttributeError: property 'name' of 'User' object has no setter",
    "options": [
      "只有 getter 的 property 为只读属性；需要赋值时添加对应 setter。",
      "property 仅支持整数",
      "必须把 u 改名为 user"
    ],
    "answer": 0,
    "explain": "只有 getter 的 property 为只读属性；需要赋值时添加对应 setter。",
    "fix": "class User:\n    def __init__(self):\n        self._name = \"明\"\n    @property\n    def name(self):\n        return self._name\n    @name.setter\n    def name(self, value):\n        self._name = value\nu = User()\nu.name = \"华\"",
    "bug": "class User:\n    @property\n    def name(self):\n        return \"明\"\nu = User()\nu.name = \"华\""
  },
  {
    "id": 108,
    "sec": "7.8",
    "title": "业务检查拒绝透支",
    "traceback": "Traceback (most recent call last):\n  File \"main.py\", line 4, in <module>\n    raise ValueError(\"余额不足\")\nValueError: 余额不足",
    "options": [
      "整数不能相减",
      "程序主动拒绝了不合法的取款金额；应调整输入并保留业务校验。",
      "应删除所有余额检查"
    ],
    "answer": 1,
    "explain": "程序主动拒绝了不合法的取款金额；应调整输入并保留业务校验。",
    "fix": "balance = 20\namount = 10\nif not 0 < amount <= balance:\n    raise ValueError(\"金额必须大于零且不超过余额\")\nbalance -= amount\nprint(balance)",
    "bug": "balance = 20\namount = 30\nif amount > balance:\n    raise ValueError(\"余额不足\")"
  },
  {
    "id": 109,
    "sec": "9.1",
    "title": "文本不能直接拼接字节串",
    "traceback": "Traceback (most recent call last):\n  File \"main.py\", line 1, in <module>\n    print(\"你好\" + b\"!\")\n          ~~~~~~~^~~~~~\nTypeError: can only concatenate str (not \"bytes\") to str",
    "options": [
      "中文不能使用加号",
      "bytes 只能存储整数零",
      "str 和 bytes 是不同类型，先统一到文本或字节再拼接。"
    ],
    "answer": 2,
    "explain": "str 和 bytes 是不同类型，先统一到文本或字节再拼接。",
    "fix": "print(\"你好\" + b\"!\".decode(\"utf-8\"))",
    "bug": "print(\"你好\" + b\"!\")"
  },
  {
    "id": 110,
    "sec": "9.2",
    "title": "字节值不能超过 255",
    "traceback": "Traceback (most recent call last):\n  File \"main.py\", line 2, in <module>\n    data.append(256)\n    ~~~~~~~~~~~^^^^^\nValueError: byte must be in range(0, 256)",
    "options": [
      "每个字节取值为 0 到 255；更大整数需要多个字节编码。",
      "bytearray 不支持 append",
      "必须把 256 转成浮点数"
    ],
    "answer": 0,
    "explain": "每个字节取值为 0 到 255；更大整数需要多个字节编码。",
    "fix": "data = bytearray([1,2])\ndata.append(255)\nprint(data)",
    "bug": "data = bytearray([1,2])\ndata.append(256)"
  },
  {
    "id": 111,
    "sec": "9.3",
    "title": "活动视图阻止缓冲区扩容",
    "traceback": "Traceback (most recent call last):\n  File \"main.py\", line 3, in <module>\n    data.extend(b\"c\")\n    ~~~~~~~~~~~^^^^^^\nBufferError: Existing exports of data: object cannot be re-sized",
    "options": [
      "bytearray 永远不能扩容",
      "导出 memoryview 时不能改变底层缓冲区大小，先释放视图。",
      "extend 参数必须是列表"
    ],
    "answer": 1,
    "explain": "导出 memoryview 时不能改变底层缓冲区大小，先释放视图。",
    "fix": "data = bytearray(b\"ab\")\nview = memoryview(data)\nview.release()\ndata.extend(b\"c\")\nprint(data)",
    "bug": "data = bytearray(b\"ab\")\nview = memoryview(data)\ndata.extend(b\"c\")"
  },
  {
    "id": 112,
    "sec": "9.4",
    "title": "格式要求的数据长度必须一致",
    "traceback": "Traceback (most recent call last):\n  File \"main.py\", line 2, in <module>\n    print(struct.unpack(\">I\", b\"ab\"))\n          ~~~~~~~~~~~~~^^^^^^^^^^^^^\nstruct.error: unpack requires a buffer of 4 bytes",
    "options": [
      "大端只能表示负数",
      "unpack 不允许 bytes 输入",
      ">I 需要恰好四字节；两字节缓冲区不足。"
    ],
    "answer": 2,
    "explain": ">I 需要恰好四字节；两字节缓冲区不足。",
    "fix": "import struct\npacket = struct.pack(\">I\", 258)\nprint(struct.unpack(\">I\", packet))",
    "bug": "import struct\nprint(struct.unpack(\">I\", b\"ab\"))"
  },
  {
    "id": 113,
    "sec": "11.1",
    "title": "推导式的过滤条件写错位置",
    "traceback": "File \"main.py\", line 1\n    values = [x if x > 0 for x in [-1, 2]]\n              ^^^^^^^^^^\nSyntaxError: expected 'else' after 'if' expression",
    "options": [
      "过滤条件放在 for 后；前面的条件表达式必须有 else。",
      "推导式不能使用比较运算",
      "列表里不能有负数"
    ],
    "answer": 0,
    "explain": "过滤条件放在 for 后；前面的条件表达式必须有 else。",
    "fix": "values = [x for x in [-1, 2] if x > 0]\nprint(values)",
    "bug": "values = [x if x > 0 for x in [-1, 2]]"
  },
  {
    "id": 114,
    "sec": "11.2",
    "title": "内层变量在外层循环前被使用",
    "traceback": "Traceback (most recent call last):\n  File \"main.py\", line 1, in <module>\n    pairs = [(x, y) for y in x for x in [[1,2]]]\n                             ^\nNameError: name 'x' is not defined",
    "options": [
      "元组只能放数字",
      "多层 for 从左到右执行，必须先定义外层变量 x。",
      "嵌套推导式必须使用 while"
    ],
    "answer": 1,
    "explain": "多层 for 从左到右执行，必须先定义外层变量 x。",
    "fix": "pairs = [(x, y) for x in [[1,2]] for y in x]\nprint(pairs)",
    "bug": "pairs = [(x, y) for y in x for x in [[1,2]]]"
  },
  {
    "id": 115,
    "sec": "11.3",
    "title": "迭代器已经耗尽",
    "traceback": "Traceback (most recent call last):\n  File \"main.py\", line 3, in <module>\n    next(it)\n    ~~~~^^^^\nStopIteration",
    "options": [
      "next 会自动从头开始",
      "iter 不能接收列表",
      "迭代器耗尽后 next 会抛 StopIteration，可给默认值或使用 for。"
    ],
    "answer": 2,
    "explain": "迭代器耗尽后 next 会抛 StopIteration，可给默认值或使用 for。",
    "fix": "it = iter([1])\nprint(next(it))\nprint(next(it, \"结束\"))",
    "bug": "it = iter([1])\nnext(it)\nnext(it)"
  },
  {
    "id": 116,
    "sec": "11.4",
    "title": "生成器没有列表的长度协议",
    "traceback": "Traceback (most recent call last):\n  File \"main.py\", line 3, in <module>\n    print(len(numbers()))\n          ~~~^^^^^^^^^^^\nTypeError: object of type 'generator' has no len()",
    "options": [
      "生成器惰性产出元素，没有 len；需要长度时可在适当规模下转列表。",
      "yield 只能写在类里",
      "len 要把生成器名写成字符串"
    ],
    "answer": 0,
    "explain": "生成器惰性产出元素，没有 len；需要长度时可在适当规模下转列表。",
    "fix": "def numbers():\n    yield 1\nprint(len(list(numbers())))",
    "bug": "def numbers():\n    yield 1\nprint(len(numbers()))"
  },
  {
    "id": 117,
    "sec": "11.5",
    "title": "生成器不能按下标访问",
    "traceback": "Traceback (most recent call last):\n  File \"main.py\", line 2, in <module>\n    print(values[0])\n          ~~~~~~^^^\nTypeError: 'generator' object is not subscriptable",
    "options": [
      "range 必须从一开始",
      "生成器支持迭代而不支持随机索引；要用下标可转为列表。",
      "平方运算不能放在生成器里"
    ],
    "answer": 1,
    "explain": "生成器支持迭代而不支持随机索引；要用下标可转为列表。",
    "fix": "values = (x*x for x in range(3))\nprint(next(values))",
    "bug": "values = (x*x for x in range(3))\nprint(values[0])"
  },
  {
    "id": 118,
    "sec": "11.6",
    "title": "groupby 分组迭代器不是列表",
    "traceback": "Traceback (most recent call last):\n  File \"main.py\", line 3, in <module>\n    print(len(group))\n          ~~~^^^^^^^\nTypeError: object of type 'itertools._grouper' has no len()",
    "options": [
      "groupby 只能用于字符串",
      "key 必须叫作 name",
      "group 是迭代器而非列表；同组要在外层前进前及时消费。"
    ],
    "answer": 2,
    "explain": "group 是迭代器而非列表；同组要在外层前进前及时消费。",
    "fix": "from itertools import groupby\nfor key, group in groupby([1,1,2]):\n    print(key, len(list(group)))",
    "bug": "from itertools import groupby\nfor key, group in groupby([1,1,2]):\n    print(len(group))"
  },
  {
    "id": 119,
    "sec": "12.1",
    "title": "把函数调用结果当函数",
    "traceback": "Traceback (most recent call last):\n  File \"main.py\", line 4, in <module>\n    fn()\n    ~~^^\nTypeError: 'str' object is not callable",
    "options": [
      "greet() 是执行结果字符串；需要传递函数对象时写 greet。",
      "函数不能赋给变量",
      "字符串必须先编码再调用"
    ],
    "answer": 0,
    "explain": "greet() 是执行结果字符串；需要传递函数对象时写 greet。",
    "fix": "def greet():\n    return \"hi\"\nfn = greet\nprint(fn())",
    "bug": "def greet():\n    return \"hi\"\nfn = greet()\nfn()"
  },
  {
    "id": 120,
    "sec": "12.2",
    "title": "装饰器忘记返回 wrapper",
    "traceback": "Traceback (most recent call last):\n  File \"main.py\", line 7, in <module>\n    hello()\n    ~~~~~^^\nTypeError: 'NoneType' object is not callable",
    "options": [
      "装饰器名称必须以大写开头",
      "装饰器缺少 return wrapper，会把被装饰函数替换成 None。",
      "@ 后面必须带括号"
    ],
    "answer": 1,
    "explain": "装饰器缺少 return wrapper，会把被装饰函数替换成 None。",
    "fix": "def deco(fn):\n    def wrapper():\n        return fn()\n    return wrapper\n@deco\ndef hello():\n    return \"hi\"\nprint(hello())",
    "bug": "def deco(fn):\n    def wrapper():\n        return fn()\n@deco\ndef hello():\n    return \"hi\"\nhello()"
  },
  {
    "id": 121,
    "sec": "12.3",
    "title": "没有 wraps 就没有原函数引用",
    "traceback": "Traceback (most recent call last):\n  File \"main.py\", line 8, in <module>\n    print(hello.__wrapped__)\n          ^^^^^^^^^^^^^^^^^\nAttributeError: 'function' object has no attribute '__wrapped__'",
    "options": [
      "所有函数默认都有 __wrapped__",
      "必须把 hello 改成类",
      "普通包装函数不会自动提供 __wrapped__，使用 functools.wraps 保留元信息。"
    ],
    "answer": 2,
    "explain": "普通包装函数不会自动提供 __wrapped__，使用 functools.wraps 保留元信息。",
    "fix": "from functools import wraps\ndef deco(fn):\n    @wraps(fn)\n    def wrapper():\n        return fn()\n    return wrapper\n@deco\ndef hello():\n    return \"hi\"\nprint(hello.__wrapped__())",
    "bug": "def deco(fn):\n    def wrapper():\n        return fn()\n    return wrapper\n@deco\ndef hello():\n    return \"hi\"\nprint(hello.__wrapped__)"
  },
  {
    "id": 122,
    "sec": "12.4",
    "title": "装饰器工厂忘记传参数",
    "traceback": "Traceback (most recent call last):\n  File \"main.py\", line 8, in <module>\n    hello()\n    ~~~~~^^\nTypeError: repeat.<locals>.deco() missing 1 required positional argument: 'fn'",
    "options": [
      "带参数的装饰器先调用工厂得到装饰器，应写 @repeat(2)。",
      "装饰器不能返回函数",
      "n 只能取字符串"
    ],
    "answer": 0,
    "explain": "带参数的装饰器先调用工厂得到装饰器，应写 @repeat(2)。",
    "fix": "def repeat(n):\n    def deco(fn):\n        def wrapper():\n            return [fn() for _ in range(n)]\n        return wrapper\n    return deco\n@repeat(2)\ndef hello():\n    return \"hi\"\nprint(hello())",
    "bug": "def repeat(n):\n    def deco(fn):\n        return fn\n    return deco\n@repeat\ndef hello():\n    return \"hi\"\nhello()"
  },
  {
    "id": 123,
    "sec": "12.5",
    "title": "普通生成器不是上下文管理器",
    "traceback": "Traceback (most recent call last):\n  File \"main.py\", line 3, in <module>\n    with resource() as value:\n         ~~~~~~~~^^\nTypeError: 'generator' object does not support the context manager protocol",
    "options": [
      "with 只支持文件对象",
      "使用 contextmanager 将含一次 yield 的函数包装成上下文管理器。",
      "yield 必须改为 print"
    ],
    "answer": 1,
    "explain": "使用 contextmanager 将含一次 yield 的函数包装成上下文管理器。",
    "fix": "from contextlib import contextmanager\n@contextmanager\ndef resource():\n    yield \"ready\"\nwith resource() as value:\n    print(value)",
    "bug": "def resource():\n    yield \"ready\"\nwith resource() as value:\n    print(value)"
  },
  {
    "id": 124,
    "sec": "12.6",
    "title": "suppress 的参数必须是异常类型",
    "traceback": "Traceback (most recent call last):\n  File \"main.py\", line 3, in <module>\n    int(\"x\")\n    ~~~^^^^^\nValueError: invalid literal for int() with base 10: 'x'\n\nDuring handling of the above exception, another exception occurred:\n\nTraceback (most recent call last):\n  File \"main.py\", line 2, in <module>\n    with suppress(\"ValueError\"):\n         ~~~~~~~~^^^^^^^^^^^^^^\n  File \"C:\\Users\\lenovo\\AppData\\Local\\Programs\\Python\\Python313\\Lib\\contextlib.py\", line 462, in __exit__\n    if issubclass(exctype, self._exceptions):\n       ~~~~~~~~~~^^^^^^^^^^^^^^^^^^^^^^^^^^^\nTypeError: issubclass() arg 2 must be a class, a tuple of classes, or a union",
    "options": [
      "suppress 会自动忽略所有错误",
      "int 不能解析任何字符串",
      "suppress 接收异常类 ValueError，而不是异常名字符串。"
    ],
    "answer": 2,
    "explain": "suppress 接收异常类 ValueError，而不是异常名字符串。",
    "fix": "from contextlib import suppress\nwith suppress(ValueError):\n    int(\"x\")\nprint(\"继续\")",
    "bug": "from contextlib import suppress\nwith suppress(\"ValueError\"):\n    int(\"x\")"
  },
  {
    "id": 125,
    "sec": "13.1",
    "title": "类型注解不会自动转换参数",
    "traceback": "Traceback (most recent call last):\n  File \"main.py\", line 3, in <module>\n    add_one(\"2\")\n    ~~~~~~~^^^^^\n  File \"main.py\", line 2, in add_one\n    return x + 1\n           ~~^~~\nTypeError: can only concatenate str (not \"int\") to str",
    "options": [
      "注解只是类型约定，字符串仍需显式转换为整数。",
      "加了注解会自动调用 int",
      "返回值注解必须加引号"
    ],
    "answer": 0,
    "explain": "注解只是类型约定，字符串仍需显式转换为整数。",
    "fix": "def add_one(x: int) -> int:\n    return x + 1\nprint(add_one(int(\"2\")))",
    "bug": "def add_one(x: int) -> int:\n    return x + 1\nadd_one(\"2\")"
  },
  {
    "id": 126,
    "sec": "13.2",
    "title": "变量注解不会创建变量值",
    "traceback": "Traceback (most recent call last):\n  File \"main.py\", line 2, in <module>\n    print(count)\n          ^^^^^\nNameError: name 'count' is not defined. Did you mean: 'round'?",
    "options": [
      "count 是 Python 关键字",
      "只写注解没有赋值，读取前仍需要初始化变量。",
      "注解语法不能出现在模块中"
    ],
    "answer": 1,
    "explain": "只写注解没有赋值，读取前仍需要初始化变量。",
    "fix": "count: int = 0\nprint(count)",
    "bug": "count: int\nprint(count)"
  },
  {
    "id": 127,
    "sec": "13.3",
    "title": "静态检查可提前发现类型不匹配",
    "traceback": "Traceback (most recent call last):\n  File \"main.py\", line 3, in <module>\n    twice(2)\n    ~~~~~^^^\n  File \"main.py\", line 2, in twice\n    return x + \"1\"\n           ~~^~~~~\nTypeError: unsupported operand type(s) for +: 'int' and 'str'",
    "options": [
      "所有带注解的函数都不能运行",
      "mypy 会在运行时自动修复代码",
      "实现将 int 与 str 相加；mypy 等工具可提前发现，运行时也会报错。"
    ],
    "answer": 2,
    "explain": "实现将 int 与 str 相加；mypy 等工具可提前发现，运行时也会报错。",
    "fix": "def twice(x: int) -> int:\n    return x + 1\nprint(twice(2))",
    "bug": "def twice(x: int) -> int:\n    return x + \"1\"\ntwice(2)"
  },
  {
    "id": 128,
    "sec": "13.4",
    "title": "Optional 值可能为 None",
    "traceback": "Traceback (most recent call last):\n  File \"main.py\", line 3, in <module>\n    print(name.upper())\n          ^^^^^^^^^^\nAttributeError: 'NoneType' object has no attribute 'upper'",
    "options": [
      "Optional[str] 允许 None，调用字符串方法前先分支判断。",
      "Optional 会自动把 None 变成空串",
      "upper 只能处理中文"
    ],
    "answer": 0,
    "explain": "Optional[str] 允许 None，调用字符串方法前先分支判断。",
    "fix": "from typing import Optional\nname: Optional[str] = None\nprint(name.upper() if name is not None else \"未填写\")",
    "bug": "from typing import Optional\nname: Optional[str] = None\nprint(name.upper())"
  },
  {
    "id": 129,
    "sec": "13.5",
    "title": "数据类字段顺序不合法",
    "traceback": "Traceback (most recent call last):\n  File \"main.py\", line 2, in <module>\n    @dataclass\n     ^^^^^^^^^\n  File \"C:\\Users\\lenovo\\AppData\\Local\\Programs\\Python\\Python313\\Lib\\dataclasses.py\", line 1353, in dataclass\n    return wrap(cls)\n  File \"C:\\Users\\lenovo\\AppData\\Local\\Programs\\Python\\Python313\\Lib\\dataclasses.py\", line 1343, in wrap\n    return _process_class(cls, init, repr, eq, order, unsafe_hash,\n                          frozen, match_args, kw_only, slots,\n                          weakref_slot)\n  File \"C:\\Users\\lenovo\\AppData\\Local\\Programs\\Python\\Python313\\Lib\\dataclasses.py\", line 1078, in _process_class\n    _init_fn(all_init_fields,\n    ~~~~~~~~^^^^^^^^^^^^^^^^^\n             std_init_fields,\n             ^^^^^^^^^^^^^^^^\n    ...<9 lines>...\n             slots,\n             ^^^^^^\n             )\n             ^\n  File \"C:\\Users\\lenovo\\AppData\\Local\\Programs\\Python\\Python313\\Lib\\dataclasses.py\", line 627, in _init_fn\n    raise TypeError(f'non-default argument {f.name!r} '\n                    f'follows default argument {seen_default.name!r}')\nTypeError: non-default argument 'name' follows default argument 'age'",
    "options": [
      "dataclass 只能有一个字段",
      "非默认字段必须放在默认字段前，与函数参数规则一致。",
      "字段不能标注 str"
    ],
    "answer": 1,
    "explain": "非默认字段必须放在默认字段前，与函数参数规则一致。",
    "fix": "from dataclasses import dataclass\n@dataclass\nclass User:\n    name: str\n    age: int = 0\nprint(User(\"明\"))",
    "bug": "from dataclasses import dataclass\n@dataclass\nclass User:\n    age: int = 0\n    name: str"
  },
  {
    "id": 130,
    "sec": "14.1",
    "title": "事件循环内不能再调用 asyncio.run",
    "traceback": "Traceback (most recent call last):\n  File \"main.py\", line 4, in <module>\n    asyncio.run(main())\n    ~~~~~~~~~~~^^^^^^^^\n  File \"C:\\Users\\lenovo\\AppData\\Local\\Programs\\Python\\Python313\\Lib\\asyncio\\runners.py\", line 196, in run\n    return runner.run(main)\n           ~~~~~~~~~~^^^^^^\n  File \"C:\\Users\\lenovo\\AppData\\Local\\Programs\\Python\\Python313\\Lib\\asyncio\\runners.py\", line 119, in run\n    return self._loop.run_until_complete(task)\n           ~~~~~~~~~~~~~~~~~~~~~~~~~~~~~^^^^^^\n  File \"C:\\Users\\lenovo\\AppData\\Local\\Programs\\Python\\Python313\\Lib\\asyncio\\base_events.py\", line 725, in run_until_complete\n    return future.result()\n           ~~~~~~~~~~~~~^^\n  File \"main.py\", line 3, in main\n    asyncio.run(asyncio.sleep(0))\n    ~~~~~~~~~~~^^^^^^^^^^^^^^^^^^\n  File \"C:\\Users\\lenovo\\AppData\\Local\\Programs\\Python\\Python313\\Lib\\asyncio\\runners.py\", line 192, in run\n    raise RuntimeError(\n        \"asyncio.run() cannot be called from a running event loop\")\nRuntimeError: asyncio.run() cannot be called from a running event loop\n<sys>:0: RuntimeWarning: coroutine 'sleep' was never awaited",
    "options": [
      "asyncio.sleep 不能使用零秒",
      "必须改为同步 while 循环",
      "正在运行的事件循环内直接 await 协程；asyncio.run 用于普通脚本入口。"
    ],
    "answer": 2,
    "explain": "正在运行的事件循环内直接 await 协程；asyncio.run 用于普通脚本入口。",
    "fix": "import asyncio\nasync def main():\n    await asyncio.sleep(0)\nasyncio.run(main())",
    "bug": "import asyncio\nasync def main():\n    asyncio.run(asyncio.sleep(0))\nasyncio.run(main())"
  },
  {
    "id": 131,
    "sec": "14.2",
    "title": "普通函数里不能使用 await",
    "traceback": "File \"main.py\", line 2\n    await something()\n    ^^^^^^^^^^^^^^^^^\nSyntaxError: 'await' outside async function",
    "options": [
      "await 所在函数应使用 async def；普通脚本的入口由事件循环启动。",
      "await 后面必须是数字",
      "所有函数默认都是协程"
    ],
    "answer": 0,
    "explain": "await 所在函数应使用 async def；普通脚本的入口由事件循环启动。",
    "fix": "import asyncio\nasync def main():\n    await asyncio.sleep(0)\nasyncio.run(main())",
    "bug": "def main():\n    await something()"
  },
  {
    "id": 132,
    "sec": "14.3",
    "title": "gather 的列表需要解包",
    "traceback": "Traceback (most recent call last):\n  File \"main.py\", line 4, in <module>\n    asyncio.run(main())\n    ~~~~~~~~~~~^^^^^^^^\n  File \"C:\\Users\\lenovo\\AppData\\Local\\Programs\\Python\\Python313\\Lib\\asyncio\\runners.py\", line 196, in run\n    return runner.run(main)\n           ~~~~~~~~~~^^^^^^\n  File \"C:\\Users\\lenovo\\AppData\\Local\\Programs\\Python\\Python313\\Lib\\asyncio\\runners.py\", line 119, in run\n    return self._loop.run_until_complete(task)\n           ~~~~~~~~~~~~~~~~~~~~~~~~~~~~~^^^^^^\n  File \"C:\\Users\\lenovo\\AppData\\Local\\Programs\\Python\\Python313\\Lib\\asyncio\\base_events.py\", line 725, in run_until_complete\n    return future.result()\n           ~~~~~~~~~~~~~^^\n  File \"main.py\", line 3, in main\n    await asyncio.gather([])\n          ~~~~~~~~~~~~~~^^^^\n  File \"C:\\Users\\lenovo\\AppData\\Local\\Programs\\Python\\Python313\\Lib\\asyncio\\tasks.py\", line 885, in gather\n    if arg not in arg_to_fut:\n       ^^^^^^^^^^^^^^^^^^^^^\nTypeError: unhashable type: 'list'",
    "options": [
      "gather 只支持一个任务",
      "gather 接收多个 awaitable 参数；列表用 *jobs 解包。",
      "空列表必须先排序"
    ],
    "answer": 1,
    "explain": "gather 接收多个 awaitable 参数；列表用 *jobs 解包。",
    "fix": "import asyncio\nasync def main():\n    jobs = [asyncio.sleep(0), asyncio.sleep(0)]\n    await asyncio.gather(*jobs)\nasyncio.run(main())",
    "bug": "import asyncio\nasync def main():\n    await asyncio.gather([])\nasyncio.run(main())"
  },
  {
    "id": 133,
    "sec": "14.4",
    "title": "同步 with 不会调用异步协议",
    "traceback": "Traceback (most recent call last):\n  File \"main.py\", line 6, in <module>\n    with Conn():\n         ~~~~^^\nTypeError: 'Conn' object does not support the context manager protocol",
    "options": [
      "__aenter__ 必须返回字符串",
      "with 会自动等待任意对象",
      "对象实现的是异步上下文协议，使用 async with 并在协程中执行。"
    ],
    "answer": 2,
    "explain": "对象实现的是异步上下文协议，使用 async with 并在协程中执行。",
    "fix": "import asyncio\nclass Conn:\n    async def __aenter__(self):\n        return self\n    async def __aexit__(self, *args):\n        pass\nasync def main():\n    async with Conn():\n        print(\"连接已打开\")\nasyncio.run(main())",
    "bug": "class Conn:\n    async def __aenter__(self):\n        return self\n    async def __aexit__(self, *args):\n        pass\nwith Conn():\n    pass"
  },
  {
    "id": 134,
    "sec": "14.5",
    "title": "忘记 await 就拿不到结果",
    "traceback": "Traceback (most recent call last):\n  File \"main.py\", line 5, in <module>\n    print(coro.upper())\n          ^^^^^^^^^^\nAttributeError: 'coroutine' object has no attribute 'upper'",
    "options": [
      "fetch() 返回协程对象，await 后才得到字符串结果。",
      "协程对象就是字符串",
      "应该给函数名加下划线"
    ],
    "answer": 0,
    "explain": "fetch() 返回协程对象，await 后才得到字符串结果。",
    "fix": "import asyncio\nasync def fetch():\n    return \"result\"\nasync def main():\n    value = await fetch()\n    print(value.upper())\nasyncio.run(main())",
    "bug": "async def fetch():\n    return \"result\"\ncoro = fetch()\ntry:\n    print(coro.upper())\nfinally:\n    coro.close()"
  },
  {
    "id": 135,
    "sec": "18.1",
    "title": "包必须安装到当前解释器环境",
    "traceback": "Traceback (most recent call last):\n  File \"main.py\", line 1, in <module>\n    import package_missing_for_demo_9182\nModuleNotFoundError: No module named 'package_missing_for_demo_9182'",
    "options": [
      "import 会自动安装任意缺失包",
      "当前解释器找不到模块；先确认虚拟环境与安装目标，示例占位模块名不能照搬。",
      "换成中文包名即可导入"
    ],
    "answer": 1,
    "explain": "当前解释器找不到模块；先确认虚拟环境与安装目标，示例占位模块名不能照搬。",
    "fix": "import sys\nprint(sys.executable)\n# 在终端用对应解释器执行：python -m pip install 真实包名",
    "bug": "import package_missing_for_demo_9182"
  },
  {
    "id": 136,
    "sec": "18.2",
    "title": "安装命令不能放进 Python 文件",
    "traceback": "File \"main.py\", line 1\n    pip install requests\n        ^^^^^^^\nSyntaxError: invalid syntax",
    "options": [
      "必须给 pip 声明变量类型",
      "requests 是 Python 保留字",
      "pip install 是终端命令，requirements.txt 则填写包名与版本约束。"
    ],
    "answer": 2,
    "explain": "pip install 是终端命令，requirements.txt 则填写包名与版本约束。",
    "fix": "import sys\nprint(sys.executable)\n# 终端命令：python -m pip install -r requirements.txt",
    "bug": "pip install requests"
  },
  {
    "id": 137,
    "sec": "18.3",
    "title": "导入路径与模块文件不一致",
    "traceback": "Traceback (most recent call last):\n  File \"main.py\", line 2, in <module>\n    exec(\"from module_not_created_demo import helper\", namespace)\n    ~~~~^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^\n  File \"<string>\", line 1, in <module>\nModuleNotFoundError: No module named 'module_not_created_demo'",
    "options": [
      "找不到导入目标；检查模块文件名、项目根目录及导入路径，再考虑拆出公共模块。",
      "exec 会创建任意不存在的模块",
      "所有模块文件都必须叫 main.py"
    ],
    "answer": 0,
    "explain": "找不到导入目标；检查模块文件名、项目根目录及导入路径，再考虑拆出公共模块。",
    "fix": "# 项目公共函数放在独立模块，调用者从公共模块导入\ndef helper(value):\n    return value + 1\nprint(helper(2))",
    "bug": "namespace = {}\nexec(\"from module_not_created_demo import helper\", namespace)"
  },
  {
    "id": 138,
    "sec": "18.4",
    "title": "日志级别名拼错",
    "traceback": "Traceback (most recent call last):\n  File \"main.py\", line 2, in <module>\n    logging.basicConfig(level=\"INF0\")\n    ~~~~~~~~~~~~~~~~~~~^^^^^^^^^^^^^^\n  File \"C:\\Users\\lenovo\\AppData\\Local\\Programs\\Python\\Python313\\Lib\\logging\\__init__.py\", line 2120, in basicConfig\n    root.setLevel(level)\n    ~~~~~~~~~~~~~^^^^^^^\n  File \"C:\\Users\\lenovo\\AppData\\Local\\Programs\\Python\\Python313\\Lib\\logging\\__init__.py\", line 1495, in setLevel\n    self.level = _checkLevel(level)\n                 ~~~~~~~~~~~^^^^^^^\n  File \"C:\\Users\\lenovo\\AppData\\Local\\Programs\\Python\\Python313\\Lib\\logging\\__init__.py\", line 210, in _checkLevel\n    raise ValueError(\"Unknown level: %r\" % level)\nValueError: Unknown level: 'INF0'",
    "options": [
      "日志级别必须是布尔值",
      "日志级别应使用 logging.INFO 等常量，INF0 把字母 O 写成了数字零。",
      "logging 不支持 INFO 级别"
    ],
    "answer": 1,
    "explain": "日志级别应使用 logging.INFO 等常量，INF0 把字母 O 写成了数字零。",
    "fix": "import logging\nlogging.basicConfig(level=logging.INFO)\nlogging.info(\"ready\")",
    "bug": "import logging\nlogging.basicConfig(level=\"INF0\")"
  },
  {
    "id": 139,
    "sec": "18.5",
    "title": "断言用于定位错误假设",
    "traceback": "Traceback (most recent call last):\n  File \"main.py\", line 2, in <module>\n    assert total == 4, \"总和不符合预期\"\n           ^^^^^^^^^^\nAssertionError: 总和不符合预期",
    "options": [
      "assert 会自动把 total 改为 4",
      "sum 无法计算整数列表",
      "断言失败表明期望与实际不符；这里正确总和是 3，应检查期望或业务计算。"
    ],
    "answer": 2,
    "explain": "断言失败表明期望与实际不符；这里正确总和是 3，应检查期望或业务计算。",
    "fix": "total = sum([1,2])\nassert total == 3, \"总和不符合预期\"\nprint(total)",
    "bug": "total = sum([1,2])\nassert total == 4, \"总和不符合预期\""
  },
  {
    "id": 140,
    "sec": "18.6",
    "title": "测试失败后要检查期望与实现",
    "traceback": "Traceback (most recent call last):\n  File \"main.py\", line 3, in <module>\n    assert double(3) == 6\n           ^^^^^^^^^^^^^^\nAssertionError",
    "options": [
      "double 应翻倍而非加二；测试用 3 揭示了实现错误，不能只用 2 做测试。",
      "断言应直接删掉",
      "函数名决定了运行时计算方式"
    ],
    "answer": 0,
    "explain": "double 应翻倍而非加二；测试用 3 揭示了实现错误，不能只用 2 做测试。",
    "fix": "def double(x):\n    return x * 2\nassert double(3) == 6",
    "bug": "def double(x):\n    return x + 2\nassert double(3) == 6"
  },
  {
    "id": 141,
    "sec": "19.1",
    "title": "描述符 getter 递归调用自己",
    "traceback": "Traceback (most recent call last):\n  File \"main.py\", line 6, in <module>\n    print(Item().value)\n          ^^^^^^^^^^^^\n  File \"main.py\", line 3, in __get__\n    return obj.value\n           ^^^^^^^^^\n  File \"main.py\", line 3, in __get__\n    return obj.value\n           ^^^^^^^^^\n  File \"main.py\", line 3, in __get__\n    return obj.value\n           ^^^^^^^^^\n  [Previous line repeated 996 more times]\nRecursionError: maximum recursion depth exceeded",
    "options": [
      "描述符不能用于数字属性",
      "__get__ 内再次读取同名描述符会无限递归，改读独立存储字段。",
      "类里不允许访问 __dict__"
    ],
    "answer": 1,
    "explain": "__get__ 内再次读取同名描述符会无限递归，改读独立存储字段。",
    "fix": "class Field:\n    def __get__(self, obj, owner):\n        if obj is None:\n            return self\n        return obj.__dict__.get(\"_value\", 0)\nclass Item:\n    value = Field()\nprint(Item().value)",
    "bug": "class Field:\n    def __get__(self, obj, owner):\n        return obj.value\nclass Item:\n    value = Field()\nprint(Item().value)"
  },
  {
    "id": 142,
    "sec": "19.2",
    "title": "__new__ 参数签名要接受实例化参数",
    "traceback": "Traceback (most recent call last):\n  File \"main.py\", line 4, in <module>\n    Item(1)\n    ~~~~^^^\nTypeError: Item.__new__() takes 1 positional argument but 2 were given",
    "options": [
      "__new__ 必须返回整数",
      "创建对象只能不带任何参数",
      "实例化参数也会传给 __new__；签名应接收它们，object.__new__ 只接收类。"
    ],
    "answer": 2,
    "explain": "实例化参数也会传给 __new__；签名应接收它们，object.__new__ 只接收类。",
    "fix": "class Item:\n    def __new__(cls, value):\n        return super().__new__(cls)\n    def __init__(self, value):\n        self.value = value\nprint(Item(1).value)",
    "bug": "class Item:\n    def __new__(cls):\n        return super().__new__(cls)\nItem(1)"
  },
  {
    "id": 143,
    "sec": "19.3",
    "title": "闭包读取的是调用时的外层变量",
    "traceback": "Traceback (most recent call last):\n  File \"main.py\", line 2, in <module>\n    assert [fn() for fn in funcs] == [0,1,2]\n           ^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^\nAssertionError",
    "options": [
      "闭包延迟读取同一个 i，循环结束时都是 2；默认参数可在创建时绑定当前值。",
      "lambda 每次会自动复制所有变量",
      "range(3) 生成 1、2、3"
    ],
    "answer": 0,
    "explain": "闭包延迟读取同一个 i，循环结束时都是 2；默认参数可在创建时绑定当前值。",
    "fix": "funcs = [lambda i=i: i for i in range(3)]\nassert [fn() for fn in funcs] == [0,1,2]",
    "bug": "funcs = [lambda: i for i in range(3)]\nassert [fn() for fn in funcs] == [0,1,2]"
  },
  {
    "id": 144,
    "sec": "19.4",
    "title": "slots 限制了可用实例属性",
    "traceback": "Traceback (most recent call last):\n  File \"main.py\", line 4, in <module>\n    p.z = 3\n    ^^^\nAttributeError: 'Point' object has no attribute 'z' and no __dict__ for setting new attributes",
    "options": [
      "slots 会自动生成所有坐标",
      "未在 __slots__ 中声明 z，实例又没有 __dict__，不能新增该属性。",
      "整数三不能作为属性值"
    ],
    "answer": 1,
    "explain": "未在 __slots__ 中声明 z，实例又没有 __dict__，不能新增该属性。",
    "fix": "class Point:\n    __slots__ = (\"x\", \"y\", \"z\")\np = Point()\np.z = 3\nprint(p.z)",
    "bug": "class Point:\n    __slots__ = (\"x\", \"y\")\np = Point()\np.z = 3"
  },
  {
    "id": 145,
    "sec": "19.5",
    "title": "列表不直接支持弱引用",
    "traceback": "Traceback (most recent call last):\n  File \"main.py\", line 2, in <module>\n    ref = weakref.ref([])\nTypeError: cannot create weak reference to 'list' object",
    "options": [
      "weakref 会阻止所有垃圾回收",
      "所有 Python 对象都支持 weakref",
      "普通 list 不支持弱引用；可使用支持弱引用的自定义对象包装。"
    ],
    "answer": 2,
    "explain": "普通 list 不支持弱引用；可使用支持弱引用的自定义对象包装。",
    "fix": "import weakref\nclass Box:\n    pass\nvalue = Box()\nref = weakref.ref(value)\nprint(ref() is value)",
    "bug": "import weakref\nref = weakref.ref([])"
  },
  {
    "id": 146,
    "sec": "20.1",
    "title": "处理前确认输入文件存在",
    "traceback": "Traceback (most recent call last):\n  File \"main.py\", line 2, in <module>\n    Path(\"missing-demo-file.txt\").read_text(encoding=\"utf-8\")\n    ~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~^^^^^^^^^^^^^^^^^^\n  File \"C:\\Users\\lenovo\\AppData\\Local\\Programs\\Python\\Python313\\Lib\\pathlib\\_local.py\", line 546, in read_text\n    return PathBase.read_text(self, encoding, errors, newline)\n           ~~~~~~~~~~~~~~~~~~^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^\n  File \"C:\\Users\\lenovo\\AppData\\Local\\Programs\\Python\\Python313\\Lib\\pathlib\\_abc.py\", line 632, in read_text\n    with self.open(mode='r', encoding=encoding, errors=errors, newline=newline) as f:\n         ~~~~~~~~~^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^\n  File \"C:\\Users\\lenovo\\AppData\\Local\\Programs\\Python\\Python313\\Lib\\pathlib\\_local.py\", line 537, in open\n    return io.open(self, mode, buffering, encoding, errors, newline)\n           ~~~~~~~^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^\nFileNotFoundError: [Errno 2] No such file or directory: 'missing-demo-file.txt'",
    "options": [
      "输入路径不存在；先检查目录与文件名，示例中先创建素材再读取。",
      "read_text 会自动创建文件",
      "所有文件路径都必须是绝对路径"
    ],
    "answer": 0,
    "explain": "输入路径不存在；先检查目录与文件名，示例中先创建素材再读取。",
    "fix": "from pathlib import Path\npath = Path(\"demo.txt\")\npath.write_text(\"hello\", encoding=\"utf-8\")\nprint(path.read_text(encoding=\"utf-8\"))",
    "bug": "from pathlib import Path\nPath(\"missing-demo-file.txt\").read_text(encoding=\"utf-8\")"
  },
  {
    "id": 147,
    "sec": "20.2",
    "title": "搜索没有命中时不能调用 group",
    "traceback": "Traceback (most recent call last):\n  File \"main.py\", line 3, in <module>\n    print(match.group(1))\n          ^^^^^^^^^^^\nAttributeError: 'NoneType' object has no attribute 'group'",
    "options": [
      "正则只能搜索数字",
      "re.search 未匹配返回 None，调用 group 前先检查结果。",
      "group 的编号必须从零开始且不能是一"
    ],
    "answer": 1,
    "explain": "re.search 未匹配返回 None，调用 group 前先检查结果。",
    "fix": "import re\nmatch = re.search(r\"ERROR:(.*)\", \"INFO: ready\")\nprint(match.group(1) if match else \"没有错误日志\")",
    "bug": "import re\nmatch = re.search(r\"ERROR:(.*)\", \"INFO: ready\")\nprint(match.group(1))"
  },
  {
    "id": 148,
    "sec": "20.3",
    "title": "查询前先创建数据表",
    "traceback": "Traceback (most recent call last):\n  File \"main.py\", line 3, in <module>\n    conn.execute(\"SELECT * FROM scores\")\n    ~~~~~~~~~~~~^^^^^^^^^^^^^^^^^^^^^^^^\nsqlite3.OperationalError: no such table: scores",
    "options": [
      "SQLite 不允许在内存中运行",
      "SELECT 会自动创建所有表",
      "内存数据库刚创建时没有 scores 表，需先执行建表与初始化。"
    ],
    "answer": 2,
    "explain": "内存数据库刚创建时没有 scores 表，需先执行建表与初始化。",
    "fix": "import sqlite3\nwith sqlite3.connect(\":memory:\") as conn:\n    conn.execute(\"CREATE TABLE scores(name TEXT, score REAL)\")\n    conn.execute(\"INSERT INTO scores VALUES (?, ?)\", (\"明\", 90))\n    print(conn.execute(\"SELECT * FROM scores\").fetchall())",
    "bug": "import sqlite3\nconn = sqlite3.connect(\":memory:\")\nconn.execute(\"SELECT * FROM scores\")"
  },
  {
    "id": 149,
    "sec": "20.4",
    "title": "响应不一定是 JSON",
    "traceback": "Traceback (most recent call last):\n  File \"main.py\", line 2, in <module>\n    json.loads(\"<html>service unavailable</html>\")\n    ~~~~~~~~~~^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^\n  File \"C:\\Users\\lenovo\\AppData\\Local\\Programs\\Python\\Python313\\Lib\\json\\__init__.py\", line 352, in loads\n    return _default_decoder.decode(s)\n           ~~~~~~~~~~~~~~~~~~~~~~~^^^\n  File \"C:\\Users\\lenovo\\AppData\\Local\\Programs\\Python\\Python313\\Lib\\json\\decoder.py\", line 345, in decode\n    obj, end = self.raw_decode(s, idx=_w(s, 0).end())\n               ~~~~~~~~~~~~~~~^^^^^^^^^^^^^^^^^^^^^^^\n  File \"C:\\Users\\lenovo\\AppData\\Local\\Programs\\Python\\Python313\\Lib\\json\\decoder.py\", line 363, in raw_decode\n    raise JSONDecodeError(\"Expecting value\", s, err.value) from None\njson.decoder.JSONDecodeError: Expecting value: line 1 column 1 (char 0)",
    "options": [
      "收到 HTML 错误页或其他非 JSON 内容时，解析会失败；先检查响应状态与格式。",
      "所有 HTTP 响应都必定是 JSON",
      "给 HTML 加空格就能变成 JSON"
    ],
    "answer": 0,
    "explain": "收到 HTML 错误页或其他非 JSON 内容时，解析会失败；先检查响应状态与格式。",
    "fix": "import json\ntext = '{\"temperature\": 23}'\nprint(json.loads(text))\n# 真实请求先检查状态码与 Content-Type，再解析 JSON",
    "bug": "import json\njson.loads(\"<html>service unavailable</html>\")"
  },
  {
    "id": 150,
    "sec": "20.5",
    "title": "argparse 缺少必填参数",
    "traceback": "usage: main.py [-h] filename\nmain.py: error: the following arguments are required: filename",
    "options": [
      "argparse 不能处理文件名",
      "位置参数 filename 为必填项；命令行应提供文件名，测试时传入参数列表。",
      "所有位置参数都有默认值"
    ],
    "answer": 1,
    "explain": "位置参数 filename 为必填项；命令行应提供文件名，测试时传入参数列表。",
    "fix": "import argparse\nparser = argparse.ArgumentParser()\nparser.add_argument(\"filename\")\nargs = parser.parse_args([\"scores.csv\"])\nprint(args.filename)",
    "bug": "import argparse\nparser = argparse.ArgumentParser()\nparser.add_argument(\"filename\")\nparser.parse_args([])"
  }
]);
