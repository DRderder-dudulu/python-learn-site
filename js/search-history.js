/* Bounded device history. Callers supply the current account; drafts stay in memory. */
const SearchHistory=(()=>{
 const MAX=30,BUDGET=450000;
 const unique=()=>globalThis.crypto?.randomUUID?.()||Date.now().toString(36)+'-'+Math.random().toString(36).slice(2);
 function model(value){
  if(!value||typeof value!=='object'||Array.isArray(value))return null;
  const answer=typeof value.answer==='string'?value.answer.slice(0,12000):'',supplement=typeof value.supplement==='string'?value.supplement.slice(0,12000):'';
  if(!answer&&!supplement)return null;
  return {answer,supplement,sourceIds:Array.isArray(value.sourceIds)?value.sourceIds.filter(x=>typeof x==='string'&&x.length<=160).slice(0,12):[],unverified:value.unverified===true};
 }
 function entry(value){
  if(!value||typeof value.id!=='string'||!value.id||value.id.length>128||typeof value.question!=='string'||!value.question.trim()||value.question.length>4000)return null;
  const at=Number(value.at);if(!Number.isFinite(at)||at<=0||!Number.isFinite(new Date(at).getTime()))return null;
  return {id:value.id,question:value.question.trim(),at,model:model(value.model)};
 }
 function create({owner='guest',storage=()=>localStorage,now=()=>Date.now()}={}){
  const key='pyxst.search.history.v1:'+encodeURIComponent(owner);
  const store=typeof storage==='function'?storage:()=>storage;
  let memory=[],healthy=true,readable=true,knownRaw;
  function read(){
   let raw;
   try{raw=store().getItem(key);readable=true;}catch{readable=false;healthy=false;return memory;}
   if(raw===knownRaw)return memory;
   try{
    if(raw===null){memory=[];knownRaw=raw;healthy=true;return memory;}
    if(raw.length>BUDGET+1000)throw Error('Oversized history');
    const saved=JSON.parse(raw);if(!saved||!Array.isArray(saved.entries))throw Error('Invalid history');
    const seen=new Set();memory=saved.entries.slice(0,MAX).map(entry).filter(x=>x&&!seen.has(x.question)&&seen.add(x.question));
    knownRaw=raw;healthy=true;
   }catch{memory=[];knownRaw=raw;healthy=false;}
   return memory;
  }
  function write(){
   memory=memory.slice(0,MAX);const revision=unique();let raw=JSON.stringify({revision,entries:memory});
   while(memory.length&&raw.length>BUDGET){memory.pop();raw=JSON.stringify({revision,entries:memory});}
   if(!readable){healthy=false;return false;}
   try{store().setItem(key,raw);knownRaw=raw;healthy=true;return true;}catch{healthy=false;return false;}
  }
  return {
   key,
   list:()=>read().map(x=>({...x})),
   available:()=>healthy,
   record(question){const q=String(question||'').trim();if(!q||q.length>4000)return null;read();const id=unique();memory=[{id,question:q,at:now(),model:null},...memory.filter(x=>x.question!==q)];write();return id;},
   update(id,value){read();const found=memory.find(x=>x.id===id);if(!found)return false;found.model=model(value);return write();},
   clear(){read();memory=[];return write();},
   invalidate(){memory=[];knownRaw=undefined;}
  };
 }
 return {create};
})();
