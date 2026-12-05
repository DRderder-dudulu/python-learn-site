/* Additive detail pages: keep existing course and reference sections intact. */
CHEATSHEET_ADV.find(group => group.layerId === 10).topics.push({
  id: "10_3", title: "§10.3 vars()、dir() 与 getattr()：查看对象属性",
  desc: "vars 的用途、__dict__、无参数形式、与 dir/getattr 的区别，以及没有属性字典时的 TypeError",
  doc: "https://docs.python.org/3.14/library/functions.html#vars",
  html: `<p><code>vars(obj)</code> 返回对象的 <code>__dict__</code> 属性，常用来检查实例当前保存了哪些属性和值，便于调试和整理对象状态。它不是所有属性的总清单，也不是自动深拷贝。</p>
    <ul><li><code>vars()</code> 不传参数时相当于 <code>locals()</code>，查看当前局部命名空间。不要依赖修改它来改变函数局部变量；Python 3.13 起，优化作用域中的结果是独立快照。</li>
    <li><code>vars(obj)</code> 要求对象有 <code>__dict__</code>。列表、整数，以及没有属性字典的 <code>__slots__</code> 实例会抛出 <code>TypeError</code>。</li>
    <li><code>dir(obj)</code> 返回属性名称列表，通常包含继承属性；它不返回属性值，也不保证穷尽一切动态属性。</li>
    <li><code>getattr(obj, "name", default)</code> 按名称读取单个属性值，找不到时返回给定默认值。</li></ul>
    <p>怎么选：看实例保存的键值用 <code>vars</code>，找可用属性名称用 <code>dir</code>，取某一个值用 <code>getattr</code>。实例属性字典通常可修改；类的字典是只读代理，不能一概当作可写字典。</p>`,
  code: String.raw`class Learner:
    school = "Python 学堂"

    def __init__(self, name):
        self.name = name

student = Learner("小林")
print(vars(student))                 # {'name': '小林'}
print("school" in vars(student))     # False：类属性不在实例字典里
print("school" in dir(student))      # True：可以看到继承/类属性名
print(getattr(student, "name"))      # 小林
print(getattr(student, "age", 18))   # 18：缺少属性时的默认值

try:
    vars([1, 2])
except TypeError:
    print("list 没有 __dict__")

def local_example():
    level = 1
    return vars()["level"]

print(local_example())               # 1`,
});

CHEATSHEET_ADV.find(group => group.layerId === 5).topics.push({
  id: "5_10", title: "§5.10 常见 Error / 异常类型对比",
  desc: "TypeError、ValueError、NameError、IndexError、KeyError、AttributeError、SyntaxError 等异常分别表示什么",
  doc: "https://docs.python.org/3.14/library/exceptions.html",
  html: `<p>异常类型说明“错在什么类别”，冒号后面的信息说明这次的具体原因。几个 error 的区别，要比较触发条件，而不是记住某一条报错文本。</p>
    <table><thead><tr><th>异常</th><th>什么时候出现</th><th>最小例子与排查方向</th></tr></thead><tbody>
    <tr><td>TypeError</td><td>对象或参数的类型不适合该操作。</td><td>1 + "2"；检查类型、参数个数和支持的操作。</td></tr>
    <tr><td>ValueError</td><td>类型合适，但值或内容不符合要求。</td><td>int("abc")；检查输入内容、取值范围或格式。</td></tr>
    <tr><td>NameError</td><td>找不到使用的变量名。</td><td>print(missing_name)；检查拼写、定义顺序和作用域。</td></tr>
    <tr><td>UnboundLocalError</td><td>函数把名字视作局部变量，但读取时尚未绑定值，是 NameError 的子类。</td><td>先读后赋值；检查赋值顺序，必要时明确 global 或 nonlocal。</td></tr>
    <tr><td>IndexError</td><td>序列的位置索引超出范围。</td><td>[1][3]；检查下标和长度，注意从 0 开始。</td></tr>
    <tr><td>KeyError</td><td>字典中不存在指定的键。</td><td>{}["name"]；检查键名，按需求使用 get 或先判断。</td></tr>
    <tr><td>AttributeError</td><td>对象没有指定的属性或方法。</td><td>"a".append(1)；检查实际类型、属性名和 API。</td></tr>
    <tr><td>SyntaxError</td><td>代码不符合 Python 语法，尚未正常执行。</td><td>if True print(1)；检查冒号、括号、关键字。</td></tr>
    <tr><td>IndentationError</td><td>缩进层级不合法，是 SyntaxError 的子类。</td><td>顶层代码意外缩进；检查代码块对齐。</td></tr>
    <tr><td>ZeroDivisionError</td><td>除数为零。</td><td>1 / 0；检查分母的来源。</td></tr>
    <tr><td>FileNotFoundError</td><td>文件或路径不存在，是 OSError 的子类。</td><td>open("missing.txt")；核对路径和工作目录。</td></tr>
    <tr><td>PermissionError</td><td>系统拒绝访问，例如缺少读写权限，是 OSError 的子类。</td><td>检查访问权限、文件占用及目标是否允许操作。</td></tr>
    <tr><td>OSError</td><td>操作系统相关操作失败，包含文件、权限等多种具体子类。</td><td>先读具体子类和 errno，再核对路径、权限或系统资源。</td></tr>
    <tr><td>ModuleNotFoundError</td><td>无法找到导入的模块，是 ImportError 的子类。</td><td>import missing_module；核对包名、安装环境和解释器。</td></tr>
    <tr><td>ImportError</td><td>模块导入失败，例如无法从模块中导入指定名称。</td><td>核对导入名称、版本与循环导入。</td></tr>
    <tr><td>RuntimeError</td><td>检测到运行时错误，且没有更具体的异常类型可用。</td><td>读取具体消息，不应只凭类名断定原因。</td></tr>
    </tbody></table><p>最容易混淆的两组：TypeError 看“类型”，ValueError 看“值”；IndexError 看“位置”，KeyError 看“键”。实际诊断还要结合 traceback 最后一行及出错代码，通常捕获最具体的异常。</p>`,
  code: String.raw`checks = [
    (TypeError, lambda: 1 + "2"),
    (ValueError, lambda: int("abc")),
    (NameError, lambda: missing_name),
    (IndexError, lambda: [1][3]),
    (KeyError, lambda: {}["name"]),
    (AttributeError, lambda: "a".append(1)),
    (ZeroDivisionError, lambda: 1 / 0),
]

for expected, operation in checks:
    try:
        operation()
    except Exception as error:
        assert type(error) is expected
        print(type(error).__name__)`,
});
