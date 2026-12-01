/* ===== 报错博物馆数据 =====
 * 覆盖课程全部 16 层 93 节：每节至少一个真实高频报错，sec 字段对应课程小节号。
 * 玩法：看 traceback 猜原因 → 选择后立即揭晓对错 + 解析 + 正确写法。
 * traceback 文案按 3.10+ 解释器的真实报错格式编写。
 */
const ERRORS = [
  /* ---------- 第一层 · 基础语法 ---------- */
  {
    id: 1, sec: "1.1", title: "SyntaxError：/* */ 不是 Python 注释",
    traceback: String.raw`Traceback (most recent call last):
  File "main.py", line 1, in <module>
    /* 这是一段说明 */
    ^^
SyntaxError: invalid syntax`,
    options: ["Python 没有 /* */ 块注释，注释只能用 #", "说明文字不能有中文", "第一行不允许写注释"],
    answer: 0,
    explain: "Python 只认 # 单行注释；/* */ 是 C/Java 的写法。多行说明就每行开头加一个 #。",
    fix: String.raw`# 这是一段说明
# 第二行说明
print("你好")`,
  },
  {
    id: 2, sec: "1.2", title: "SyntaxError：关键字不能当变量名",
    traceback: String.raw`Traceback (most recent call last):
  File "main.py", line 1, in <module>
    class = 90
    ^^^^^
SyntaxError: invalid syntax`,
    options: ["字符串没加引号", "class 是关键字，不能用作变量名", "90 应该写成浮点数"],
    answer: 1,
    explain: "class、for、if 等 35 个关键字被语言占用。换个名字即可，比如 score 或 class_score。",
    fix: String.raw`score = 90
print(score)   # 变量名避开关键字；拿不准就先 print(keyword.kwlist) 查清单`,
  },
  {
    id: 3, sec: "1.3", title: "IndentationError：意外缩进",
    traceback: String.raw`Traceback (most recent call last):
  File "main.py", line 2, in <module>
    print("第二行")
IndentationError: unexpected indent`,
    options: ["print 前面不能有空格", "普通语句行首多了缩进，Python 认为层级错乱", "两行之间必须空一行"],
    answer: 1,
    explain: "缩进在 Python 里是语法：只有 if/for/def 等冒号之后才允许向内缩。普通语句行首不要有多余空格。",
    fix: String.raw`print("第一行")
print("第二行")   # 顶格写；需要分层时先写 if/for/def 加冒号`,
  },
  {
    id: 4, sec: "1.4", title: "NameError：名字未定义",
    traceback: String.raw`Traceback (most recent call last):
  File "main.py", line 2, in <module>
    print(naem)
NameError: name 'naem' is not defined. Did you mean: 'name'?`,
    options: ["变量名拼写错误", "Python 不支持中文变量", "print 用法错误"],
    answer: 0,
    explain: "naem 是 name 的笔误。3.10+ 的解释器会顺便给出最接近的名字提示（Did you mean）。",
    fix: String.raw`name = "小明"
print(name)   # 变量名必须和定义时完全一致（区分大小写）`,
  },
  {
    id: 5, sec: "1.5", title: "ZeroDivisionError：除数为零",
    traceback: String.raw`Traceback (most recent call last):
  File "main.py", line 2, in <module>
    avg = total / count
ZeroDivisionError: division by zero`,
    options: ["/ 只能用于整数", "变量名 count 太长了", "count 为 0，任何数都不能除以 0"],
    answer: 2,
    explain: "除法、取整除、取余碰到 0 都会抛这个错。除数来自用户输入或计算结果时，先判断再除。",
    fix: String.raw`if count == 0:
    print("没有数据")
else:
    avg = total / count`,
  },
  {
    id: 6, sec: "1.6", title: "SyntaxError：字符串没收尾",
    traceback: String.raw`Traceback (most recent call last):
  File "main.py", line 1, in <module>
    s = "你好，世界
        ^
SyntaxError: unterminated string literal (detected at line 1)`,
    options: ["字符串里不能有逗号", "引号必须成对，结尾少了右引号", "字符串太长了"],
    answer: 1,
    explain: "引号要成对出现。字符串内容本身含引号时，换另一种引号包外层，或用 \\ 转义。",
    fix: String.raw`s = "你好，世界"
say = '他说："加油"'   # 外层单引号，内层双引号互不干扰`,
  },
  {
    id: 7, sec: "1.7", title: "TypeError：None 没有长度",
    traceback: String.raw`Traceback (most recent call last):
  File "main.py", line 5, in <module>
    print(len(result))
TypeError: object of type 'NoneType' has no len()`,
    options: ["len() 不能用在 print 里", "result 是空字符串", "函数没写 return，result 拿到的是 None"],
    answer: 2,
    explain: "函数没有 return 时默认返回 None，None 不是空字符串/空列表，它没有长度。检查函数是否忘了返回值。",
    fix: String.raw`def find():
    return "找到了"   # 补上 return，调用处才有值可用

result = find()
print(len(result))`,
  },
  {
    id: 8, sec: "1.8", title: "TypeError：字符串和数字不能直接拼",
    traceback: String.raw`Traceback (most recent call last):
  File "main.py", line 1, in <module>
    print("年龄：" + 18)
TypeError: can only concatenate str (not "int") to str`,
    options: ["字符串和数字不能用 + 拼接", "引号不成对", "18 太大了"],
    answer: 0,
    explain: "+ 两边类型要一致。用 f-string 最省事，或者用 str() 转换。",
    fix: String.raw`age = 18
print(f"年龄：{age}")       # 推荐：f-string
print("年龄：" + str(age))   # 或手动转换`,
  },
  {
    id: 9, sec: "1.8", title: "TypeError：input 拿到的是字符串",
    traceback: String.raw`Traceback (most recent call last):
  File "main.py", line 2, in <module>
    if age >= 18:
TypeError: '>=' not supported between instances of 'str' and 'int'`,
    options: ["if 后面不能跟 >=", "18 应该加引号", "input() 返回的是字符串，不能直接和数字比大小"],
    answer: 2,
    explain: "input() 永远返回 str，哪怕用户输入的是数字。比较或计算前先 int() 转换。",
    fix: String.raw`age = int(input("年龄："))   # 转换后再比较
if age >= 18:
    print("成年")`,
  },
  {
    id: 10, sec: "1.9", title: "SyntaxError：= 和 == 写反了",
    traceback: String.raw`Traceback (most recent call last):
  File "main.py", line 1, in <module>
    if x = 5:
       ^
SyntaxError: invalid syntax. Maybe you meant '==' or ':=' instead of '='?`,
    options: ["比较要用 ==，一个 = 是赋值", "x 必须先赋值为 0", "if 后面缺引号"],
    answer: 0,
    explain: "= 是赋值，== 才是比较。3.10+ 的解释器会猜你想写的是 == 或 :=，直接给提示。",
    fix: String.raw`x = 5
if x == 5:      # 判断相等用双等号
    print("x 是 5")`,
  },
  /* ---------- 第二层 · 流程控制 ---------- */
  {
    id: 11, sec: "2.1", title: "SyntaxError：Python 没有 else if",
    traceback: String.raw`Traceback (most recent call last):
  File "main.py", line 4, in <module>
    else if score >= 60:
         ^^
SyntaxError: invalid syntax`,
    options: ["else 和 if 之间要加冒号", "多分支要写 elif，不是 else if", "score 未定义"],
    answer: 1,
    explain: "Python 的多分支关键字是 elif（else if 的缩写）。else if 是其他语言的写法。",
    fix: String.raw`if score >= 90:
    print("优")
elif score >= 60:   # 中间分支用 elif
    print("及格")
else:
    print("不及格")`,
  },
  {
    id: 12, sec: "2.2", title: "SyntaxError：break 只能在循环里",
    traceback: String.raw`Traceback (most recent call last):
  File "main.py", line 3, in <module>
    break
SyntaxError: 'break' outside loop`,
    options: ["break 拼写错误", "break 写在了 if 里，但 if 不是循环", "break 后面要加分号"],
    answer: 1,
    explain: "break/continue 只对 for/while 循环有效。if 只是分支，包不住 break；想提前结束函数用 return。",
    fix: String.raw`while True:
    cmd = input("输入 q 退出：")
    if cmd == "q":
        break       # break 在循环内部才合法
    print("执行：", cmd)`,
  },
  {
    id: 13, sec: "2.3", title: "TypeError：整数不能直接 for",
    traceback: String.raw`Traceback (most recent call last):
  File "main.py", line 1, in <module>
    for i in 10:
TypeError: 'int' object is not iterable`,
    options: ["for 后面缺冒号", "i 这个名字不合法", "要循环 10 次得用 range(10)，数字本身不可迭代"],
    answer: 2,
    explain: "for 遍历的是可迭代对象（列表、字符串、range……）。想数 0 到 9，用 range(10)。",
    fix: String.raw`for i in range(10):   # 0 到 9，共 10 次
    print(i)`,
  },
  {
    id: 14, sec: "2.4", title: "SyntaxError：case 后面不是判断式",
    traceback: String.raw`Traceback (most recent call last):
  File "main.py", line 3, in <module>
    case score >= 90:
         ^^^^^^^^^
SyntaxError: invalid syntax`,
    options: ["match 语句版本太低", "case 跟的是模式（值/结构），范围判断要用 if 守卫", "score 不能用在 case 里"],
    answer: 1,
    explain: "case 后面写的是“长什么样”的模式，不是比较式。要加条件，用 if 守卫：case s if s >= 90。",
    fix: String.raw`match score:
    case s if s >= 90:   # 守卫：模式匹配后再加条件
        print("优")
    case _:
        print("其他")    # 范围判断多的场景，用 if/elif 更直观`,
  },
  /* ---------- 第三层 · 数据结构 ---------- */
  {
    id: 15, sec: "3.1", title: "IndexError：下标越界",
    traceback: String.raw`Traceback (most recent call last):
  File "main.py", line 2, in <module>
    print(nums[3])
IndexError: list index out of range`,
    options: ["列表最多存 3 个元素", "nums 不是列表", "下标从 0 开始，3 个元素最大下标是 2"],
    answer: 2,
    explain: "下标从 0 数起：长度为 3 的列表，合法下标是 0、1、2（负数 -1 是最后一个）。拿不准先 len()。",
    fix: String.raw`nums = [10, 20, 30]
print(nums[2])     # 最后一个：30
print(nums[-1])    # 负数下标更稳妥：也是 30`,
  },
  {
    id: 16, sec: "3.2", title: "TypeError：元组不能改",
    traceback: String.raw`Traceback (most recent call last):
  File "main.py", line 2, in <module>
    point[0] = 99
TypeError: 'tuple' object does not support item assignment`,
    options: ["元组是不可变的，创建后不能改元素", "下标 0 不存在", "point 应该是字典"],
    answer: 0,
    explain: "元组的设计就是“定死的数据”。需要可改就用列表；需要“基于旧元组改一下”就拼一个新元组。",
    fix: String.raw`point = (1, 2)
point = (99,) + point[1:]   # 造一个新元组：(99, 2)
print(point)`,
  },
  {
    id: 17, sec: "3.3", title: "KeyError：字典里没这个键",
    traceback: String.raw`Traceback (most recent call last):
  File "main.py", line 2, in <module>
    print(scores["小明"])
KeyError: '小明'`,
    options: ["字典不能用中文键", "键不存在，直接 [键] 取会报错", "scores 应该用列表"],
    answer: 1,
    explain: "d[键] 要求键必须存在。不确定时用 d.get(键, 默认值)，或者先 if 键 in d 判断。",
    fix: String.raw`scores = {"小红": 90}
print(scores.get("小明", 0))        # 缺键给默认值 0
if "小明" in scores:                # 或先判断
    print(scores["小明"])`,
  },
  {
    id: 18, sec: "3.4", title: "TypeError：列表不能进集合",
    traceback: String.raw`Traceback (most recent call last):
  File "main.py", line 1, in <module>
    s = {[1, 2], [3, 4]}
TypeError: unhashable type: 'list'`,
    options: ["集合元素必须可哈希（不可变），列表不行，换元组", "集合最多存 2 个元素", "中括号写错了位置"],
    answer: 0,
    explain: "集合和字典键都依赖哈希值，可变的列表/字典/集合都不能当元素。换成不可变的元组即可。",
    fix: String.raw`s = {(1, 2), (3, 4)}   # 元组可哈希，能进集合
print((1, 2) in s)   # True`,
  },
  {
    id: 19, sec: "3.5", title: "TypeError：字符串不能改字",
    traceback: String.raw`Traceback (most recent call last):
  File "main.py", line 2, in <module>
    s[0] = "A"
TypeError: 'str' object does not support item assignment`,
    options: ["字符串下标不能从 0 开始", "应该用双引号赋值", "字符串不可变，改动要生成新字符串"],
    answer: 2,
    explain: "字符串和元组一样不可变。replace()、切片拼接都会返回新串，原串不动——把结果接回去就行。",
    fix: String.raw`s = "abc"
s = "A" + s[1:]        # 拼出新串再贴回 s
print(s)               # Abc`,
  },
  {
    id: 20, sec: "3.6", title: "ValueError：切片步长不能是 0",
    traceback: String.raw`Traceback (most recent call last):
  File "main.py", line 1, in <module>
    nums = [1, 2, 3][::0]
ValueError: slice step cannot be zero`,
    options: ["切片最多写两个冒号", "步长为 0 意味着永远走不动，被禁止；倒序用 -1", "列表太短不能切片"],
    answer: 1,
    explain: "步长控制方向和间隔：1 顺取、2 隔一个、-1 倒序。0 没有意义，直接报 ValueError。",
    fix: String.raw`nums = [1, 2, 3]
print(nums[::-1])   # [3, 2, 1] 倒序
print(nums[::2])    # [1, 3] 隔一个取`,
  },
  {
    id: 21, sec: "3.7", title: "ValueError：解包个数对不上",
    traceback: String.raw`Traceback (most recent call last):
  File "main.py", line 1, in <module>
    a, b = 1, 2, 3
ValueError: too many values to unpack (expected 2)`,
    options: ["左边变量个数必须和右边值的个数一致", "数字不能解包", "应该用等号连接"],
    answer: 0,
    explain: "解包讲究一一对应。多出来的值用 *rest 收编，或者检查数据源为什么多了元素。",
    fix: String.raw`a, b, *rest = 1, 2, 3, 4   # a=1, b=2, rest=[3, 4]
first, *mid, last = 1, 2, 3, 4   # 首尾各一个，中间全归 mid`,
  },
  {
    id: 22, sec: "3.8", title: "NameError：del 之后名字就没了",
    traceback: String.raw`Traceback (most recent call last):
  File "main.py", line 3, in <module>
    print(x)
NameError: name 'x' is not defined`,
    options: ["del 删的是变量这个名字，删完再用就报未定义", "x 被回收进内存了还能用", "print 不能打印数字"],
    answer: 0,
    explain: "del x 摘掉的是“x 这张标签”。标签没了，再用这个名字就是 NameError；原对象若没人引用会被回收。",
    fix: String.raw`x = 10
print(x)      # 先用
del x         # 确认不再需要再删；删完想用得重新赋值
x = 20
print(x)`,
  },
  /* ---------- 第四层 · 函数 ---------- */
  {
    id: 23, sec: "4.1", title: "TypeError：少传了参数",
    traceback: String.raw`Traceback (most recent call last):
  File "main.py", line 4, in <module>
    print(add(1))
TypeError: add() missing 1 required positional argument: 'b'`,
    options: ["add 这个名字被占用了", "print 里不能调用函数", "定义要两个参数，调用只给了一个"],
    answer: 2,
    explain: "报错信息直接点名缺哪个参数（b）。要么调用时补全，要么定义时给默认值。",
    fix: String.raw`def add(a, b=0):    # 给 b 默认值后，add(1) 也能用
    return a + b

print(add(1, 2))    # 3
print(add(1))       # 1`,
  },
  {
    id: 24, sec: "4.2", title: "SyntaxError：默认参数排错队",
    traceback: String.raw`Traceback (most recent call last):
  File "main.py", line 1, in <module>
    def greet(name="同学", greeting):
                              ^^^^^^^^
SyntaxError: non-default argument follows default argument`,
    options: ["默认值不能用中文", "带默认值的参数后面不能再跟普通参数，顺序要调", "def 后面缺空格"],
    answer: 1,
    explain: "规则：必填参数在前，带默认值的参数在后——否则调用时按位置传参会产生歧义。",
    fix: String.raw`def greet(greeting, name="同学"):   # 必填在前，默认在后
    return f"{greeting}，{name}"

print(greet("早上好"))`,
  },
  {
    id: 25, sec: "4.3", title: "SyntaxError：关键字参数后混位置参数",
    traceback: String.raw`Traceback (most recent call last):
  File "main.py", line 4, in <module>
    f(1, b=2, 3)
              ^
SyntaxError: positional argument follows keyword argument`,
    options: ["一旦用了 名字=值，后面就都得用 名字=值", "f 的参数太多了", "数字 3 要加引号"],
    answer: 0,
    explain: "位置参数必须整体排在关键字参数前面。调乱顺序，解释器就不知道 3 该给谁。",
    fix: String.raw`def f(a, b, c):
    return a, b, c

f(1, 2, b=3)        # 位置在前，关键字在后
f(a=1, b=2, c=3)    # 或全用关键字，顺序随意`,
  },
  {
    id: 26, sec: "4.4", title: "UnboundLocalError：函数里的同名变量",
    traceback: String.raw`Traceback (most recent call last):
  File "main.py", line 3, in f
    print(count)
UnboundLocalError: cannot access local variable 'count' where it is not associated with a value`,
    options: ["count 名字太长", "print 不能打印全局变量", "函数内一旦有赋值，count 全程算局部变量，赋值前打印就报错"],
    answer: 2,
    explain: "函数里出现 count += 1，Python 就把 count 当局部变量；打印在它的赋值之前，自然“还没值”。要改全局变量需先 global 声明（更好的做法是传参+返回）。",
    fix: String.raw`count = 0

def add():
    global count    # 声明后才能改全局（能不用就不用）
    count += 1

add()
print(count)        # 1`,
  },
  {
    id: 27, sec: "4.5", title: "TypeError：lambda 参数个数不符",
    traceback: String.raw`Traceback (most recent call last):
  File "main.py", line 2, in <module>
    print(add(1, 2, 3))
TypeError: <lambda>() takes 2 positional arguments but 3 were given`,
    options: ["lambda 只能算加法", "lambda 定义了两个参数，调用给了三个", "print 不能套 lambda"],
    answer: 1,
    explain: "lambda 就是函数，参数规则和 def 一样。报错里的 <lambda>() 说明问题出在那个匿名函数。",
    fix: String.raw`add = lambda a, b: a + b
print(add(1, 2))          # 3
total = lambda *xs: sum(xs)   # 个数不固定就用 *xs
print(total(1, 2, 3))         # 6`,
  },
  {
    id: 28, sec: "4.6", title: "TypeError：老版本不支持 list[int]",
    traceback: String.raw`Traceback (most recent call last):
  File "main.py", line 1, in <module>
    def f(items: list[int]) -> int:
TypeError: 'type' object is not subscriptable`,
    options: ["注解里不能用中文", "def 不能写返回值注解", "list[int] 写法要 3.9+；3.8 环境得用 typing.List[int]"],
    answer: 2,
    explain: "内置泛型 list[int]、dict[str, int] 从 3.9 才开始支持。老代码库常见 typing.List / typing.Dict 写法，是同一件事的旧形式。",
    fix: String.raw`from typing import List   # 3.8 环境的兼容写法

def f(items: List[int]) -> int:
    return len(items)`,
  },
  {
    id: 29, sec: "4.7", title: "RecursionError：递归没有出口",
    traceback: String.raw`Traceback (most recent call last):
  File "main.py", line 2, in countdown
    return countdown(n - 1)
  [Previous line repeated 996 more times]
RecursionError: maximum recursion depth exceeded`,
    options: ["递归最多只能写 3 层", "少了终止条件，函数无限自我调用", "n 的初始值太大了"],
    answer: 1,
    explain: "递归必须有一个“不再调用自己”的出口（基准情形）。没有它，调用栈很快撞上限（默认约 1000 层）。",
    fix: String.raw`def countdown(n):
    if n <= 0:        # 基准情形：递归出口
        return
    print(n)
    countdown(n - 1)  # 每次离出口更近一步

countdown(3)`,
  },
  /* ---------- 第五层 · 异常处理 ---------- */
  {
    id: 30, sec: "5.1", title: "SyntaxError：try 后面缺搭档",
    traceback: String.raw`Traceback (most recent call last):
  File "main.py", line 4, in <module>
    print("结束")
          ^
SyntaxError: expected 'except' or 'finally' block`,
    options: ["try 块里不能写 print", "except 要写在 try 上面", "try 必须至少跟一个 except 或 finally"],
    answer: 2,
    explain: "try 不能单独出现。最常见的写法是 try + except；只关心收尾就 try + finally。",
    fix: String.raw`try:
    n = int("abc")
except ValueError:
    print("不是数字")
finally:
    print("收尾总会执行")   # 可选`,
  },
  {
    id: 31, sec: "5.2", title: "TypeError：raise 不能抛字符串",
    traceback: String.raw`Traceback (most recent call last):
  File "main.py", line 2, in <module>
    raise "余额不足"
TypeError: exceptions must derive from BaseException`,
    options: ["raise 后面要加括号", "只能抛异常对象，字符串不行；用 ValueError 等异常类", "中文不能作为报错信息"],
    answer: 1,
    explain: "raise 抛的必须是异常（BaseException 的子类实例）。想表达“值不对”用 ValueError，消息作为参数传进去。",
    fix: String.raw`balance = -1
if balance < 0:
    raise ValueError(f"余额不足：{balance}")   # 异常类 + 消息`,
  },
  {
    id: 32, sec: "5.3", title: "ValueError：int() 转不动",
    traceback: String.raw`Traceback (most recent call last):
  File "main.py", line 1, in <module>
    n = int("12.5")
ValueError: invalid literal for int() with base 10: '12.5'`,
    options: ["int() 只吃整数字符串，带小数点要先过 float()", "数字太大超出范围", "引号用错了种类"],
    answer: 0,
    explain: "int() 严格：\"12\" 行，\"12.5\" 不行。用户输入可能带小数或杂字符时，先 float() 再 int()，或者 try 接住。",
    fix: String.raw`n = int(float("12.5"))   # 12：先转浮点再取整
try:
    m = int(input("整数："))
except ValueError:
    print("请输入整数")`,
  },
  {
    id: 33, sec: "5.4", title: "TypeError：except 接了个普通类",
    traceback: String.raw`Traceback (most recent call last):
  File "main.py", line 3, in <module>
    except MyError:
TypeError: catching classes that do not inherit from BaseException is not allowed`,
    options: ["except 后面要跟异常类；自定义异常必须继承 Exception", "MyError 名字不合法", "try 块缩进错了"],
    answer: 0,
    explain: "能被 except 捕捉的必须是异常家族成员。自定义异常的写法是 class MyError(Exception)，少了继承就接不住。",
    fix: String.raw`class MyError(Exception):   # 继承 Exception
    pass

try:
    raise MyError("出错了")
except MyError as e:
    print("接住了：", e)`,
  },
  {
    id: 34, sec: "5.5", title: "AssertionError：断言没通过",
    traceback: String.raw`Traceback (most recent call last):
  File "main.py", line 1, in <module>
    assert age >= 0, "年龄不能为负"
AssertionError: 年龄不能为负`,
    options: ["assert 条件为假就抛 AssertionError，逗号后是附带消息", "年龄必须是正数", "assert 不能写中文"],
    answer: 0,
    explain: "assert 条件, 消息：条件不成立就抛错并带上消息。它用于开发期自查，正式校验用户输入要用 if + raise。",
    fix: String.raw`age = 18
assert age >= 0, "年龄不能为负"   # 通过则什么都没发生
# 注意：python -O 运行时 assert 会被整行跳过`,
  },
  {
    id: 35, sec: "5.6", title: "FileNotFoundError：文件不存在",
    traceback: String.raw`Traceback (most recent call last):
  File "main.py", line 1, in <module>
    f = open("data.txt")
FileNotFoundError: [Errno 2] No such file or directory: 'data.txt'`,
    options: ["open 的引号写错了", "txt 文件不能用 open", "文件不在那里：先检查路径，或用 try 按 EAFP 风格接住"],
    answer: 2,
    explain: "路径不对、文件名打错、工作目录不同都会触发。EAFP 做法：直接开，出错了 except 处理；或者先 Path.exists() 检查。",
    fix: String.raw`from pathlib import Path

p = Path("data.txt")
if p.exists():
    print(p.read_text(encoding="utf-8"))
else:
    print("文件不存在，使用默认配置")`,
  },
  /* ---------- 第六层 · 模块与包 ---------- */
  {
    id: 36, sec: "6.1", title: "ModuleNotFoundError：模块没安装",
    traceback: String.raw`Traceback (most recent call last):
  File "main.py", line 1, in <module>
    import requests
ModuleNotFoundError: No module named 'requests'`,
    options: ["import 拼写错误", "这个第三方库还没装进当前环境；标准库不会这样报", "requests 只能在网上用"],
    answer: 1,
    explain: "第三方库要先 pip install 才能 import。还要注意：装到了 A 环境却在 B 环境运行，也会报同样的错。",
    fix: String.raw`# 命令行先安装（注意选对虚拟环境）：
#   pip install requests
# 然后代码里再：
import requests`,
  },
  {
    id: 37, sec: "6.2", title: "NameError：__name__ 少写了下划线",
    traceback: String.raw`Traceback (most recent call last):
  File "main.py", line 1, in <module>
    if __name == "__main__":
NameError: name '__name' is not defined`,
    options: ["__name__ 前后各两个下划线，少一个就成了未定义的名字", "if 后面不能跟字符串比较", "main 要加引号"],
    answer: 0,
    explain: "__name__ 是解释器自动设置的特殊变量，左右各两个下划线。守卫写法固定：if __name__ == \"__main__\":。",
    fix: String.raw`def main():
    print("程序入口")

if __name__ == "__main__":   # 直接运行才执行；被 import 时跳过
    main()`,
  },
  {
    id: 38, sec: "6.3", title: "ImportError：相对导入用错场景",
    traceback: String.raw`Traceback (most recent call last):
  File "main.py", line 1, in <module>
    from . import utils
ImportError: attempted relative import with no known parent package`,
    options: ["utils 文件不存在", "from 后面不能跟点", "带 . 的相对导入只在包内部有效，直接运行单个文件时没有“包”可言"],
    answer: 2,
    explain: "相对导入（from . import x）是给包内模块互相引用用的。直接 python 某个文件，它不属于任何包，相对导入无从谈起。",
    fix: String.raw`# 场景：包 mypkg/ 里的模块互相引用
# mypkg/main.py 中：
from . import utils        # 包内相对导入
# 运行入口放在包外：
#   python -m mypkg.main`,
  },
  {
    id: 39, sec: "6.4", title: "JSONDecodeError：JSON 只认双引号",
    traceback: String.raw`Traceback (most recent call last):
  File "main.py", line 2, in <module>
    obj = json.loads("{'a': 1}")
json.decoder.JSONDecodeError: Expecting property name enclosed in double quotes: line 1 column 2 (char 1)`,
    options: ["json.loads 只能读文件", "JSON 标准要求双引号，单引号是 Python 写法不是 JSON", "冒号后面缺空格"],
    answer: 1,
    explain: "JSON 是独立格式：键必须双引号、没有单引号、没有尾随逗号、布尔是 true/false。Python 字面量长得像但不是 JSON。",
    fix: String.raw`import json

obj = json.loads('{"a": 1}')      # 双引号才合法
print(obj["a"])
s = json.dumps(obj, ensure_ascii=False)  # Python 对象 → JSON 字符串`,
  },
  {
    id: 40, sec: "6.5", title: "SyntaxError：__future__ 没放文件头",
    traceback: String.raw`Traceback (most recent call last):
  File "main.py", line 3, in <module>
    from __future__ import annotations
SyntaxError: from __future__ imports must occur at the beginning of the file`,
    options: ["annotations 这个名字不存在", "一行只能写一个 import", "__future__ 导入必须是文件最前面的语句（注释和文档字符串除外）"],
    answer: 2,
    explain: "__future__ 会改变解释器对整份文件的解析方式，所以必须放在所有普通代码之前。",
    fix: String.raw`"""模块说明。"""
from __future__ import annotations   # 紧跟文档字符串之后

import json                          # 其他 import 排在后面`,
  },
  /* ---------- 第八层 · 文件读写 ---------- */
  {
    id: 41, sec: "8.1", title: "UnicodeDecodeError：编码对不上",
    traceback: String.raw`Traceback (most recent call last):
  File "main.py", line 2, in <module>
    text = f.read()
UnicodeDecodeError: 'utf-8' codec can't decode byte 0xd6 in position 0: invalid continuation byte`,
    options: ["文件是空的", "read() 后面缺参数", "文件实际编码（如 GBK）和你声明的 utf-8 不一致"],
    answer: 2,
    explain: "Windows 中文系统很多老文件是 GBK 编码。读文件显式指定 encoding，写文件统一用 utf-8，能避开大多数乱码和报错。",
    fix: String.raw`with open("笔记.txt", encoding="gbk") as f:   # 按文件真实编码打开
    text = f.read()
# 自己写文件时统一 utf-8：
with open("新文件.txt", "w", encoding="utf-8") as f:
    f.write(text)`,
  },
  {
    id: 42, sec: "8.2", title: "TypeError：write_text 只收字符串",
    traceback: String.raw`Traceback (most recent call last):
  File "main.py", line 2, in <module>
    p.write_text(123)
TypeError: data must be str, not int`,
    options: ["write_text 写的是文本，数字要先 str() 转换", "路径不存在", "123 太小了"],
    answer: 0,
    explain: "write_text / write 处理的是文本。写数字、列表等内容前先转成字符串；结构化数据用 json.dumps。",
    fix: String.raw`from pathlib import Path

p = Path("结果.txt")
p.write_text(str(123), encoding="utf-8")        # 数字先转字符串
p.write_text(f"平均分：{92.5}", encoding="utf-8")  # f-string 更常用`,
  },
  {
    id: 43, sec: "8.3", title: "ValueError：文件已关闭还在读",
    traceback: String.raw`Traceback (most recent call last):
  File "main.py", line 4, in <module>
    print(f.read())
ValueError: I/O operation on closed file.`,
    options: ["with 块结束后文件就关了，读写要在缩进块内做完", "read() 只能调用一次", "文件被别的程序占用"],
    answer: 0,
    explain: "with 的价值就是自动关文件：缩进块一退出，文件立即关闭。想在块外用内容，块内先读进变量。",
    fix: String.raw`with open("笔记.txt", encoding="utf-8") as f:
    text = f.read()      # 块内读完，存进变量
print(text)              # 块外随便用变量，文件已安全关闭`,
  },
  {
    id: 44, sec: "8.4", title: "PermissionError：把文件夹当文件打开",
    traceback: String.raw`Traceback (most recent call last):
  File "main.py", line 1, in <module>
    f = open("downloads")
PermissionError: [Errno 13] Permission denied: 'downloads'`,
    options: ["open 只能打开文件；传入文件夹路径会被拒绝", "文件名不能有英文", "需要先 import os"],
    answer: 0,
    explain: "open() 的对象必须是文件。路径指向目录时 Windows 报 PermissionError，macOS/Linux 报 IsADirectoryError——处理前先判断类型。",
    fix: String.raw`from pathlib import Path

p = Path("downloads")
if p.is_dir():
    for child in p.iterdir():   # 遍历目录内容
        print(child.name)
elif p.is_file():
    print(p.read_text(encoding="utf-8"))`,
  },
  /* ---------- 扩编：第 7、9 层 ---------- */
  {
    id: 45, sec: "7.1", title: "IndentationError：class 后面忘了缩进",
    traceback: String.raw`  File "main.py", line 2
    d = Dog()
    ^
IndentationError: expected an indented block after class definition on line 1`,
    options: ["类名 Dog 取得不合法", "class 后的冒号宣告一个缩进块，类体至少要缩进写一行（可写 pass）", "d = Dog() 少写了 new 关键字"],
    answer: 1,
    explain: "class Dog: 以冒号收尾，下一行必须向内缩进作为类体；顶格写 d = Dog()，解释器就认为类体是空的——Python 不允许空块。暂时没内容可写就缩进写个 pass。",
    fix: String.raw`class Dog:
    pass            # 类体暂没东西可写就写 pass

d = Dog()
print(type(d))`,
  },
  {
    id: 46, sec: "7.2", title: "TypeError：__init__ 的参数没给够",
    traceback: String.raw`Traceback (most recent call last):
  File "main.py", line 6, in <module>
    d = Dog("旺财")
TypeError: Dog.__init__() missing 1 required positional argument: 'age'`,
    options: ["self 也要手动传一个对象进去", "「旺财」应该用单引号包", "只给了 name：__init__ 还要一个 age（self 不用传）"],
    answer: 2,
    explain: "实例化时传的参数对应 __init__ 里 self 之后的那几位；self 由 Python 自动塞。这里 __init__(self, name, age) 要两个值，调用只给了一个。",
    fix: String.raw`class Dog:
    def __init__(self, name, age):
        self.name = name
        self.age = age

d = Dog("旺财", 3)   # self 不用传，name 和 age 给齐
print(d.name, d.age)`,
  },
  {
    id: 47, sec: "7.3", title: "TypeError：方法忘了写 self",
    traceback: String.raw`Traceback (most recent call last):
  File "main.py", line 6, in <module>
    d.bark()
TypeError: Dog.bark() takes 0 positional arguments but 1 was given`,
    options: ["bark 定义时没写 self，Python 自动传入的对象没处安放", "return 的字符串不合法", "d.bark() 必须写成 bark(d)"],
    answer: 0,
    explain: "d.bark() 是 Dog.bark(d) 的语法糖：Python 会把 d 塞进第一个参数。定义时一个参数都没收，凭空多出来的这个对象就把调用撑爆了。给方法加上 self 参数。",
    fix: String.raw`class Dog:
    def bark(self):        # 第一个参数固定留给 self
        return "汪汪！"

d = Dog()
print(d.bark())`,
  },
  {
    id: 48, sec: "7.4", title: "NameError：方法里裸写类属性名",
    traceback: String.raw`Traceback (most recent call last):
  File "main.py", line 8, in <module>
    print(d.info())
  File "main.py", line 5, in info
    return f"物种：{species}"
NameError: name 'species' is not defined. Did you mean: 'self.species'?`,
    options: ["f-string 里不能出现中文", "方法里读类属性要走 self.species（或 Dog.species），裸写名字找不到", "类属性必须先 print 才能用"],
    answer: 1,
    explain: "方法里找名字只看局部变量和全局变量，类属性不住在那两处——它挂在类上，读它要从对象或类名进门：self.species。3.13 的解释器已经直接把答案提示给你了（Did you mean）。",
    fix: String.raw`class Dog:
    species = "犬科"

    def info(self):
        return f"物种：{self.species}"   # 走 self（或 Dog.species）进门

d = Dog()
print(d.info())`,
  },
  {
    id: 49, sec: "7.5", title: "AttributeError：子类忘了调 super().__init__()",
    traceback: String.raw`Traceback (most recent call last):
  File "main.py", line 10, in <module>
    print(d.name)
AttributeError: 'Dog' object has no attribute 'name'`,
    options: ["name 是保留字不能当属性", "父类的属性不能被子类继承", "子类覆盖了 __init__ 又没调 super().__init__(name)，父类贴 self.name 的代码没机会跑"],
    answer: 2,
    explain: "Dog 自己写了 __init__，就把 Animal 的顶掉了；Animal.__init__ 里 self.name = name 这行根本没执行，对象上自然没有 name。子类 __init__ 第一行先 super().__init__(name)，把父类那份初始化补上。",
    fix: String.raw`class Animal:
    def __init__(self, name):
        self.name = name

class Dog(Animal):
    def __init__(self, name, color):
        super().__init__(name)   # 先让父类贴好 self.name
        self.color = color

d = Dog("旺财", "黄")
print(d.name, d.color)`,
  },
  {
    id: 50, sec: "7.6", title: "TypeError：没实现 __len__ 就 len()",
    traceback: String.raw`Traceback (most recent call last):
  File "main.py", line 6, in <module>
    print(len(v))
TypeError: object of type 'Vector' has no len()`,
    options: ["len() 只认实现了 __len__ 特殊方法的对象，Vector 没实现", "len() 不能和 print 连用", "Vector 是空对象所以没有长度"],
    answer: 0,
    explain: "len(对象) 背后是调 对象.__len__()。没定义这个双下划线方法，Python 就不知道怎么量它。在类里补一个 __len__，返回你认为合理的长度即可。",
    fix: String.raw`class Vector:
    def __init__(self, x, y):
        self.x, self.y = x, y
    def __len__(self):       # 实现协议，len() 就认识它了
        return 2

v = Vector(3, 4)
print(len(v))`,
  },
  {
    id: 51, sec: "7.7", title: "AttributeError：只读 property 被赋值",
    traceback: String.raw`Traceback (most recent call last):
  File "main.py", line 10, in <module>
    p.age = 20
AttributeError: property 'age' of 'Person' object has no setter`,
    options: ["@property 会把属性永久锁死", "只写了 @property 没写 @age.setter，这个属性是只读的", "p.age = 20 应该写成 p.age(20)"],
    answer: 1,
    explain: "@property 只接管「读」；要接管「写」，得再用 @age.setter 装饰一个同名方法。只读属性被赋值时就报这个错——想让它能改，把 setter 补上。",
    fix: String.raw`class Person:
    def __init__(self, age):
        self._age = age

    @property
    def age(self):
        return self._age

    @age.setter
    def age(self, value):    # 接管「写」，还能顺手校验
        if value < 0:
            raise ValueError("年龄不能为负")
        self._age = value

p = Person(18)
p.age = 20
print(p.age)`,
  },
  {
    id: 52, sec: "7.8", title: "ValueError：raise 抛出的校验没人接",
    traceback: String.raw`Traceback (most recent call last):
  File "main.py", line 12, in <module>
    acc.withdraw(999)
  File "main.py", line 8, in withdraw
    raise ValueError("余额不足")
ValueError: 余额不足`,
    options: ["balance 的类型写错了", "withdraw 这个名字不合法", "方法里的 raise 生效了：取得比余额多被拦住，调用方要用 try 接住"],
    answer: 2,
    explain: "这不是代码写错，是账户类故意抛的：非法操作被 raise 拦在门外，对象不会进入坏状态。看调用链——main.py 第 12 行调 withdraw，第 8 行抛出。调用方用 try/except ValueError 接住，给用户一个友好提示。",
    fix: String.raw`class Account:
    def __init__(self, owner, balance=0):
        self.owner = owner
        self.balance = balance

    def withdraw(self, amount):
        if amount > self.balance:
            raise ValueError("余额不足")
        self.balance -= amount

acc = Account("小明", 100)
try:
    acc.withdraw(999)
except ValueError as e:
    print("拦截：", e)       # 接住校验，程序不崩`,
  },
  {
    id: 53, sec: "9.1", title: "UnicodeDecodeError：拿 gbk 解 utf-8 的字节",
    traceback: String.raw`Traceback (most recent call last):
  File "main.py", line 2, in <module>
    text = data.decode("gbk")
UnicodeDecodeError: 'gbk' codec can't decode byte 0xa0 in position 2: incomplete multibyte sequence`,
    options: ["编码和解码用了两种格式：utf-8 编的字节必须还用 utf-8 解", "gbk 不支持中文", "decode 的参数应该写 b 开头的字节"],
    answer: 0,
    explain: "encode 是按规则把文字打成字节，decode 得按同一套规则读回来。「你」用 utf-8 编成 3 个字节，拿 gbk 的双字节读法去读，读到最后一个字节落了单，就报这个错。两边统一用 utf-8。",
    fix: String.raw`data = "你".encode("utf-8")
text = data.decode("utf-8")   # 编码用什么格式，解码就用什么格式
print(text)`,
  },
  {
    id: 54, sec: "9.2", title: "TypeError：bytes 不允许按下标改",
    traceback: String.raw`Traceback (most recent call last):
  File "main.py", line 2, in <module>
    b[0] = 97
TypeError: 'bytes' object does not support item assignment`,
    options: ["97 不是合法的字节值", "bytes 不可变，按下标改不行；就地改字节要用 bytearray", "下标应该从 1 开始数"],
    answer: 1,
    explain: "bytes 造出来就一个字都动不了，这是它的设计。想按下标改，先 bytearray(b) 变成可变版（赋的值是整数，97 就是 a），改完再 bytes(...) 冻回去。",
    fix: String.raw`b = b"ABC"
ba = bytearray(b)   # 先变可变版
ba[0] = 97          # 赋的是整数：97 就是 a
b = bytes(ba)       # 改完冻回 bytes
print(b)`,
  },
  {
    id: 55, sec: "9.3", title: "TypeError：二进制写入只收字节",
    traceback: String.raw`Traceback (most recent call last):
  File "main.py", line 3, in <module>
    buf.write("你好")
TypeError: a bytes-like object is required, not 'str'`,
    options: ["BytesIO 不能装中文", "直接给字符串加 b 前缀就能写中文", "二进制写入只收 bytes：先 .encode(\"utf-8\") 编码再写"],
    answer: 2,
    explain: "wb 模式和 BytesIO 的世界只认字节，str 得过 encode 这座桥才能进去。注意也别写成 b\"你好\"——b 前缀字面量只能装 ASCII 字符，中文必须先 encode。",
    fix: String.raw`import io

buf = io.BytesIO()
buf.write("你好".encode("utf-8"))   # 先编码成 bytes 再写
buf.seek(0)
print(buf.read())`,
  },
  {
    id: 56, sec: "9.4", title: "struct.error：解包格式与打包不一致",
    traceback: String.raw`Traceback (most recent call last):
  File "main.py", line 3, in <module>
    print(struct.unpack(">ii", packed))
struct.error: unpack requires a buffer of 8 bytes`,
    options: ["打包用 \">ih\"（6 字节），解包写 \">ii\"（8 字节）——格式串必须完全一致", "1000 太大装不下", "struct 不能处理整数"],
    answer: 0,
    explain: "unpack 按自己的格式串算需要多少字节：\">ii\" 要 8 字节，可 packed 只有 6 字节，直接报错。就算长度侥幸对上，格式不同解出来的也是垃圾数据——解包格式串必须与打包完全一致。",
    fix: String.raw`import struct

packed = struct.pack(">ih", 1000, 2)
print(struct.unpack(">ih", packed))   # 解包格式与打包完全一致`,
  },
  /* ---------- 扩编：第 11、12 层 ---------- */
  {
    id: 57, sec: "11.1", title: "TypeError：圆括号推导式不是元组",
    traceback: String.raw`Traceback (most recent call last):
  File "main.py", line 2, in <module>
    print(t[0])
          ~^^^
TypeError: 'generator' object is not subscriptable`,
    options: ["元组本身没有下标", "(expr for ...) 是生成器表达式，不是元组，不能用下标取元素", "range(3) 生成的数字太小"],
    answer: 1,
    explain: "圆括号推导式造出来的是生成器：惰性、一次性、不支持下标。想要元组就显式用 tuple() 包一层，别指望圆括号。",
    fix: String.raw`t = tuple(x * x for x in range(3))   # 圆括号是生成器；要元组就用 tuple() 包一层
print(t[0])   # 0`,
  },
  {
    id: 58, sec: "11.2", title: "SyntaxError：if-else 写错了位置",
    traceback: String.raw`  File "main.py", line 1
    print([a for a in range(4) if a % 2 == 0 else "奇"])
                                             ^^^^
SyntaxError: invalid syntax`,
    options: ["else 后面不允许出现中文", "推导式里根本不能写 else", "末尾的 if 是过滤器，不能接 else；if-else 三元要写到 for 前面"],
    answer: 2,
    explain: "if 在末尾 = 过滤（不满足就丢弃），它不能带 else；想给每个元素二选一换个模样，要把「x if 条件 else y」整个挪到 for 前面当三元表达式。",
    fix: String.raw`print(["偶" if a % 2 == 0 else "奇" for a in range(4)])   # if-else 在最前 = 三元表达式：每个元素二选一`,
  },
  {
    id: 59, sec: "11.3", title: "TypeError：列表不能直接 next",
    traceback: String.raw`Traceback (most recent call last):
  File "main.py", line 2, in <module>
    print(next(nums))
          ~~~~^^^^^^
TypeError: 'list' object is not an iterator`,
    options: ["列表是可迭代但不是迭代器，得先用 iter() 包一层", "nums 是空列表", "next() 只能用在数字上"],
    answer: 0,
    explain: "能 for 的（可迭代）不等于能 next 的（迭代器）。列表只有 __iter__ 没有 __next__，先 iter(nums) 造出迭代器，next 才认。",
    fix: String.raw`nums = [1, 2, 3]
it = iter(nums)      # 列表得先 iter() 包一层才是迭代器
print(next(it))      # 1`,
  },
  {
    id: 60, sec: "11.4", title: "SyntaxError：yield 写在函数外面",
    traceback: String.raw`  File "main.py", line 2
    yield x
    ^^^^^^^
SyntaxError: 'yield' outside function`,
    options: ["x 必须先转成列表才能 yield", "yield 只能写在函数体内——函数里出现 yield 才成为生成器函数", "yield 拼写错了，应为 yeild"],
    answer: 1,
    explain: "yield 是生成器函数的专属关键字，写在模块顶层没有「函数体」可定格，解释器直接拒绝。想造生成器，先把逻辑收进 def 里。",
    fix: String.raw`def gen():
    x = 10
    yield x          # yield 必须在函数里：函数里出现 yield 就成了生成器函数

print(next(gen()))   # 10`,
  },
  {
    id: 61, sec: "11.5", title: "TypeError：生成器没有长度",
    traceback: String.raw`Traceback (most recent call last):
  File "main.py", line 2, in <module>
    print(len(gen))
          ~~~^^^^^
TypeError: object of type 'generator' has no len()`,
    options: ["len() 不能写在 print() 里面", "range(5) 的 5 太小，len 量不出来", "生成器惰性求值，一个值都还没算，根本不知道总长"],
    answer: 2,
    explain: "惰性意味着「要一个才算一个」，没算完之前谁也不知道总数，所以生成器没有 len。真想知道长度，先 list() 物化——代价是这个生成器随之耗尽。",
    fix: String.raw`gen = (x * x for x in range(5))
print(len(list(gen)))   # 5；物化成列表再量（量完这个生成器就耗尽了）`,
  },
  {
    id: 62, sec: "11.6", title: "TypeError：无限迭代器不能用下标",
    traceback: String.raw`Traceback (most recent call last):
  File "main.py", line 2, in <module>
    print(it.count(10, 2)[0])
          ~~~~~~~~~~~~~~~^^^
TypeError: 'itertools.count' object is not subscriptable`,
    options: ["count 是无限的惰性迭代器，不支持下标，要用 islice 截断", "count 的步长不能写 2", "itertools 不能起别名 it"],
    answer: 0,
    explain: "itertools 全家返回的都是惰性迭代器：能 next、能 for，但没有下标。想取前几项，用 islice 这把「惰性切刀」截一段再 list。",
    fix: String.raw`import itertools as it
print(list(it.islice(it.count(10, 2), 4)))   # [10, 12, 14, 16]：islice 是驯服无限序列的缰绳`,
  },
  {
    id: 63, sec: "12.1", title: "TypeError：把字符串当函数调用",
    traceback: String.raw`Traceback (most recent call last):
  File "main.py", line 5, in <module>
    print(f())
          ~^^
TypeError: 'str' object is not callable`,
    options: ["Python 不允许把函数赋给变量", "f = hello() 把执行结果（字符串）赋给了 f，f 根本不是函数", "print 里面不能调用函数"],
    answer: 1,
    explain: "不加括号拿到函数本身，加了括号就是执行。f = hello() 存的是返回值「你好」，再对字符串加括号自然报「不可调用」。传函数时千万别手痒加括号。",
    fix: String.raw`def hello():
    return "你好"

f = hello      # 不加括号：f 和 hello 指向同一个函数对象
print(f())     # 你好`,
  },
  {
    id: 64, sec: "12.2", title: "TypeError：装饰器忘了 return wrapper",
    traceback: String.raw`Traceback (most recent call last):
  File "main.py", line 9, in <module>
    print(hello())
          ~~~~~^^
TypeError: 'NoneType' object is not callable`,
    options: ["print 不能打印被装饰的函数", "感叹号是中文标点所以报错", "loud 没写 return wrapper，@loud 之后 hello 这个名字指向了 None"],
    answer: 2,
    explain: "@loud 等价于 hello = loud(hello)。loud 没有 return，默认返回 None，hello 就成了 None，再调用就是「NoneType 不可调用」。装饰器的职责是「收函数、返回新函数」，新函数一定要交回去。",
    fix: String.raw`def loud(func):
    def wrapper():
        return func() + "！"
    return wrapper   # 关键一行：把新函数交回去

@loud
def hello():
    return "你好"

print(hello())   # 你好！`,
  },
  {
    id: 65, sec: "12.3", title: "TypeError：wrapper 接不住原函数的参数",
    traceback: String.raw`Traceback (most recent call last):
  File "main.py", line 12, in <module>
    print(add(2, 3))
          ~~~^^^^^^
TypeError: trace.<locals>.wrapper() takes 0 positional arguments but 2 were given`,
    options: ["wrapper 写成空参数列表，接不住 add 的两个参数；要用 *args, **kwargs 通吃", "add 函数不允许有两个参数", "functools 必须在装饰器内部导入"],
    answer: 0,
    explain: "装饰后调用 add(2, 3)，实际执行的是 wrapper()——它一个参数都不收，当然炸。通用装饰器的 wrapper 一律写 (*args, **kwargs)，原样转交原函数。",
    fix: String.raw`import functools

def trace(func):
    @functools.wraps(func)
    def wrapper(*args, **kwargs):   # 接住任意参数，原样转交
        return func(*args, **kwargs)
    return wrapper

@trace
def add(a, b):
    return a + b

print(add(2, 3))   # 5`,
  },
  {
    id: 66, sec: "12.4", title: "TypeError：带参装饰器少套了一层",
    traceback: String.raw`Traceback (most recent call last):
  File "main.py", line 9, in <module>
    @repeat(3)
     ~~~~~~^^^
  File "main.py", line 6, in wrapper
    func(*args, **kwargs)
TypeError: 'int' object is not callable`,
    options: ["3 是整数，应该加引号写成 \"3\"", "repeat 只写了两层，@repeat(3) 会把 3 当成被装饰函数；装饰器要带参数就得再套一层", "@ 后面不允许带括号"],
    answer: 1,
    explain: "@repeat(3) 会先调用 repeat(3) 拿真装饰器。两层的 repeat 把 3 直接当成 func 收下，后来 func(...) 就是 3(...)，报「int 不可调用」。记住套路：参数层 → 装饰层 → 包装层，三层套娃。",
    fix: String.raw`import functools

def repeat(times):              # 第一层：收装饰器自己的参数
    def decorator(func):        # 第二层：收被装饰的函数
        @functools.wraps(func)
        def wrapper(*args, **kwargs):   # 第三层：真正干活
            for _ in range(times):
                func(*args, **kwargs)
        return wrapper
    return decorator

@repeat(3)
def hi(name):
    print("hi", name)

hi("小明")`,
  },
  {
    id: 67, sec: "12.5", title: "TypeError：普通生成器不能直接 with",
    traceback: String.raw`Traceback (most recent call last):
  File "main.py", line 6, in <module>
    with banner() as v:
         ~~~~~~^^
TypeError: 'generator' object does not support the context manager protocol`,
    options: ["with 后面不能写 as 变量", "banner 函数里不允许出现 yield", "少了 @contextmanager：普通生成器没有 __enter__/__exit__，不算上下文管理器"],
    answer: 2,
    explain: "with 只认实现了 __enter__/__exit__ 的对象。生成器函数写的「yield 前进入、yield 后收尾」那套逻辑，要靠 @contextmanager 这座桥升级成上下文管理器才行。",
    fix: String.raw`from contextlib import contextmanager

@contextmanager      # 关键一行：把生成器函数升级成上下文管理器
def banner():
    print("—— 开始 ——")
    yield "内部变量"
    print("—— 结束 ——")

with banner() as v:
    print("使用中，", v)`,
  },
  {
    id: 68, sec: "12.6", title: "ZeroDivisionError：suppress 只吞点名的异常",
    traceback: String.raw`Traceback (most recent call last):
  File "main.py", line 4, in <module>
    print(1 / 0)
          ~~^~~
ZeroDivisionError: division by zero`,
    options: ["suppress(FileNotFoundError) 只吞 FileNotFoundError，ZeroDivisionError 不在名单上，照常抛出", "suppress 会吞掉块内所有异常", "在 suppress 里 1 / 0 会悄悄变成 0"],
    answer: 0,
    explain: "suppress 是「指谁吞谁」：名单外的异常一律照常抛。除零错误想安静跳过，就得把 ZeroDivisionError 写进参数里——别把它当成万能灭火器。",
    fix: String.raw`from contextlib import suppress

with suppress(ZeroDivisionError):   # 吞谁就要点名谁
    print(1 / 0)
print("程序没崩")`,
  },
  /* ---------- 扩编：第 13、14 层 ---------- */
  {
    id: 69, sec: "13.1", title: "TypeError：注解标了 int 却塞字符串",
    traceback: String.raw`Traceback (most recent call last):
  File "main.py", line 2, in <module>
    print(age + 1)
TypeError: can only concatenate str (not "int") to str`,
    options: ["int 类型不能做加法", "注解只是说明书，解释器不检查——age 里其实是字符串，+ 1 才炸", "变量注解必须写在赋值之后"],
    answer: 1,
    explain: "再说一遍：注解不影响运行。解释器根本不检查 age 是不是 int，它只认值的真实类型——「abc」是 str，str + int 就报这个错。想让注解当真，得靠 mypy 这类静态检查器在运行前挑错。",
    fix: String.raw`age: int = 18        # 值要和注解对得上——注解不检查，你自己负责
print(age + 1)`,
  },
  {
    id: 70, sec: "13.2", title: "TypeError：-> int 不会替你 return",
    traceback: String.raw`Traceback (most recent call last):
  File "main.py", line 4, in <module>
    total = add(1, 2) + 10
TypeError: unsupported operand type(s) for +: 'NoneType' and 'int'`,
    options: ["参数注解 a: int 写错了位置", "10 不能和函数结果相加", "-> int 只是返回值注解，不会自动返回值——函数没写 return，add 的结果是 None"],
    answer: 2,
    explain: "-> int 只是你对读者的承诺「我会返回 int」，解释器不检查、更不会替你 return。函数没写 return 就默认返回 None，None + 10 当然报 TypeError。把函数体改成 return a + b 即可。",
    fix: String.raw`def add(a: int, b: int) -> int:
    return a + b        # 注解只是承诺，return 才把值交出去

total = add(1, 2) + 10
print(total)`,
  },
  {
    id: 71, sec: "13.3", title: "TypeError：isinstance 查不了 list[int]",
    traceback: String.raw`Traceback (most recent call last):
  File "main.py", line 2, in <module>
    print(isinstance(data, list[int]))
TypeError: isinstance() argument 2 cannot be a parameterized generic`,
    options: ["isinstance 不能用于列表", "运行时只查外壳：第二个参数不能写 list[int] 这种参数化泛型", "data 里混了别的类型"],
    answer: 1,
    explain: "运行时检查只看外壳：isinstance(data, list) 完全合法；但 list[int] 是参数化泛型，解释器拒绝在运行时检查元素类型，直接 TypeError。「元素是不是 int」这种活，交给 mypy / pyright 在运行前静态查。",
    fix: String.raw`data = [1, 2]
print(isinstance(data, list))   # 运行时只查外壳；元素类型交给静态检查器`,
  },
  {
    id: 72, sec: "13.4", title: "NameError：List 没有导入",
    traceback: String.raw`Traceback (most recent call last):
  File "main.py", line 1, in <module>
    def first(items: List[int]) -> int:
                     ^^^^
NameError: name 'List' is not defined. Did you mean: 'list'?`,
    options: ["注解里不能写中括号", "函数定义时注解就会被求值：List 住在 typing 里，没 import 直接 NameError", "参数名 items 和类型冲突"],
    answer: 1,
    explain: "函数定义那一刻，注解表达式就会被求值（13.1 说过注解真实存在于函数上）。List 住在 typing 模块里，没导入就引用，解释器找不到这个名字。3.9+ 最省事的写法是直接用内置 list[int]，完全不用导入。",
    fix: String.raw`def first(items: list[int]) -> int:   # 3.9+ 用内置泛型，免导入
    return items[0]

# 3.8 项目则先 from typing import List，再标 List[int]`,
  },
  {
    id: 73, sec: "13.5", title: "ValueError：dataclass 拒绝可变默认值",
    traceback: String.raw`Traceback (most recent call last):
  File "main.py", line 3, in <module>
    @dataclass
     ^^^^^^^^^
ValueError: mutable default <class 'list'> for field tags is not allowed: use default_factory`,
    options: ["@dataclass 不能装饰带注解的类", "list 类型不能作为字段", "可变默认值会让所有实例共享同一个列表，dataclass 拒绝 = []，必须 field(default_factory=list)"],
    answer: 2,
    explain: "这是 dataclass 的安全护栏：tags: list = [] 会让所有 User 实例共享同一个列表（经典的可变默认值坑），所以它在定义类的时候就直接拒绝。改成 field(default_factory=list)，每次建实例都新开一个列表。",
    fix: String.raw`from dataclasses import dataclass, field

@dataclass
class User:
    name: str
    tags: list = field(default_factory=list)   # 可变默认值必须走 default_factory`,
  },
  {
    id: 74, sec: "14.1", title: "TypeError：协程对象不能当数字用",
    traceback: String.raw`Traceback (most recent call last):
  File "main.py", line 8, in <module>
    print(n + 1)
TypeError: unsupported operand type(s) for +: 'coroutine' and 'int'`,
    options: ["asyncio.sleep 的秒数太小", "协程不能返回整数", "调用 async 函数只得到协程对象、函数体一行没跑——n 是 coroutine 不是 42"],
    answer: 2,
    explain: "async def 被调用时函数体一行都没执行，只造出一个协程对象——所以 n 不是 42，是 coroutine。正确姿势：在另一个 async 函数里 n = await get_number()，顶层入口交给 asyncio.run。这条 TypeError 之后，解释器通常还会补一条 was never awaited 的警告提醒你。",
    fix: String.raw`import asyncio

async def get_number():
    await asyncio.sleep(0.01)
    return 42

async def main():
    n = await get_number()   # await 才等它跑完、取回 42
    print(n + 1)

asyncio.run(main())`,
  },
  {
    id: 75, sec: "14.2", title: "SyntaxError：顶层不能写 await",
    traceback: String.raw`  File "main.py", line 6
    await say()
    ^^^^^^^^^^^
SyntaxError: 'await' outside function`,
    options: ["say 前面不该写 async", "await 只能写在 async def 里面，顶层入口要交给 asyncio.run", "return 后面的字符串不能有中文"],
    answer: 1,
    explain: "await 是协程内部的等待语法，写在模块顶层等于「在同步代码里等异步」，解释器直接 SyntaxError。顶层想做入口：定义一个 async def main() 在里面 await，再交给 asyncio.run(main())。",
    fix: String.raw`import asyncio

async def say():
    return "协程跑完了"

async def main():
    r = await say()      # await 只能写在 async def 里
    print(r)

asyncio.run(main())      # 顶层入口交给 asyncio.run`,
  },
  {
    id: 76, sec: "14.3", title: "RuntimeError：asyncio.run 套 asyncio.run",
    traceback: String.raw`Traceback (most recent call last):
  File "main.py", line 8, in main
    r = asyncio.run(fetch("A"))
RuntimeError: asyncio.run() cannot be called from a running event loop`,
    options: ["asyncio.run 是总入口，只能调一次——事件循环已经在跑，协程里再开就被拒绝", "fetch 的睡眠时间太短", "main 里不允许出现 print"],
    answer: 0,
    explain: "asyncio.run 的职责是启动事件循环当总入口，一个程序只能有一处。main 跑起来时循环已经在转了，里面再调 asyncio.run 等于入口套入口，RuntimeError 直接拒绝。协程里要拿别的协程的结果，直接 await 它；要并发就用 asyncio.gather。",
    fix: String.raw`import asyncio

async def fetch(name):
    await asyncio.sleep(0.01)
    return name

async def main():
    r = await fetch("A")   # 循环已经在跑，直接 await
    print(r)

asyncio.run(main())        # 入口只此一处`,
  },
  {
    id: 77, sec: "14.4", title: "TypeError：async for 不吃普通列表",
    traceback: String.raw`Traceback (most recent call last):
  File "main.py", line 4, in main
    async for x in [1, 2, 3]:
                   ^^^^^^^^^
TypeError: 'async for' requires an object with __aiter__ method, got list`,
    options: ["列表里不能放整数", "async for 不能和 print 搭配", "async for 只收带 __aiter__ 的异步迭代器；普通列表现成有值，用普通 for"],
    answer: 2,
    explain: "async for 是为「每取一条都可能要等网络」的异步迭代器准备的，它要求对象实现 __aiter__ / __anext__。普通列表的元素现成就在内存里，不需要等，直接用普通 for；反过来，异步库给的翻页对象也别用普通 for 硬迭代。",
    fix: String.raw`import asyncio

async def main():
    for x in [1, 2, 3]:   # 现成数据用普通 for；async for 留给异步迭代器
        print(x)

asyncio.run(main())`,
  },
  {
    id: 78, sec: "14.5", title: "TypeError：await 了阻塞的 time.sleep",
    traceback: String.raw`Traceback (most recent call last):
  File "main.py", line 5, in fetch
    await time.sleep(0.01)
TypeError: object NoneType can't be used in 'await' expression`,
    options: ["sleep 的时间单位写错了", "time.sleep 是普通阻塞函数、返回 None——await 后面只能接协程这类可等待对象", "async def 里不能 import time"],
    answer: 1,
    explain: "await 后面必须跟可等待对象（协程、Task、Future）。time.sleep 是普通阻塞函数，立即返回 None，await None 就报这个错。就算不加 await 能跑通，它也会卡死整个事件循环（本节的 ⭐⭐ 点）——协程里的等待一律换成 await asyncio.sleep()。",
    fix: String.raw`import asyncio

async def fetch():
    await asyncio.sleep(0.01)   # 异步版 sleep：等待时让出控制权
    return "done"

async def main():
    print(await fetch())

asyncio.run(main())`,
  },
  /* ---------- 扩编：第 18、19、20 层 ---------- */
  {
    id: 79, sec: "18.1", title: "ModuleNotFoundError：装好了却找不到 requests",
    traceback: String.raw`Traceback (most recent call last):
  File "main.py", line 1, in <module>
    import requests
ModuleNotFoundError: No module named 'requests'`,
    options: ["requests 这个名字拼错了", "pip 把包装进了另一个解释器（或没激活虚拟环境），当前运行的 Python 里根本没有它", "import 第三方库前必须先 pip list"],
    answer: 1,
    explain: "装错解释器是新手第一大坑：电脑上往往不止一个 Python，pip 装进了 A，运行却用的是 B。先激活虚拟环境（命令行前出现 (.venv)），再用 python -m pip install requests 保证装进当前解释器。",
    fix: String.raw`# 命令行（先激活虚拟环境，提示符前出现 (.venv)）：
#   python -m pip install requests   # 用当前解释器的 pip，最保险
import requests

print("requests 版本：", requests.__version__)   # 装进当前环境后，import 不再报错`,
  },
  {
    id: 80, sec: "18.2", title: "ModuleNotFoundError：安装名≠导入名",
    traceback: String.raw`Traceback (most recent call last):
  File "main.py", line 1, in <module>
    import pillow
ModuleNotFoundError: No module named 'pillow'`,
    options: ["pillow 这个库根本不存在", "应该先 pip freeze 再 import", "安装名和导入名是两回事：pip 装 pillow，代码里要 import PIL"],
    answer: 2,
    explain: "⭐ 安装名≠导入名：beautifulsoup4 装完导入 bs4、pillow 装完导入 PIL。命令行里的名字和代码里的名字对不上时，去 PyPI 页面看一眼导入示例就明白了。",
    fix: String.raw`# 命令行：pip install pillow        # 安装名叫 pillow
from PIL import Image                # 但导入名叫 PIL——安装名≠导入名

img = Image.new("RGB", (2, 2), "white")
print(img.size)`,
  },
  {
    id: 81, sec: "18.3", title: "ImportError：相对导入没有父包",
    traceback: String.raw`Traceback (most recent call last):
  File "main.py", line 1, in <module>
    from .core import make
ImportError: attempted relative import with no known parent package`,
    options: ["直接运行的脚本没有「包」身份，带点号的相对导入找不到父包", "core.py 文件里有语法错误", "from 后面不允许写点号"],
    answer: 0,
    explain: "from .core import ... 只对「包里的模块」有效。直接 python main.py 运行时，这个文件不属于任何包，相对导入立刻爆炸。改成绝对导入，或用 python -m 包名.模块名 运行——src 布局就是逼你提前暴露这类导包错误。",
    fix: String.raw`# 错误写法：from .core import make（直接运行的脚本没有包身份）
# 正解：绝对导入，按「安装后的包」来写（这里先在临时目录造出包结构演示）
import sys
from pathlib import Path

root = Path("demo_src")            # 模拟项目 src 目录（真实项目是 src 布局 + pip install -e .）
(root / "myproject").mkdir(parents=True, exist_ok=True)
(root / "myproject" / "__init__.py").write_text("", encoding="utf-8")
(root / "myproject" / "core.py").write_text("def make():\n    return '造好了'\n", encoding="utf-8")
sys.path.insert(0, str(root))

from myproject.core import make    # 绝对导入：不再报 no known parent package
print(make())
# 真实项目里也可以在根目录用模块方式运行：python -m myproject.main`,
  },
  {
    id: 82, sec: "18.4", title: "TypeError：logging.INFO 不是函数",
    traceback: String.raw`Traceback (most recent call last):
  File "main.py", line 3, in <module>
    logging.INFO("程序启动")
    ~~~~~~~~~~~~^^^^^^^^^^^^
TypeError: 'int' object is not callable`,
    options: ["日志内容不能是中文", "INFO 是级别常量（整数 20），不是函数——记日志要调用小写的 logging.info(...)", "logging 模块要先 pip 安装"],
    answer: 1,
    explain: "logging.INFO 只是数值 20（DEBUG 是 10、ERROR 是 40），拿来当函数调用就报「int 不可调用」。级别常量大写、记录方法小写：logging.info / warning / error 才是发日志的方法。",
    fix: String.raw`import logging

logging.basicConfig(level=logging.INFO)   # 大写 INFO：级别常量，只用来设置/比较
logging.info("程序启动")                   # 小写 info()：才是真正记日志的方法`,
  },
  {
    id: 83, sec: "18.5", title: "AssertionError：断言守住了底线",
    traceback: String.raw`Traceback (most recent call last):
  File "main.py", line 5, in <module>
    average([])
    ~~~~~~~^^^^
  File "main.py", line 2, in average
    assert len(nums) > 0, "列表不能为空"
           ^^^^^^^^^^^^^
AssertionError: 列表不能为空`,
    options: ["assert 的说明文字不能写中文", "sum 函数不能接受空列表", "传了空列表，违反了 assert 守的底线条件，断言当场引爆"],
    answer: 2,
    explain: "assert 条件, 说明：条件不成立就抛 AssertionError 并带上说明。它适合守「绝不该发生」的底线；⭐ python -O 会删掉所有 assert——所以用户输入校验要用 if + raise，不能靠 assert。",
    fix: String.raw`def average(nums):
    if not nums:                       # 输入校验用 if + raise，别用 assert
        raise ValueError("列表不能为空")
    assert all(isinstance(n, (int, float)) for n in nums), "元素必须全是数字"
    return sum(nums) / len(nums)

print(average([80, 90, 100]))`,
  },
  {
    id: 84, sec: "18.6", title: "AssertionError：0.1 + 0.2 不等于 0.3",
    traceback: String.raw`Traceback (most recent call last):
  File "main.py", line 7, in <module>
    test_add()
    ~~~~~~~~^^
  File "main.py", line 5, in test_add
    assert add(0.1, 0.2) == 0.3
           ^^^^^^^^^^^^^^^^^^^^
AssertionError`,
    options: ["0.1 + 0.2 实际是 0.30000000000000004，浮点误差让 == 0.3 不成立", "add 函数的加法写错了", "assert 不能用来比较小数"],
    answer: 0,
    explain: "二进制浮点存不下精确的 0.1，0.1 + 0.2 算出来是 0.30000000000000004。测试里比较小数别用 ==：math.isclose、round 或 pytest.approx 才是正路。",
    fix: String.raw`import math

def add(a, b):
    return a + b

def test_add():
    assert math.isclose(add(0.1, 0.2), 0.3)   # 浮点比较用 isclose（pytest 里用 pytest.approx）

test_add()
print("测试通过")`,
  },
  {
    id: 85, sec: "19.1", title: "RecursionError：描述符 __set__ 自我递归",
    traceback: String.raw`Traceback (most recent call last):
  File "main.py", line 13, in <module>
    a.x = 1
    ^^^
  File "main.py", line 7, in __set__
    obj.x = value
    ^^^^^
  File "main.py", line 7, in __set__
    obj.x = value
    ^^^^^
  File "main.py", line 7, in __set__
    obj.x = value
    ^^^^^
  [Previous line repeated 996 more times]
RecursionError: maximum recursion depth exceeded`,
    options: ["value 的数值太大了", "__set__ 里 obj.x = value 又触发了描述符自己的 __set__，一路自我递归到深度上限", "__set_name__ 不应该存在"],
    answer: 1,
    explain: "x 是描述符，__set__ 里对 obj.x 赋值等于再调一次 __set__——死循环。描述符存值的正路是写进实例字典：obj.__dict__[self.name] = value，绕开属性访问这台「后台」。",
    fix: String.raw`class Logged:
    def __set_name__(self, owner, name):
        self.name = name
    def __get__(self, obj, objtype=None):
        if obj is None:
            return self
        return obj.__dict__[self.name]
    def __set__(self, obj, value):
        obj.__dict__[self.name] = value   # 存进实例字典，别再碰同名属性

class A:
    x = Logged()

a = A()
a.x = 1
print(a.x)`,
  },
  {
    id: 86, sec: "19.2", title: "TypeError：元类冲突 metaclass conflict",
    traceback: String.raw`Traceback (most recent call last):
  File "main.py", line 13, in <module>
    class C(A, B):
        pass
TypeError: metaclass conflict: the metaclass of a derived class must be a (non-strict) subclass of the metaclasses of all its bases`,
    options: ["类名 C 太短了", "pass 不允许出现在类体里", "C 的两个父类各带不同元类，解释器不知道该听哪一套「造类规则」"],
    answer: 2,
    explain: "多继承时，子类的元类必须同时是所有父类元类的（非严格）子类；两个互不相关的元类撞车就报这个错。让一个元类继承另一个即可解决。更根本的建议：99% 的「想控制类创建」用 __init_subclass__ 就够，别急着上元类。",
    fix: String.raw`class MetaA(type):
    pass

class MetaB(MetaA):   # 让两个元类有继承关系，冲突消失
    pass

class A(metaclass=MetaA):
    pass

class B(metaclass=MetaB):
    pass

class C(A, B):
    pass

print("C 创建成功，元类是：", type(C).__name__)`,
  },
  {
    id: 87, sec: "19.3", title: "UnboundLocalError：闭包里忘了 nonlocal",
    traceback: String.raw`Traceback (most recent call last):
  File "main.py", line 9, in <module>
    c()
    ~^^
  File "main.py", line 4, in inc
    count += 1
    ^^^^^
UnboundLocalError: cannot access local variable 'count' where it is not associated with a value`,
    options: ["内层函数给外层变量赋值却没声明 nonlocal，Python 把 count 当成了 inc 自己的局部变量", "count 的初始值不能是 0", "闭包里不能做加法"],
    answer: 0,
    explain: "count += 1 是「先读再写」：内层一旦出现写操作，Python 就认定 count 是 inc 的局部变量，可读的那一瞬间它还没出生。想修改被闭包带走的外层变量，先写 nonlocal count。",
    fix: String.raw`def make_counter():
    count = 0
    def inc():
        nonlocal count     # 声明：改的是外层那份 count
        count += 1
        return count
    return inc

c = make_counter()
print(c(), c(), c())       # 1 2 3`,
  },
  {
    id: 88, sec: "19.4", title: "AttributeError：__slots__ 白名单之外",
    traceback: String.raw`Traceback (most recent call last):
  File "main.py", line 7, in <module>
    p.z = 3
    ^^^
AttributeError: 'Point' object has no attribute 'z' and no __dict__ for setting new attributes`,
    options: ["p 还没有初始化完成", "__slots__ 是属性白名单，z 不在名单里、实例又没有 __dict__ 可塞，赋值被当场拦住", "整数 3 不能当属性值"],
    answer: 1,
    explain: "声明 __slots__ 后实例不再背 __dict__ 字典，白名单之外的属性名立刻报错——这正是它的卖点：误敲属性名当场爆炸，而不是悄悄存进字典制造隐患。要用 z 就把它加进名单。",
    fix: String.raw`class Point:
    __slots__ = ("x", "y", "z")   # 把 z 加进白名单（或干脆用普通类 / @dataclass）
    def __init__(self, x, y):
        self.x, self.y = x, y

p = Point(1, 2)
p.z = 3
print(p.x, p.y, p.z)`,
  },
  {
    id: 89, sec: "19.5", title: "TypeError：列表不能建弱引用",
    traceback: String.raw`Traceback (most recent call last):
  File "main.py", line 4, in <module>
    r = weakref.ref(data)
TypeError: cannot create weak reference to 'list' object`,
    options: ["weakref 模块要先 pip 安装", "data 里的元素太多了", "list 等内置容器天生不支持弱引用，弱引用只适合自定义类的实例"],
    answer: 2,
    explain: "int、str、list、dict 这些内置类型都不能被弱引用（省内存的设计）。想做「不占计数、不续命」的缓存，把数据包进自定义类；注意类若写了 __slots__，名单里还得加上 __weakref__ 才行。",
    fix: String.raw`import weakref

class Big:
    pass

obj = Big()
r = weakref.ref(obj)     # 自定义类的实例才能建弱引用
print(r() is obj)        # True：对象还在，能拿到
del obj                  # 计数归零即回收，弱引用自动变 None
print(r())               # None`,
  },
  {
    id: 90, sec: "20.1", title: "FileNotFoundError：目标文件夹还没建",
    traceback: String.raw`Traceback (most recent call last):
  File "main.py", line 8, in <module>
    f = open(target / "清单.txt", "w", encoding="utf-8")
        ~~~~^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^
FileNotFoundError: [Errno 2] No such file or directory: '下载\\图片归档\\清单.txt'`,
    options: ["目标文件夹「图片归档」还没建，open 会自动创建文件但不会自动创建目录", "文件名里不能有中文", "w 模式只能写英文内容"],
    answer: 0,
    explain: "open(..., \"w\") 只负责建文件，文件夹不存在照样炸。批量归档的铁律：先 target.mkdir(exist_ok=True) 把目录备好，再 move 或写文件——课程代码里 move 前先 mkdir 防的就是这个坑。",
    fix: String.raw`from pathlib import Path

d = Path("下载")
d.mkdir(exist_ok=True)
(d / "a.jpg").write_text("x", encoding="utf-8")

target = d / "图片归档"
target.mkdir(exist_ok=True)          # 先建目标文件夹，再造里面的文件
f = open(target / "清单.txt", "w", encoding="utf-8")
f.write("a.jpg")
f.close()
print("清单已写好")`,
  },
  {
    id: 91, sec: "20.2", title: "AttributeError：列表没有 most_common",
    traceback: String.raw`Traceback (most recent call last):
  File "main.py", line 8, in <module>
    print(levels.most_common())
          ^^^^^^^^^^^^^^^^^^
AttributeError: 'list' object has no attribute 'most_common'`,
    options: ["正则表达式写错了", "re.findall 返回的是普通列表，most_common 是 Counter 的方法——忘了先用 Counter 包一层", "log 变量是空字符串"],
    answer: 1,
    explain: "findall 给你的是「抓到的字符串列表」，列表当然没有 most_common。计数要交给计数专用字典：Counter(levels).most_common() 才会按次数从多到少排队。",
    fix: String.raw`import re
from collections import Counter

log = """INFO 启动
ERROR 连接失败
INFO 重试"""

levels = re.findall(r"^(INFO|ERROR|WARNING)", log, flags=re.M)
print(Counter(levels).most_common())   # 先 Counter 包一层，再 most_common()`,
  },
  {
    id: 92, sec: "20.3", title: "TypeError：dump 少了文件对象",
    traceback: String.raw`Traceback (most recent call last):
  File "main.py", line 4, in <module>
    json.dump(data)
    ~~~~~~~~~^^^^^^
TypeError: dump() missing 1 required positional argument: 'fp'`,
    options: ["data 里有中文不能导出", "json 模块版本太旧了", "dump 管文件对象、必须再给第二个参数；想要 JSON 字符串该用带 s 的 dumps"],
    answer: 2,
    explain: "多个字母差很多：dumps/loads 管【字符串】，dump/load 管【文件对象】。dump(data) 少了 fp（打开的文件）。想要字符串用 dumps；要写文件就先 open 再 dump(data, f)。",
    fix: String.raw`import json

data = {"name": "小明"}
s = json.dumps(data, ensure_ascii=False)   # 要字符串：用 dumps，中文记得 ensure_ascii=False
print(s)

with open("data.json", "w", encoding="utf-8") as f:
    json.dump(data, f, ensure_ascii=False)   # 要写文件：dump 多给一个文件对象
print("已写入 data.json")`,
  },
  {
    id: 93, sec: "20.4", title: "TypeError：ParseResult 不能拼字符串",
    traceback: String.raw`Traceback (most recent call last):
  File "main.py", line 4, in <module>
    new_url = u + "?page=2"
              ~~^~~~~~~~~~~
TypeError: can only concatenate tuple (not "str") to tuple`,
    options: ["urlparse 返回的是 ParseResult（一种元组），不是字符串，不能直接和字符串相加", "URL 里不允许出现问号", "page 参数必须先转成整数"],
    answer: 0,
    explain: "urlparse 拆出来的是零件盒（namedtuple）：能 u.scheme、u.path 按名取件，但 + 字符串时它被当元组处理，于是报「元组只能拼元组」。要拿回完整字符串用 u.geturl()，拼参数交给 urlencode。",
    fix: String.raw`from urllib.parse import urlparse, urlencode

u = urlparse("https://example.com/path")
print(u.scheme, u.netloc, u.path)        # 按名字取零件

new_url = u.geturl() + "?" + urlencode({"page": 2})   # 先 geturl() 拿回字符串再拼
print(new_url)`,
  },
  {
    id: 94, sec: "20.5", title: "IndexError：sys.argv 越界",
    traceback: String.raw`Traceback (most recent call last):
  File "main.py", line 3, in <module>
    filename = sys.argv[1]
               ~~~~~~~~^^^
IndexError: list index out of range`,
    options: ["argv 的下标从 1 开始数", "运行时没敲参数，sys.argv 里只有脚本名一个元素，下标 1 越界", "filename 这个变量名不合法"],
    answer: 1,
    explain: "sys.argv[0] 永远是脚本名；用户没给参数时列表长度只有 1，取 [1] 自然越界。裸取下标前先判长度；稍复杂就上 argparse——缺参数它会打印用法并友好退出，而不是炸 IndexError。",
    fix: String.raw`import sys

if len(sys.argv) < 2:
    print("用法：python main.py 文件名")
else:
    filename = sys.argv[1]   # 注意：argv 取到的全是字符串，数字要自己 int()
    print("收到文件：", filename)

# 更稳的做法是 argparse：
# parser.add_argument("input")，缺参会自动打印用法并退出`,
  },
];
