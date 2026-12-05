/* Search homepage: deterministic recommendations, optional AI, recoverable local state. */
const SearchUI=(()=>{
 const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
 let catalog,state={draft:'',question:'',model:null},active=null,host=null,mountVersion=0;
 const ownerOf=user=>user?.userId?'user:'+user.userId:'guest';
 let owner=ownerOf(typeof AUTH!=='undefined'?AUTH.user():null),history=SearchHistory.create({owner});
 let historyOpen=false,historyFilter='';
 function engine(){return catalog||(catalog=SearchCore.create({course:COURSE,topics:CHEATSHEET_ALL,exercises:EXERCISES,errors:ERRORS}));}
 function persist(){drawHistory();notice();}
 function notice(){const note=host?.querySelector('#search-persistence');if(note)note.textContent=history.available()?'历史仅保存在此浏览器，按账号区分，最多 30 条。刷新会清空当前搜索；使用站内 AI 时，问题仍按服务规则记录。':'此浏览器无法保存或读取搜索历史；记录暂留本页，刷新后可能丢失或恢复旧记录。搜索仍可使用。';}
 function drawHistory(){
  const list=host?.querySelector('#search-history-list');if(!list)return;
  const focused=list.contains(document.activeElement)?document.activeElement.closest('.search-history-item')?.dataset.historyId:null;
  const listOwner=owner;
  const all=history.list(),query=historyFilter.trim().toLowerCase(),shown=all.filter(x=>x.question.toLowerCase().includes(query));
  host.querySelector('#search-history-count').textContent=query?`${shown.length} / ${all.length} 条`:`${all.length} 条 · 最多 30 条`;
  list.innerHTML=shown.length?shown.map((item,index)=>`<li><button type="button" class="search-history-item" data-history-index="${index}" data-history-id="${esc(item.id)}"><span class="search-history-question">${esc(item.question)}</span><time datetime="${new Date(item.at).toISOString()}">${esc(new Date(item.at).toLocaleString('zh-CN',{month:'2-digit',day:'2-digit',hour:'2-digit',minute:'2-digit'}))}</time><span class="search-history-open" aria-hidden="true">查看</span></button></li>`).join(''):`<li class="search-history-empty">${all.length?'没有找到符合关键词的记录。':'还没有搜索记录。提交问题后会自动保存在本机。'}</li>`;
  list.querySelectorAll('.search-history-item').forEach(button=>button.addEventListener('click',()=>{
   if(!syncIdentity(listOwner))return;
   const id=shown[Number(button.dataset.historyIndex)]?.id,item=history.list().find(x=>x.id===id);if(!item){drawHistory();status('记录已更新，请重新选择。');return;}
   cancel('');state={draft:item.question,question:item.question,model:item.model,entryId:item.id};host.querySelector('#qa-input').value=item.question;draw();setHistoryOpen(false);status('已打开历史回答，未重新请求 AI。');
   const heading=host.querySelector('#answer-heading');heading?.setAttribute('tabindex','-1');heading?.focus({preventScroll:true});heading?.scrollIntoView({block:'start'});
  }));if(focused){const target=[...list.querySelectorAll('.search-history-item')].find(button=>button.dataset.historyId===focused);(target||host.querySelector('#search-history-filter')).focus({preventScroll:true});}notice();
 }
 function setHistoryOpen(open,focus=false){
  if(!syncIdentity())return;
  historyOpen=open;const panel=host?.querySelector('#search-history'),toggle=host?.querySelector('#search-history-toggle');if(!panel||!toggle)return;
  panel.hidden=!open;toggle.setAttribute('aria-expanded',String(open));
  if(open){historyFilter='';host.querySelector('#search-history-filter').value='';drawHistory();if(focus){const heading=host.querySelector('#search-history-heading');heading.setAttribute('tabindex','-1');heading.focus({preventScroll:true});panel.scrollIntoView({block:'nearest'});}}
  else if(focus)toggle.focus();
 }
 function applyIdentity(user){
  const next=ownerOf(user);if(next===owner)return;
  cancel('');owner=next;history=SearchHistory.create({owner});state={draft:'',question:'',model:null};historyOpen=false;historyFilter='';
  document.querySelectorAll('.search-return').forEach(node=>node.remove());
  if(host){host.querySelector('#qa-input').value='';draw();host.querySelector('#search-history').hidden=true;host.querySelector('#search-history-toggle').setAttribute('aria-expanded','false');drawHistory();status('账号已切换，当前搜索已清空。');}
 }
 function syncIdentity(expected=owner){if(typeof AUTH!=='undefined')applyIdentity(AUTH.user());return owner===expected;}
 if(typeof AUTH!=='undefined')AUTH.onChange(applyIdentity);
 window.addEventListener('storage',event=>{
  if(!syncIdentity())return;
  if(event.key===history.key||event.key===null){history.invalidate();if(!history.list().length&&state.question){cancel('');state={draft:'',question:'',model:null};document.querySelectorAll('.search-return').forEach(node=>node.remove());if(host){host.querySelector('#qa-input').value='';draw();status('搜索历史已在其他页面清空。');}}drawHistory();}
 });
 const hasSiteAI=()=>window.PYTHON_SITE_CONFIG?.supabaseAI!==false&&typeof BACKEND!=='undefined'&&BACKEND.ready();
 async function askSiteAI(question,sources,signal){
  const response=await BACKEND.llmAsk(question,sources.map(d=>({id:d.id,title:d.title,kind:d.kind,body:d.excerpt||d.body,code:d.code})),{signal});
  const data=response.data;
  if(response.status>=400||!data?.ok){
   const error=String(data?.error||'');
   const message=['llm_disabled','disabled'].includes(error)?'站内 AI 尚未启用，请站长开启服务；站内解释已保留。':response.status===429||error==='rate_limited'?'AI 请求次数达到限制，请稍后重试；站内解释已保留。':error==='upstream_401'||error==='upstream_403'?'AI 上游鉴权失败，请站长核对密钥；站内解释已保留。':error==='upstream_402'?'AI 上游余额或额度不足，请站长检查账户；站内解释已保留。':error==='upstream_429'?'AI 上游限流或繁忙，请稍后重试；站内解释已保留。':/^upstream_(?:5\d\d|408)$/.test(error)?'AI 上游暂不可用或等待超时，请稍后重试；站内解释已保留。':'AI 服务暂不可用，站内解释已保留。';
   throw Object.assign(new Error(message),{userMessage:message});
  }
  if(data.answer&&typeof data.answer==='object')return data.answer;
  if(typeof data.answer!=='string'||!data.answer.trim()||data.answer.length>24000)throw Error('回答格式异常');
  try{const parsed=JSON.parse(data.answer);if(parsed&&!Array.isArray(parsed)&&typeof parsed==='object'&&('answer' in parsed||'supplement' in parsed))return parsed;}catch{}
  return {answer:'',supplement:data.answer,sourceIds:[],unverified:true};
 }
 const loading=label=>`<span class="code-loader" aria-hidden="true"><span>{</span><i></i><span>}</span></span><span>${esc(label)}</span>`;
 function status(message,busy=false){const el=host?.querySelector('#search-status');if(el){el.innerHTML=busy?loading(message):esc(message);el.classList.toggle('is-loading',busy);}host?.querySelector('#search-form')?.setAttribute('aria-busy',String(busy));const send=host?.querySelector('#qa-send');if(send)send.disabled=busy;const cancel=host?.querySelector('#search-cancel');if(cancel)cancel.hidden=!busy;}
 function localReply(question,result){
  if(result.intent==='exercises')return {answer:result.exercises.length?'已按题目的知识点整理相关练习。先阅读下方目标与难度，再选择一题动手；需要时可从相关知识卡片复习。':'暂未找到直接相关的练习。可以补充具体语法名称，或进入学习中心选择章节。',sourceIds:[]};
  if(/列表|\blist\b/i.test(question)&&/元组|\btuple\b/i.test(question)&&/区别|不同|比较|对比|\bvs\b/i.test(question))return {answer:'列表 list 可增删改，适合会变化的数据；元组 tuple 的元素引用不能替换，适合固定结构。元组中若有列表，该列表本身仍可修改。两者都支持索引、切片和遍历。\n\n```python\nitems = [1, 2]\nitems.append(3)\npair = (1, 2)\nprint(items, pair)\n```',sourceIds:['course:3:3.1','course:3:3.2']};
  if(/\bis\b/.test(question)&&question.includes('=='))return {answer:'== 比较值是否相等；is 判断是否为同一个对象。两个列表可以内容相等，但仍是不同对象。判断 None 用 is None；比较数字或字符串的值通常用 ==。\n\n```python\na = [1]\nb = [1]\nprint(a == b)  # True\nprint(a is b)  # False\n```',sourceIds:['course:1:1.9']};
  if(/默认参数|默认值/.test(question)&&/列表|\blist\b|可变|字典/i.test(question))return {answer:'默认参数在定义函数时计算一次，不会在每次调用时重新创建。把列表或字典作为默认值并修改它，会让后续调用继续使用同一个对象。通常以 None 作为默认值，在函数内部为本次调用创建新容器。\n\n```python\ndef append_item(value, items=None):\n    if items is None:\n        items = []\n    items.append(value)\n    return items\n\nprint(append_item(1))  # [1]\nprint(append_item(2))  # [2]\n```',sourceIds:['course:4:4.2']};
  if(/\breturn\b/.test(question)&&/\bprint\b/.test(question))return {answer:'return 把结果交给函数的调用方，并结束本次函数调用；print 把内容显示在屏幕上。只打印而没有 return 的函数会返回 None。判题需要返回值时，应使用 return。\n\n```python\ndef double(n):\n    return n * 2\n\nvalue = double(3)\nprint(value)  # 6\n```',sourceIds:['course:4:4.1']};
  return engine().answer(question,result);
 }
 function normalizeReply(reply,result){
  if(!reply||typeof reply!=='object')throw Error('回答格式异常');
  let answer=typeof reply.answer==='string'?reply.answer.slice(0,12000):'',supplement=typeof reply.supplement==='string'?reply.supplement.slice(0,12000):'';
  const allowed=new Set(result.sources.map(d=>d.id));
  const sourceIds=reply.unverified===true?[]:[...new Set(Array.isArray(reply.sourceIds)?reply.sourceIds:[])].filter(id=>allowed.has(id));
  if(!sourceIds.length){supplement=[answer,supplement].filter(Boolean).join('\n\n');answer='';}
  if(!answer&&!supplement)throw Error('没有收到有效回答');
  return {answer,supplement,sourceIds:answer?sourceIds:[],unverified:reply.unverified===true};
 }
 function knowledgeCard(d){return `<a class="search-link-card" href="${esc(d.url)}"><span class="search-kind">${d.kind==='course'?'课程小节':d.kind==='error'?'报错解析':'知识速查'}</span><strong>${esc(d.title)}</strong><span class="search-link-hint">打开查看</span></a>`;}
 function draw(){
  const log=host?.querySelector('#qa-log');if(!log)return;
  if(!state.question){log.innerHTML='';return;}
  const result=engine().search(state.question);let reply;
  if(result.intent==='exercises')state.model=null;
  try{reply=state.model?normalizeReply(state.model,result):localReply(state.question,result);}catch{state.model=null;reply=localReply(state.question,result);}
  if(state.model&&!reply.answer){const local=localReply(state.question,result);reply={...reply,answer:local.answer,sourceIds:local.sourceIds,localFirst:true};}
  const used=engine().resolve(reply.sourceIds),usedIds=new Set(used.map(d=>d.id));
  const related=result.related.filter(d=>!usedIds.has(d.id)).slice(0,3);
  log.innerHTML=`<section class="card search-answer" aria-labelledby="answer-heading"><p class="search-eyebrow">${reply.localFirst?'站内解释与 AI 补充':state.model?'AI 整理':'站内资料整理'}</p><h2 id="answer-heading">${esc(state.question)}</h2>
   ${reply.answer?`<div class="answer-prose">${QA.renderMd(reply.answer)}</div>`:''}
   ${reply.supplement?`<section id="search-supplement" class="model-supplement"><h3>${reply.unverified?'AI 回答（引用未核验）':'大模型知识补充'}</h3><p class="muted">${reply.unverified?'当前接口未返回可核验的引用，相关站内资料请见下方卡片。':'以下内容来自模型已有知识，本站资料未充分覆盖；可结合示例验证。'}</p><div class="answer-prose">${QA.renderMd(reply.supplement)}</div></section>`:''}
   <section id="search-sources"><h3>${reply.localFirst?'站内解释的依据':'本次回答依据'}</h3>${used.length?`<div class="search-card-grid">${used.map(knowledgeCard).join('')}</div>`:'<p class="muted">本次没有引用站内资料。</p>'}</section>
   </section>
   <section id="search-related" aria-labelledby="related-heading"><h2 id="related-heading">继续了解</h2><p class="muted">以下是相关知识，未必被本次回答引用。</p>${related.length?`<div class="search-card-grid">${related.map(knowledgeCard).join('')}</div>`:'<p class="muted">暂未找到相关站内知识。</p>'}</section>
   <section id="search-exercises" aria-labelledby="exercises-heading"><h2 id="exercises-heading">用练习检验理解</h2><p class="muted">先看目标，再动手写；提示与参考答案在题目页按需查看。</p>${result.exercises.length?`<div class="search-card-grid">${result.exercises.map(e=>`<a class="search-link-card" href="${esc(e.url)}"><span class="search-kind">${'★'.repeat(Math.min(3,Math.max(1,e.difficulty)))} · ${e.difficulty===1?'入门':e.difficulty===2?'基础':'进阶'}</span><strong>${esc(e.title)}</strong><span>${esc(e.goal)}</span><span class="search-link-hint">开始练习</span></a>`).join('')}</div>`:'<p class="muted">暂未找到直接相关的练习。可换成更具体的知识点。</p>'}</section>`;
  log.querySelectorAll('.answer-prose pre').forEach(pre=>{
   const button=document.createElement('button');button.type='button';button.className='search-run';button.textContent='在运行场试试';
   button.addEventListener('click',()=>sendToPlayground(pre.textContent));pre.insertAdjacentElement('afterend',button);
  });
 }
 function cancel(message='已停止 AI 请求，站内结果已保留。'){
  if(active){const request=active;active=null;clearTimeout(request.timer);request.controller.abort();}
  if(host)status(message);
  const retry=host?.querySelector('#search-retry');if(retry)retry.hidden=true;
 }
 async function submit(question){
  if(!syncIdentity())return;
  const q=String(question||'').trim();if(!q){cancel('');status('请输入问题、代码或报错原文。');host.querySelector('#qa-input').focus();return;}
  if(q.length>4000){cancel('');status('问题最多 4000 字，请保留关键代码和报错。');return;}
  cancel('');state={draft:q,question:q,model:null,entryId:history.record(q)};persist();draw();
  const input=host.querySelector('#qa-input');input.value=q;
  const result=engine().search(q),settings=QA.llmSettings();
  if(result.intent==='exercises'){status('练习已整理。题目页可按需查看提示与参考答案。');return;}
  if(result.answerKind==='clarify'){status('请先补充要比较的名称，再整理对应资料。');return;}
  const endpoint=window.PYTHON_SITE_CONFIG?.answerEndpoint;
  const personal=Boolean(settings.enabled&&settings.key);
  const siteAI=!personal&&!endpoint&&hasSiteAI();
  if(navigator.onLine===false){status('当前离线，已使用站内资料。联网后可重新搜索获取 AI 补充。');return;}
  if(!endpoint&&!personal&&!siteAI){status('站内检索已完成。AI 补充服务等待站长连接。');return;}
  if(siteAI&&q.length>500){status('当前站内 AI 接口最多处理 500 字；问题已保留，可缩短后重试。');return;}
  const request={controller:new AbortController(),timer:null,owner,entryId:state.entryId};active=request;
  request.timer=setTimeout(()=>{if(active===request&&syncIdentity(request.owner)){cancel('AI 回答等待超时，站内解释已保留；可点击重试。');host.querySelector('#search-retry').hidden=false;}},60000);
  status(result.sources.length?'已找到站内资料，正在生成 AI 回答…':'站内资料不足，正在请求大模型知识补充…',true);
  try{
   let reply;
   if(personal)reply=await QA.askStructured(q,result.sources,{signal:request.controller.signal});
   else if(siteAI)reply=await askSiteAI(q,result.sources,request.controller.signal);
   else{
    const url=new URL(endpoint,location.href);
    if(url.protocol!=='https:'&&!(url.protocol==='http:'&&['localhost','127.0.0.1'].includes(url.hostname)))throw Error('智能服务地址需要 HTTPS');
    const response=await fetch(url.href,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({question:q}),signal:request.controller.signal,credentials:'omit',cache:'no-store'});
    if(!response.ok)throw Error(response.status===429?'请求较多，请稍后重试':'智能补充服务暂时不可用');
    const text=await response.json();reply=text;
   }
   if(active!==request||!host?.isConnected||!syncIdentity(request.owner))return;
   if(!history.list().length){cancel('搜索历史已在其他页面清空。');state={draft:'',question:'',model:null};host.querySelector('#qa-input').value='';draw();return;}
   state.model=normalizeReply(reply,result);history.update(request.entryId,state.model);persist();draw();status('回答已整理，可查看依据或开始练习。');
  }catch(error){if(active===request&&syncIdentity(request.owner)){status(error.userMessage||(error.code==='timeout'?'AI 等待超时，站内解释已保留；可点击重试。':error.code==='invalid_response'?'AI 返回格式异常，站内解释已保留；可稍后重试。':error.code==='network'?'AI 连接失败，请检查网络或稍后重试；站内解释已保留。':'AI 补充暂时不可用，已保留站内解释；可点击重试。'));host.querySelector('#search-retry').hidden=false;}}
  finally{if(active===request){active=null;clearTimeout(request.timer);const message=host?.querySelector('#search-status')?.textContent||'';status(message);}}
 }
 function mount(root,{focusAnswer=false}={}){
  dispose();host=root;const version=++mountVersion;
  host.innerHTML=`<section class="search-hero"><p class="search-eyebrow">PYTHON 新手学堂</p><h1>Python 智能搜索</h1><p class="search-lead">把不懂的，变成下一步。</p><p class="muted">问知识、贴代码、查报错。先理解，再跳到相关课程和练习。</p>
   <form id="search-form" class="card search-composer" autocomplete="off"><label for="qa-input">你的 Python 问题</label><textarea id="qa-input" rows="3" maxlength="4000" autocomplete="off" placeholder="例如：return 和 print 有什么区别？给我一道练习" aria-describedby="search-help" spellcheck="false">${esc(state.draft)}</textarea><div class="search-actions"><span id="search-help" class="muted">Enter 搜索 · Shift + Enter 换行</span><button id="search-cancel" type="button" hidden>停止生成</button><button id="qa-send" class="run-btn" type="submit">开始搜索</button></div>
   <div id="search-status" class="search-status" role="status" aria-live="polite"></div><button id="search-retry" type="button" hidden>重试 AI</button></form>
   <div class="search-examples" aria-label="试试这些问题">${['return 和 print 有什么区别？','列表和元组的区别','TypeError: can only concatenate str (not int) to str','找几道装饰器练习'].map(q=>`<button type="button" class="qa-chip">${esc(q)}</button>`).join('')}</div>
   <p class="search-entry-links"><a class="entry-btn entry-primary" href="#/learn">按路线进入学习中心<span class="entry-arrow" aria-hidden="true">→</span></a><a class="entry-btn entry-ghost" href="#/cheatsheet">浏览知识速查<span class="entry-arrow" aria-hidden="true">→</span></a></p></section>
   <div id="qa-log"></div><div class="search-preferences"><p id="search-persistence" class="muted"></p><div class="search-record-actions"><button id="search-history-toggle" type="button" aria-controls="search-history" aria-expanded="false">搜索历史</button><button id="search-clear" type="button">清空搜索记录</button></div><a href="#/ai-settings">个人接口设置（可选）</a></div>
   <section id="search-history" class="card search-history" aria-labelledby="search-history-heading" hidden><div class="search-history-head"><h2 id="search-history-heading">搜索历史</h2><button id="search-history-close" type="button" aria-label="收起搜索历史">收起</button></div><p id="search-history-count" class="muted" role="status" aria-live="polite"></p><label for="search-history-filter">查找历史问题</label><input id="search-history-filter" type="search" maxlength="120" autocomplete="off" placeholder="输入关键词，例如 vars 或列表"><ol id="search-history-list"></ol></section>`;
  host.querySelector('#search-form').addEventListener('submit',e=>{e.preventDefault();submit(host.querySelector('#qa-input').value);});
  const input=host.querySelector('#qa-input');
  input.addEventListener('keydown',e=>{if(e.key==='Enter'&&!e.shiftKey&&!e.isComposing){e.preventDefault();submit(input.value);}});
  input.addEventListener('input',()=>{state.draft=input.value;});
  host.querySelectorAll('.qa-chip').forEach(button=>button.addEventListener('click',()=>submit(button.textContent)));
  host.querySelector('#search-cancel').addEventListener('click',()=>cancel());
  host.querySelector('#search-retry').addEventListener('click',()=>submit(input.value));
  host.querySelector('#search-clear').addEventListener('click',()=>{if(!syncIdentity())return;cancel('');state={draft:'',question:'',model:null};input.value='';const cleared=history.clear();try{localStorage.removeItem('pyxst.search.v1');}catch{}historyFilter='';host.querySelector('#search-history-filter').value='';persist();draw();status(cleared?'本机当前账号的搜索记录已清空。':'本页搜索已清空，但无法清除浏览器存储；刷新可能恢复旧记录。');input.focus();});
  host.querySelector('#search-history-toggle').addEventListener('click',()=>setHistoryOpen(!historyOpen,true));
  host.querySelector('#search-history-close').addEventListener('click',()=>setHistoryOpen(false,true));
  host.querySelector('#search-history-filter').addEventListener('input',event=>{if(!syncIdentity())return;historyFilter=event.target.value;drawHistory();});
  host.querySelector('#search-history').addEventListener('keydown',event=>{if(event.key==='Escape'){event.preventDefault();setHistoryOpen(false,true);}});
  setHistoryOpen(historyOpen);
  draw();persist();
  status(state.question?'已恢复上次搜索，可继续学习或修改问题。':window.PYTHON_SITE_CONFIG?.answerEndpoint||hasSiteAI()?'站内资料优先，AI 服务可用时提供补充。':'站内搜索可直接使用；AI 补充等待站长连接服务。');
  if(focusAnswer&&state.question)queueMicrotask(()=>{if(host!==root||version!==mountVersion)return;const heading=root.querySelector('#answer-heading');heading?.setAttribute('tabindex','-1');heading?.focus({preventScroll:true});heading?.scrollIntoView({block:'start'});});
 }
 function dispose(){if(active)cancel();host=null;mountVersion++;}
 function returnLink(){return syncIdentity()&&state.question?`<aside class="search-return"><a href="#/qa">返回搜索结果</a><span>${esc(state.question)}</span></aside>`:'';}
 return {mount,dispose,returnLink};
})();
