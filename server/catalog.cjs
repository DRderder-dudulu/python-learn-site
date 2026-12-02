const fs=require('node:fs'),vm=require('node:vm'),path=require('node:path');
const {create}=require('../js/search-core.js');
function loadCatalog(){
 const root=path.resolve(__dirname,'..'),context=vm.createContext({});
 const html=fs.readFileSync(path.join(root,'index.html'),'utf8');
 for(const [,file] of html.matchAll(/src="(js\/[^"?]+)/g)){
  if(/^js\/(?:data-|course-|cheat-)[\w-]+\.js$/.test(file))vm.runInContext(fs.readFileSync(path.join(root,file),'utf8'),context);
 }
 return create(vm.runInContext('({course:COURSE,topics:CHEATSHEET_ALL,exercises:EXERCISES,errors:ERRORS})',context));
}
module.exports={loadCatalog};
