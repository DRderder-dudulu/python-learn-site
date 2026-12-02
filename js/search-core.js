/* Shared, offline-capable retrieval. Both the browser and answer server use this catalog. */
(function(root,factory){
 const api=factory();if(typeof module==='object'&&module.exports)module.exports=api;else root.SearchCore=api;
})(typeof globalThis!=='undefined'?globalThis:this,()=>{
 const clean=s=>String(s||'').replace(/<[^>]*>/g,' ').replace(/&nbsp;/g,' ').replace(/&lt;/g,'<').replace(/&gt;/g,'>').replace(/&amp;/g,'&').replace(/\s+/g,' ').trim();
 const concepts=[
  ['return',/\breturn\b|返回值|函数返回/i],['print',/\bprint\b|打印|屏幕输出/i],
  ['list',/\blist\b|列表|数组/i],['tuple',/\btuple\b|元组/i],['dict',/\bdict\b|字典|哈希/i],['set',/\bset\b|集合|去重/i],
  ['str',/\bstr\b|字符串|文本|拼接/i],['int',/\bint\b|整数|整型/i],['float',/\bfloat\b|浮点|小数/i],
  ['default',/默认参数|默认值|可变默认/i],['mutable-default',/可变默认|(?:默认参数|默认值).{0,24}(?:列表|\blist\b|可变|字典)|(?:列表|可变对象).{0,16}默认/i],['decorator',/装饰器|\bwraps\b|\bdecorator\b/i],
  ['generator',/生成器|\byield\b/i],['iterator',/迭代器|\biter\b|\bnext\b/i],
  ['loop',/循环|遍历|\bfor\b|\bwhile\b/i],['condition',/条件|分支|\bif\b|fizzbuzz/i],
  ['function',/函数|\bdef\b/i],['scope',/作用域|\bnonlocal\b|\bglobal\b/i],['class',/面向对象|继承|\bclass\b|\bsuper\b/i],
  ['exception',/异常|\btry\b|\bexcept\b|raise/i],['file',/读写|读取文件|打开文件|\bopen\b|with语句/i],
  ['path',/路径|\bpathlib\b/i],['json',/\bjson\b|序列化/i],['regex',/正则|\bre\b/i],
  ['async',/异步|协程|\basync\b|\bawait\b|asyncio/i],['thread',/线程|threading/i],
  ['round',/四舍五入|舍入|取整|\bround\b/i],['sort',/排序|\bsorted\b|\bsort\b/i],
  ['slice',/切片/i],['comprehension',/推导式/i],['copy',/拷贝|deepcopy|copy/i],['import',/模块|\bimport\b/i],
  ['pip',/第三方库|安装.*库|\bpip\b|虚拟环境|\bvenv\b/i],['type',/类型标注|类型提示|注解|typing/i],
  ['is',/\bis\b|同一对象/i],['equal',/==|相等/i],['format',/格式化|f-string|\bformat\b/i],
  ['sqlite',/数据库|sqlite|\bsql\b/i],['test',/单元测试|pytest|unittest/i],
  ...['TypeError','ValueError','NameError','IndexError','KeyError','AttributeError','SyntaxError','IndentationError','ZeroDivisionError'].map(t=>[t,new RegExp('\\b'+t+'\\b','i')])
 ];
 const tags=text=>concepts.filter(([,re])=>re.test(text)).map(([id])=>id);
 const stop=/(?:python|请问|一下|怎么回事|为什么|怎么办|如何|怎么|什么是|是什么|什么|有什么|有什么区别|区别|能不能|可以|相关|知识|练习|题目|一道|帮我|给我|代码|学习|解释|数据|使用|问题|的|和|与|呢|吗|了|在|是|不|想|我|你|它)/gi;
 function tokens(text){
  const s=text.toLowerCase().replace(stop,' '),out=new Set();
  (s.match(/[a-z_][a-z_0-9]*/g)||[]).filter(x=>x.length>1&&!['the','and','not','to','of','in','a','an','can','only','how','what','why','use','with','please','help','explain','about'].includes(x)).forEach(x=>out.add(x));
  for(const run of s.match(/[\u4e00-\u9fff]+/g)||[]){if(run.length<2)continue;for(let i=0;i<run.length-1;i++)out.add(run.slice(i,i+2));}
  return [...out];
 }
 const hit=(text,token)=>/^[a-z_]/.test(token)?new RegExp('(^|[^a-z_0-9])'+token+'($|[^a-z_0-9])','i').test(text):text.includes(token);
 function create({course=[],topics=[],exercises=[],errors=[]}){
  const docs=[],practice=[];
  // Some section titles (e.g. “定义与调用”) need explicit concept metadata.
  const focusBySection={'4.1':['function','return','print'],'4.2':['default','mutable-default'],'3.1':['list'],'3.2':['tuple'],'1.9':['is','equal']};
  function add(doc){doc.title=clean(doc.title);doc.body=clean(doc.body);doc.tags=tags(doc.title+' '+doc.body+' '+doc.code);doc.focus=[...new Set([...tags(doc.title),...focusBySection[doc.id.split(':').at(-1).replace('_','.')]||[]])];docs.push(doc);}
  for(const chapter of course)for(const sec of chapter.sections||[])add({id:`course:${chapter.id}:${sec.id}`,kind:'course',title:`§${sec.id} ${sec.title}`,url:`#/course/${chapter.id}/${sec.id}`,body:[sec.what,sec.use,...sec.points||[],sec.note].filter(Boolean).join('\n'),code:sec.code||''});
  for(const t of topics)add({id:'cheat:'+t.id,kind:'cheat',title:t.title,url:'#/cheatsheet/'+t.id,body:(t.desc||'')+' '+(t.html||''),code:t.code||''});
  for(const e of errors)add({id:'error:'+e.id,kind:'error',title:e.title,url:'#/errors/'+e.id,body:e.traceback+' '+e.explain,code:e.fix||''});
  for(const e of exercises){
   const text=clean(e.title+' '+e.point+' '+e.brief);
   practice.push({id:'exercise:'+e.id,title:e.title,goal:clean(e.brief),point:e.point,difficulty:e.diff,url:'#/exercise/'+e.id,tags:tags(text),text});
  }
  const byId=new Map(docs.map(d=>[d.id,d]));
  function search(question){
   const q=String(question||'').trim().slice(0,4000),qt=tags(q),ts=tokens(q);
   const latinTerms=ts.filter(t=>/^[a-z_]/.test(t));
   const termCounts=new Map(latinTerms.map(t=>[t,docs.filter(d=>hit((d.title+' '+d.body+' '+d.code).toLowerCase(),t)).length]));
   const knownTerms=latinTerms.filter(t=>termCounts.get(t)>0);
   const anchor=qt.length===0&&knownTerms.length>1?[...knownTerms].sort((a,b)=>termCounts.get(a)-termCounts.get(b))[0]:null;
   const errorIntent=/traceback|error\b|exception|报错|出错|错误|异常|out of range|not defined|invalid syntax|cannot/i.test(q);
   function score(d,isExercise=false){
    const title=(d.title+' '+(d.point||'')).toLowerCase(),body=(d.body||d.text||'').toLowerCase();
    if(anchor&&!hit(title+' '+body+' '+(d.code||'').toLowerCase(),anchor))return 0;
    const shared=qt.filter(t=>d.tags.includes(t));
    let lexical=0;
    for(const t of ts){const latin=/^[a-z_]/.test(t);lexical+=hit(title,t)?(latin?24:10):hit(body,t)?(latin?12:2):latin&&hit((d.code||'').toLowerCase(),t)?10:0;}
    // Generic Python vocabulary cannot make an uncovered query appear grounded.
    if(!shared.length&&lexical<10)return 0;
    let value=shared.reduce((sum,t)=>sum+(/[A-Z].*Error/.test(t)||t==='mutable-default'?45:['function','loop','condition','int','str'].includes(t)?5:16),0)+lexical;
    value+=qt.filter(t=>d.focus?.includes(t)).length*22;
    if(!isExercise)value-=Math.max(0,d.tags.length-shared.length)*0.8;
    if(d.kind==='error'&&qt.some(t=>t.endsWith('Error')&&d.tags.includes(t)))value+=35;
    if(!errorIntent)value+=d.kind==='error'?-35:d.kind==='course'?6:0;
    if(isExercise&&qt.length&&shared.length===0)return 0;
    // Exact identifier matches are valid even when absent from the alias table.
    return lexical>=10?Math.max(10,value):value;
   }
   const ranked=docs.map(d=>({d,s:score(d)})).filter(h=>h.s>=10).sort((a,b)=>b.s-a.s||a.d.id.localeCompare(b.d.id));
   // A library name appearing in a directory does not cover an unknown API detail.
   const partialOnly=qt.length===0&&latinTerms.length>1&&knownTerms.length<Math.ceil(latinTerms.length*0.6);
   const selected=partialOnly?[]:ranked.slice(0,5).map(h=>h.d);
   const rec=practice.map(d=>({d,s:score(d,true)})).filter(h=>h.s>=15).sort((a,b)=>b.s-a.s||a.d.difficulty-b.d.difficulty).slice(0,3).map(({d})=>{
    const {text,tags,...publicFields}=d;return publicFields;
   });
   const wantsPractice=/练习|习题|题目|找.{0,8}题|practice|exercises/i.test(q);
   const asksExplanation=/区别|不同|解释|是什么|为什么|怎么|如何|用法|对比|比较|报错|traceback|什么|\bvs\b/i.test(q);
   return {sources:selected,related:ranked.slice(0,9).map(h=>h.d),exercises:partialOnly?[]:rec,confidence:selected.length?'matched':'none',intent:wantsPractice&&!asksExplanation?'exercises':'question'};
  }
  function resolve(ids){return [...new Set(Array.isArray(ids)?ids:[])].filter(id=>byId.has(id)).map(id=>byId.get(id));}
  return {search,resolve};
 }
 return {create};
});
