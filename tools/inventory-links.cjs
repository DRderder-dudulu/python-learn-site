const fs=require('fs'),vm=require('vm'),path=require('path');
const {JSDOM}=require('jsdom');
const root=path.resolve(__dirname,'..');
const html=fs.readFileSync(path.join(root,'index.html'),'utf8');
const dom=new JSDOM(html.replace(/<script[\s\S]*?<\/script>/g,''),{url:'https://drderder-dudulu.github.io/python-learn-site/',runScripts:'outside-only'});
const w=dom.window;w.scrollTo=()=>{};w.HTMLElement.prototype.scrollIntoView=()=>{};w.requestIdleCallback=()=>{};
vm.runInContext('const PyRunner={ensure:async()=>{}}',dom.getInternalVMContext());
for(const [,file] of html.matchAll(/src="(js\/[^"?]+)/g)) if(file!=='js/pyrunner.js') vm.runInContext(fs.readFileSync(path.join(root,file),'utf8'),dom.getInternalVMContext());
const routes=w.eval('["#/","#/learn","#/errors","#/qa","#/ai-settings","#/me","#/exercises","#/cheatsheet",...COURSE.map(l=>"#/course/"+l.id),...CHEATSHEET_ALL.map(t=>"#/cheatsheet/"+t.id),...PROJECTS.map(p=>"#/project/"+p.id)]');
const links=new Map();for(const route of routes){w.location.hash=route;w.render();for(const a of w.document.querySelectorAll('a[href^="http"]')){const url=a.href;if(!links.has(url))links.set(url,[]);links.get(url).push(route);}}
fs.mkdirSync(path.join(root,'docs/verification'),{recursive:true});fs.writeFileSync(path.join(root,'docs/verification/external-links.json'),JSON.stringify([...links].map(([url,pages])=>({url,pages:[...new Set(pages)]})),null,2));console.log('External links:',links.size);dom.window.close();
