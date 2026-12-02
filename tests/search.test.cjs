const {test}=require('node:test');
const assert=require('node:assert/strict');
const {execFileSync}=require('node:child_process');
const fs=require('node:fs'),path=require('node:path');
const root=path.resolve(__dirname,'..');
const data=JSON.parse(execFileSync(process.execPath,['tools/export-data.cjs'],{cwd:root,encoding:'utf8'}));
const core=require('../js/search-core.js').create(data);

test('published content retains current main without duplicate supplements',()=>{
 assert.equal(data.exercises.length,67);assert.equal(data.errors.length,94);
 // Fixed normalized snapshots of main 856b859, also usable in shallow CI clones.
 const snapshots={'js/data-exercises.js':'b96cab1b99c7bebf30f71db52cc34fe2210c02be912bd11270d2c2b362e08ba8','js/data-errors.js':'42da67c8695eaaa3fce3880d6c7f4e7686509d929113daf10083cbb11d8339db','js/course-09.js':'275ca08aef08f8c024ada311932a1e80206f16fdd809a294a5c5e089f9b58954'};
 for(const [file,expected] of Object.entries(snapshots)){
  const actual=require('node:crypto').createHash('sha256').update(fs.readFileSync(path.join(root,file),'utf8').replace(/\r\n/g,'\n')).digest('hex');
  assert.equal(actual,expected,file);
 }
});
test('return versus print links to precise learning material and greeting practice across layer boundaries',()=>{
 const r=core.search('return 和 print 的区别，给我一道练习');
 assert.ok(r.sources.some(d=>d.url.startsWith('#/course/4/4.')));
 assert.ok(r.exercises.some(d=>d.url==='#/exercise/1'));
 assert.ok(!JSON.stringify(r.exercises).includes('return f\\"你好'));
 assert.ok(r.exercises.every(d=>!('solution' in d)&&!('tests' in d)&&!('starter' in d)));
});
test('traceback, mutable defaults and decorators retrieve their actual concepts',()=>{
 for(const q of ['TypeError: can only concatenate str (not int) to str','函数默认参数为什么不能用列表','装饰器 wraps 如何保留函数信息']){
  const r=core.search(q);assert.ok(r.sources.length>0,q);
 }
 assert.ok(core.search('TypeError: can only concatenate str (not int) to str').sources.some(d=>d.kind==='error'));
 assert.ok(core.search('装饰器练习').exercises.some(d=>/装饰|wrap|计时/.test(d.title+d.goal)));
});
test('uncovered topics and unrelated questions do not invent site coverage or exercises',()=>{
 for(const q of ['明天天气怎么样','quantumfrobnicator_998877','LangGraph checkpoint persistence']){
  const r=core.search(q);assert.equal(r.sources.length,0,q);assert.equal(r.exercises.length,0,q);assert.equal(r.confidence,'none');
 }
 assert.equal(core.search('  ').sources.length,0);
});
test('covered identifiers outside the concept aliases remain searchable',()=>{
 for(const q of ['lambda 用法','input() 怎么用','isinstance 用法','zip 用法','pandas 读取 CSV']){
  const r=core.search(q);assert.ok(r.sources.length>0,q+' is covered by the site');
  assert.ok(r.sources.some(d=>(d.title+' '+d.body+' '+d.code).toLowerCase().includes(q.split(/[\s(]/)[0].toLowerCase())),q);
  assert.notEqual(r.sources[0].kind,'error','ordinary usage should first explain the concept: '+q);
 }
 assert.match(core.search('pandas 读取 CSV').sources[0].body,/pandas/i);
});
test('references resolve only canonical source IDs and never exercise solutions or arbitrary URLs',()=>{
 const r=core.search('列表和元组的区别');assert.ok(r.related.length>0);
 const resolved=core.resolve([r.sources[0].id,'https://evil.example','exercise:1',r.sources[0].id]);
 assert.equal(resolved.length,1);assert.equal(resolved[0].url,r.sources[0].url);
 for(const doc of r.sources)assert.match(doc.url,/^#\/(course\/\d+\/[\d.]+|cheatsheet\/[\w-]+|errors\/\d+)$/);
});
