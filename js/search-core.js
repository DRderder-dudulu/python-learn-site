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
  ['exception',/异常|报错|\b(?:errors?|exceptions?)\b|\btry\b|\bexcept\b|raise/i],['file',/读写|读取文件|打开文件|\bopen\b|with语句/i],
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
  (s.match(/[a-z_][a-z_0-9]*/g)||[]).filter(x=>x.length>1&&!['the','and','not','to','of','in','a','an','can','only','how','what','why','use','with','please','help','explain','about','difference','between','does','do','mean','meaning','purpose','usage','function','functions','vs','versus','compare'].includes(x)).forEach(x=>out.add(x));
  for(const run of s.match(/[\u4e00-\u9fff]+/g)||[]){if(run.length<2)continue;for(let i=0;i<run.length-1;i++)out.add(run.slice(i,i+2));}
  return [...out];
 }
 const hit=(text,token)=>/^[a-z_]/.test(token)?new RegExp('(^|[^a-z_0-9])'+token+'($|[^a-z_0-9])','i').test(text):text.includes(token);
 const errorNames=['TypeError','ValueError','NameError','UnboundLocalError','IndexError','KeyError','AttributeError','SyntaxError','IndentationError','ZeroDivisionError','FileNotFoundError','ModuleNotFoundError','ImportError','RuntimeError'];
 const labels={list:'列表',tuple:'元组',dict:'字典',set:'集合',str:'字符串',int:'整数',float:'浮点数',return:'return',print:'print',is:'is',equal:'==',thread:'线程',async:'协程与异步'};
 const compareRE=/区别|不同|比较|对比|差异|\bvs\b|difference|compare/i;
 const startsTerm=(text,term)=>text.replace(/^[^\p{L}\p{N}_]+/u,'').toLowerCase().startsWith(term);
 const functionList=text=>(String(text||'').match(/\b[a-z_]\w*\(\)/g)||[]).length>=7;
 function passages(value){
  const blocks=[...String(value||'').matchAll(/<(?:li|p|tr|h[234])\b[^>]*>([\s\S]*?)<\/(?:li|p|tr|h[234])>/gi)].map(m=>clean(m[1]));
  return [...new Set((blocks.length?blocks:String(value||'').split(/\n+/)).map(clean).filter(Boolean))];
 }
 function create({course=[],topics=[],exercises=[],errors=[]}){
  const docs=[],practice=[];
  // Some section titles (e.g. “定义与调用”) need explicit concept metadata.
  const focusBySection={'4.1':['function','return','print'],'4.2':['default','mutable-default'],'3.1':['list'],'3.2':['tuple'],'1.9':['is','equal']};
  function add(doc){doc.passages=passages(doc.body);doc.title=clean(doc.title);doc.body=clean(doc.body);doc.tags=tags(doc.title+' '+doc.body+' '+doc.code);doc.focus=[...new Set([...tags(doc.title),...focusBySection[doc.id.split(':').at(-1).replace('_','.')]||[]])];docs.push(doc);}
  for(const chapter of course)for(const sec of chapter.sections||[])add({id:`course:${chapter.id}:${sec.id}`,kind:'course',title:`§${sec.id} ${sec.title}`,url:`#/course/${chapter.id}/${sec.id}`,body:[sec.what,sec.use,...sec.points||[],sec.note].filter(Boolean).join('\n'),code:sec.code||''});
  for(const t of topics)add({id:'cheat:'+t.id,kind:'cheat',title:t.title,url:'#/cheatsheet/'+t.id,body:(t.desc||'')+' '+(t.html||''),code:t.code||''});
  for(const e of errors)add({id:'error:'+e.id,kind:'error',title:e.title,url:'#/errors/'+e.id,body:e.explain+'\n'+e.traceback,explanation:clean(e.explain),code:e.fix||''});
  for(const e of exercises){
   const text=clean(e.title+' '+e.point+' '+e.brief);
   practice.push({id:'exercise:'+e.id,title:e.title,goal:clean(e.brief),point:e.point,difficulty:e.diff,url:'#/exercise/'+e.id,tags:tags(text),text});
  }
  const byId=new Map(docs.map(d=>[d.id,d]));
  // Preserve module aliases and obvious built-in instance bindings when indexing APIs.
  // A method name occurring in a different object's documentation is not evidence.
  const qualifiedApis=new Set();
  for(const d of docs.filter(d=>d.kind!=='error')){
   const aliases=new Map();
   for(const m of d.code.matchAll(/\bimport\s+([a-z_][\w.]*)\s+as\s+([a-z_]\w*)/gi))aliases.set(m[2].toLowerCase(),m[1].toLowerCase());
   for(const m of d.code.matchAll(/^\s*([a-z_]\w*)\s*=\s*(\[|\{|["']|list\(|dict\(|set\(|tuple\(|str\()/gim)){
    const start=m[2],tail=d.code.slice(m.index+m[0].length).split('\n')[0];
    const type=start==='['?'list':start==='{'?(/^\s*}/.test(tail)||/^[^}]*:/.test(tail)?'dict':'set'):start==='"'||start==="'"?'str':start.slice(0,-1);
    aliases.set(m[1].toLowerCase(),type);
   }
   for(const m of (d.title+' '+d.body+' '+d.code).matchAll(/\b([a-z_]\w*(?:\.[a-z_]\w*)+)\b/gi)){
    const name=m[1].toLowerCase(),parts=name.split('.');qualifiedApis.add(name);
    if(aliases.has(parts[0]))qualifiedApis.add([aliases.get(parts[0]),...parts.slice(1)].join('.'));
   }
  }
  const matchesError=(d,name)=>d.kind==='error'&&d.title.match(/^([\w.]+)\s*[:：]/)?.[1].toLowerCase()===name.toLowerCase();
  const conceptSource=(list,target,targets)=>{
   const focused=list.filter(d=>d.focus.includes(target)&&!d.focus.some(t=>t!==target&&targets.includes(t)));
   const primary=focused.filter(d=>d.kind==='course');
   return primary.find(d=>d.title.replace(/^§[\d._]+\s*/,'').startsWith(labels[target]))||primary[0]||focused[0]||list.find(d=>d.focus.includes(target));
  };
  function search(question){
   const q=String(question||'').trim().slice(0,4000),qt=tags(q),ts=tokens(q);
   const latinTerms=ts.filter(t=>/^[a-z_]/.test(t));
   const termCounts=new Map(latinTerms.map(t=>[t,docs.filter(d=>hit((d.title+' '+d.body+' '+d.code).toLowerCase(),t)).length]));
   const knownTerms=latinTerms.filter(t=>termCounts.get(t)>0);
   const requestedTypes=[...q.matchAll(/\b([a-z_]\w*(?:\.[a-z_]\w*)*(?:error|exception)|[a-z_]\w*\.error)\b/gi)].map(m=>m[1]);
   const namedErrors=[...new Set([...requestedTypes.map(name=>errorNames.find(n=>n.toLowerCase()===name.toLowerCase())||name),...errorNames.filter(name=>hit(q.toLowerCase(),name.toLowerCase()))])];
   const requestedErrors=requestedTypes.map(name=>name.toLowerCase());
   const comparison=compareRE.test(q),targets=qt.filter(t=>Object.hasOwn(labels,t));
   const diagnostic=!comparison&&(/traceback|most recent call last|\b[a-z_][\w.]*error\s*[:：]/i.test(q)||namedErrors.length>0&&/not defined|no such file|out of range|invalid syntax|has no attribute/i.test(q));
   const identifiers=diagnostic?[]:latinTerms.filter(t=>!Object.hasOwn(labels,t)&&!['python','error','errors','exception','exceptions'].includes(t)&&!namedErrors.some(name=>name.toLowerCase()===t));
   const knownIdentifiers=identifiers.filter(t=>termCounts.get(t)>0);
   const anchor=diagnostic?null:knownIdentifiers.length?[...knownIdentifiers].sort((a,b)=>termCounts.get(a)-termCounts.get(b))[0]:qt.length===0&&knownTerms.length>1?[...knownTerms].sort((a,b)=>termCounts.get(a)-termCounts.get(b))[0]:null;
   const errorIntent=/traceback|error\b|exception|报错|出错|错误|异常|out of range|not defined|invalid syntax|cannot/i.test(q);
   const overview=errorIntent&&namedErrors.length===0&&comparison;
   const clarify=comparison&&!overview&&!namedErrors.length&&targets.length<2&&knownIdentifiers.length<2&&!(knownIdentifiers.length&&/(?:和|与|跟|\bvs\b)/i.test(q));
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
    for(const term of knownIdentifiers){if(hit(title,term))value+=45;if(hit(body,term))value+=20;}
    if(knownIdentifiers.length&&d.passages?.some(p=>knownIdentifiers.every(t=>hit(p.toLowerCase(),t))&&!functionList(p)))value+=35;
    if(knownIdentifiers.length&&d.passages?.some(p=>startsTerm(p,knownIdentifiers[0])&&knownIdentifiers.every(t=>hit(p.toLowerCase(),t))&&!functionList(p)))value+=45;
    if(functionList(d.body)&&d.passages?.every(p=>functionList(p)||!knownIdentifiers.some(t=>hit(p.toLowerCase(),t))))value-=20;
    if(!isExercise)value-=Math.max(0,d.tags.length-shared.length)*0.8;
    if(d.kind==='error'&&qt.some(t=>t.endsWith('Error')&&d.tags.includes(t)))value+=35;
    if(diagnostic&&namedErrors.some(name=>matchesError(d,name)))value+=100;
    if(!errorIntent)value+=d.kind==='error'?-80:d.kind==='course'?6:0;
    if(isExercise&&qt.length&&shared.length===0)return 0;
    // Exact identifier matches are valid even when absent from the alias table.
    return lexical>=10?Math.max(10,value):value;
   }
   const ranked=docs.map(d=>({d,s:score(d)})).filter(h=>h.s>=10).sort((a,b)=>b.s-a.s||a.d.id.localeCompare(b.d.id));
   // A library name appearing in a directory does not cover an unknown API detail.
   const apiText=q.replace(/https?:\/\/\S+/g,'');
   const explicitApiTerms=[...apiText.matchAll(/\b([a-z_]\w*)\s*\(/gi)].map(m=>m[1].toLowerCase());
   const qualifiedRequests=[];
   for(const m of apiText.matchAll(/\b([a-z_]\w*(?:\.[a-z_]\w*)+)\b/gi)){
    if(/\.(?:py|csv|txt|json|md)$/i.test(m[1]))continue;
    qualifiedRequests.push(m[1].toLowerCase());
    explicitApiTerms.push(...m[1].toLowerCase().split('.').slice(1));
   }
   const lacksCoverage=qt.length===0&&latinTerms.length>1&&knownTerms.length<Math.ceil(latinTerms.length*0.6);
   const unknownIdentifier=identifiers.some(t=>termCounts.get(t)===0&&t.includes('_'));
   const knownInDocs=term=>docs.some(d=>hit((d.title+' '+d.body+' '+d.code).toLowerCase(),term));
   const partialOnly=(!diagnostic&&(lacksCoverage||unknownIdentifier||explicitApiTerms.some(t=>!knownInDocs(t))||qualifiedRequests.some(name=>!qualifiedApis.has(name))))||requestedErrors.some(name=>!knownInDocs(name));
   let ordered=ranked.map(h=>h.d);
   if(overview||comparison&&namedErrors.length){
    const summary=byId.get('cheat:5_10');
    const related=overview?[byId.get('course:5:5.1'),byId.get('course:5:5.2')]:namedErrors.map(name=>ordered.find(d=>matchesError(d,name)));
    ordered=[summary,...related,...ordered.filter(d=>d.kind!=='error'||namedErrors.some(name=>matchesError(d,name)))].filter(Boolean);
   }else if(diagnostic&&namedErrors.length){
    const matching=ordered.filter(d=>namedErrors.some(name=>matchesError(d,name)));
    ordered=[matching[0],byId.get('cheat:5_10'),...matching.slice(1),...ordered].filter(Boolean);
   }else if(comparison&&targets.length>=2){
    const primary=targets.map(t=>conceptSource(ordered,t,targets)).filter(Boolean);
    ordered=[...primary,...ordered];
   }
   ordered=[...new Map(ordered.map(d=>[d.id,d])).values()];
   function focused(d){
    const parts=d.passages.map((p,i)=>({p,i,s:knownIdentifiers.reduce((n,t)=>n+(hit(p.toLowerCase(),t)?12:0),0)+ts.reduce((n,t)=>n+(hit(p.toLowerCase(),t)?1:0),0)-(functionList(p)?20:0)})).sort((a,b)=>b.s-a.s||a.i-b.i);
    const exact=knownIdentifiers.length?parts.filter(({p})=>knownIdentifiers.every(t=>hit(p.toLowerCase(),t))&&!functionList(p)):[];
    const relevant=exact.length&&!comparison?exact:knownIdentifiers.length?parts.filter(({p})=>knownIdentifiers.some(t=>hit(p.toLowerCase(),t))&&!functionList(p)):parts;
    const usable=relevant.filter(p=>p.s>0&&!functionList(p.p)).slice(0,4).sort((a,b)=>a.i-b.i).map(p=>p.p);
    const excerpt=(usable.length?usable:d.passages.slice(0,2)).join('\n').slice(0,2200);
    return {...d,excerpt};
   }
   const explained=knownIdentifiers.length?ordered.filter(d=>d.passages.some(p=>knownIdentifiers.every(t=>hit((d.title+' '+p).toLowerCase(),t))&&!functionList(p))):[];
   const candidates=explained.length?explained:ordered;
   const selected=partialOnly||clarify?[]:candidates.slice(0,5).map(focused);
   const rec=practice.map(d=>({d,s:score(d,true)})).filter(h=>h.s>=15).sort((a,b)=>b.s-a.s||a.d.difficulty-b.d.difficulty).slice(0,3).map(({d})=>{
    const {text,tags,...publicFields}=d;return publicFields;
   });
   const wantsPractice=/练习|习题|题目|找.{0,8}题|practice|exercises/i.test(q);
   const asksExplanation=/区别|不同|解释|是什么|为什么|怎么|如何|用法|对比|比较|报错|traceback|什么|\bvs\b/i.test(q);
   return {sources:selected,related:ordered.slice(0,9),exercises:partialOnly||clarify?[]:rec,confidence:selected.length?'matched':'none',intent:wantsPractice&&!asksExplanation?'exercises':'question',answerKind:clarify?'clarify':overview?'error-overview':comparison?'comparison':anchor?'api':errorIntent?'diagnosis':'topic',targets,namedErrors,identifiers:knownIdentifiers};
  }
  function answer(question,result=search(question)){
   if(result.answerKind==='clarify')return {answer:'你想比较哪两个或哪几个概念？请补充它们的名称，例如“列表和字典的区别”或“TypeError 和 ValueError 的区别”。',sourceIds:[]};
   if(!result.sources.length)return {answer:'本站暂未找到足够具体的资料，无法给出有依据的完整说明。请补充 API 名称、使用场景或最小代码；联网时可继续查看 AI 的资料外补充。',sourceIds:[]};
   if(result.answerKind==='error-overview'||result.answerKind==='comparison'&&result.namedErrors.length){
    const summary=byId.get('cheat:5_10');
    if(summary){
     const names=result.namedErrors.length?result.namedErrors:['TypeError','ValueError','NameError','IndexError','KeyError','AttributeError','SyntaxError','IndentationError','ZeroDivisionError'];
     const rows=names.map(name=>summary.passages.find(p=>p.startsWith(name+' '))).filter(Boolean);
     if(rows.length===names.length){const intro=result.namedErrors.length?'区别主要在触发条件：':'你没有指定具体类型，先比较 Python 常见异常。它们说明出错的类别，不是同一条报错的不同叫法：';
      return {answer:intro+'\n\n'+rows.map(row=>'• '+row).join('\n\n')+'\n\n记忆方法：TypeError 看类型，ValueError 看值；IndexError 看位置，KeyError 看键。'+(result.namedErrors.length?'':'如果你指的是另外几种 error，请补充名称。')+'\n\n实际排错再结合 traceback 最后一行和出错代码；用 try/except 捕获具体类型。',sourceIds:[summary.id,...result.sources.filter(d=>d.id==='course:5:5.1').map(d=>d.id)]};}
     const missing=names.filter(name=>!summary.passages.some(p=>p.startsWith(name+' ')));
     return {answer:'站内暂未充分覆盖 '+missing.join('、')+'，不能把只解释其中一方当成完整对比。'+(rows.length?'\n\n已核实的部分：\n'+rows.join('\n\n'):'')+'\n\n可补充具体代码，或联网查看 AI 的资料外解释。',sourceIds:rows.length?[summary.id]:[]};
    }
   }
   if(result.answerKind==='comparison'&&result.targets.length>=2){
    const used=[],sections=[];
    for(const target of result.targets){const d=conceptSource(result.sources,target,result.targets);if(!d)continue;const detail=d.passages.slice(0,2).join(' ');sections.push('**'+labels[target]+'**：'+detail);used.push(d.id);}
    if(sections.length>=2)return {answer:'把用途和操作方式分开看：\n\n'+sections.join('\n\n'),sourceIds:[...new Set(used)]};
   }
   const first=result.sources[0],terms=result.identifiers||[];
   if(result.answerKind==='diagnosis'&&result.namedErrors.length&&first.kind==='error'){
    const summary=byId.get('cheat:5_10'),row=summary?.passages.find(p=>p.startsWith(result.namedErrors[0]+' '));
    let text=(row?'异常类别：'+row+'\n\n':'')+'相关案例的排查思路：\n'+(first.explanation||first.passages[0])+'\n\n请核对你代码中的变量、路径或操作，不要直接照搬示例名称。';
    if(first.code&&first.code.length<=1200)text+='\n\n站内相关案例的示例写法：\n```python\n'+first.code+'\n```';
    return {answer:text,sourceIds:[...(row?[summary.id]:[]),first.id]};
   }
   if(terms.length&&!first.passages.some(p=>terms.some(t=>hit(p.toLowerCase(),t))&&!functionList(p)))return {answer:'本站资料目前仅提到这个名称，尚未覆盖你问的具体用法。不会把函数目录当成详细解释；联网时可查看 AI 补充，或说明你遇到的代码。',sourceIds:[]};
   const pieces=[],ids=[];
   for(const d of result.sources.slice(0,3)){
    if(terms.length&&!terms.every(t=>hit((d.title+' '+(d.excerpt||'')).toLowerCase(),t)))continue;
    if(!terms.length&&d!==first&&!d.focus.some(t=>first.focus.includes(t)))continue;
    const excerpt=d.excerpt||d.passages.slice(0,2).join('\n');
    if(!excerpt||pieces.some(p=>p.includes(excerpt)))continue;
    pieces.push(excerpt);ids.push(d.id);
    if(pieces.join('').length>1800)break;
   }
   let text=pieces.join('\n\n');
   if(first.code&&first.code.length<=1700&&(!terms.length||terms.some(t=>hit(first.code.toLowerCase(),t))))text+='\n\n```python\n'+first.code+'\n```';
   return {answer:text||first.excerpt||first.body.slice(0,800),sourceIds:ids.length?ids:[first.id]};
  }
  function resolve(ids){return [...new Set(Array.isArray(ids)?ids:[])].filter(id=>byId.has(id)).map(id=>byId.get(id));}
  return {search,resolve,answer};
 }
 return {create};
});
