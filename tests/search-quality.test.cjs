const test=require('node:test'),assert=require('node:assert/strict');
const {loadCatalog}=require('../server/catalog.cjs');
const core=loadCatalog();
test('specific vars identifier outranks generic function vocabulary and has a real detail source',()=>{
 for(const q of ['vars','vars函数有什么用','请解释 Python 的 vars() 函数怎么使用']){
  const r=core.search(q);assert.equal(r.sources[0]?.id,'cheat:10_3',q);const a=core.answer(q,r);assert.match(a.answer,/__dict__/);assert.match(a.answer,/locals/);assert.match(a.answer,/TypeError/);assert.ok(a.sourceIds.includes('cheat:10_3'));assert.ok(!a.answer.includes('全部内置函数按用途七组'));
 }
});
test('an error family question compares common categories instead of a random traceback',()=>{
 const r=core.search('几个error的区别'),a=core.answer('几个error的区别',r);assert.equal(r.answerKind,'error-overview');for(const name of ['TypeError','ValueError','NameError','IndexError','KeyError'])assert.ok(a.answer.includes(name));assert.ok(!a.answer.includes('struct.unpack'));assert.ok(a.sourceIds.length>0);
});
test('a named exception comparison covers both requested types',()=>{
 const q='TypeError和ValueError的区别',r=core.search(q),a=core.answer(q,r);assert.equal(r.answerKind,'comparison');assert.match(a.answer,/TypeError/);assert.match(a.answer,/ValueError/);assert.match(a.answer,/类型/);assert.match(a.answer,/值/);assert.ok(!a.answer.includes('struct.unpack'));assert.ok(r.sources.some(d=>d.id==='cheat:5_10'));
});
test('focused API evidence includes the requested option rather than unrelated chapter text',()=>{
 const r=core.search('zip strict 用法'),a=core.answer('zip strict 用法',r);assert.equal(r.sources[0].id,'cheat:10_2');assert.match(r.sources[0].excerpt||'',/strict/);assert.match(a.answer,/strict/);assert.match(a.answer,/长度|截断/);assert.ok(!a.answer.startsWith('for 是遍历循环'));assert.ok(!a.answer.includes('f-string'));
});
test('a comparison combines the two actual concepts and resolves their real pages',()=>{
 const q='列表和字典有什么区别',r=core.search(q),a=core.answer(q,r);assert.match(a.answer,/列表/);assert.match(a.answer,/字典/);assert.match(a.answer,/索引|下标/);assert.match(a.answer,/键/);assert.ok(a.sourceIds.length>=2);assert.ok(core.resolve(a.sourceIds).length===a.sourceIds.length);
});
test('unknown API detail and underspecified comparisons never masquerade as a complete answer',()=>{
 const q='pandas frobnicate_unknown_9037 的参数',r=core.search(q);assert.equal(r.confidence,'none');const a=core.answer(q,r);assert.equal(a.sourceIds.length,0);assert.match(a.answer,/不足|未找到|未覆盖/);
 const vague=core.search('它们有什么区别');assert.equal(vague.answerKind,'clarify');assert.match(core.answer('它们有什么区别',vague).answer,/哪些|名称|哪两个/);
});
test('exception comparisons never silently omit a requested exception',()=>{
 const q='NameError和UnboundLocalError的区别',r=core.search(q),a=core.answer(q,r);assert.match(a.answer,/NameError/);assert.match(a.answer,/UnboundLocalError/);assert.match(a.answer,/局部/);
 const unknown=core.search('TypeError 和 FrobnicateMissingError 的区别');assert.equal(unknown.confidence,'none');assert.equal(core.answer('TypeError 和 FrobnicateMissingError 的区别',unknown).sourceIds.length,0);
});
test('real diagnostic names and filenames never become unknown APIs or hard anchors',()=>{
 for(const q of ["NameError: name 'my_value' is not defined","NameError: name 'user_name' is not defined","FileNotFoundError: [Errno 2] No such file or directory: 'report_2026.csv'"]){const r=core.search(q),a=core.answer(q,r);assert.notEqual(r.confidence,'none',q);assert.equal(r.sources[0].kind,'error',q);assert.match(a.answer,/NameError|FileNotFoundError/);}
});
test('vs comparison syntax does not override the two requested concepts',()=>{
 for(const q of ['list vs dict','列表 vs 字典']){const r=core.search(q),a=core.answer(q,r);assert.ok(a.sourceIds.includes('course:3:3.1'));assert.ok(a.sourceIds.includes('course:3:3.3'));assert.match(a.answer,/下标|索引/);}
});
test('unknown dotted or called APIs do not turn library directory mentions into complete coverage',()=>{
 for(const q of ['pandas.readcvs 函数怎么用','list.frobnicate() 用法','frobnicate_unknown_func()']){const r=core.search(q);assert.equal(r.confidence,'none',q);assert.equal(core.answer(q,r).sourceIds.length,0);}
 const q='TypeError和OSError的区别',a=core.answer(q);assert.match(a.answer,/TypeError/);assert.match(a.answer,/OSError/);
});
test('qualified APIs retain their owner even when the member exists elsewhere',()=>{
 for(const q of ['list.get() 用法','pandas.len() 函数怎么用'])assert.equal(core.search(q).confidence,'none',q);
 assert.notEqual(core.search('list.append() 用法').confidence,'none');
 const aliases=require('../js/search-core.js').create({topics:[{id:'csv-demo',title:'pandas CSV 文件读取',html:'<p>pandas 的 read_csv 读取 CSV 表格。</p>',code:'import pandas as pd\nframe = pd.read_csv("data.csv")'}]});
 assert.notEqual(aliases.search('pandas.read_csv() 怎么用').confidence,'none');
});
