const {test}=require('node:test');
const assert=require('node:assert/strict');
const {execFileSync}=require('node:child_process');
const fs=require('node:fs'),path=require('node:path');
const root=path.resolve(__dirname,'..');
const data=JSON.parse(execFileSync(process.execPath,['tools/export-data.cjs'],{cwd:root,encoding:'utf8'}));
const core=require('../js/search-core.js').create(data);

test('published content retains current main without duplicate supplements',()=>{
 assert.equal(data.exercises.length,67);assert.equal(data.errors.length,94);
 for(const file of ['js/data-exercises.js','js/data-errors.js','js/course-09.js']){
  const expected=execFileSync('git',['show','856b859:'+file],{cwd:root,encoding:'utf8'}).replace(/\r\n/g,'\n');
  assert.equal(fs.readFileSync(path.join(root,file),'utf8').replace(/\r\n/g,'\n'),expected);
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
test('references resolve only canonical source IDs and never exercise solutions or arbitrary URLs',()=>{
 const r=core.search('列表和元组的区别');assert.ok(r.related.length>0);
 const resolved=core.resolve([r.sources[0].id,'https://evil.example','exercise:1',r.sources[0].id]);
 assert.equal(resolved.length,1);assert.equal(resolved[0].url,r.sources[0].url);
 for(const doc of r.sources)assert.match(doc.url,/^#\/(course\/\d+\/[\d.]+|cheatsheet\/[\w-]+|errors\/\d+)$/);
});
