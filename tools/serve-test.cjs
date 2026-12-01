const http=require('node:http'),fs=require('node:fs'),path=require('node:path'),{execFileSync}=require('node:child_process');
const ROOT=path.resolve(__dirname,'..'),PREFIX='/python-learn-site/';
const mime={'.html':'text/html; charset=utf-8','.js':'application/javascript; charset=utf-8','.css':'text/css; charset=utf-8','.json':'application/json','.wasm':'application/wasm','.zip':'application/zip','.csv':'text/csv; charset=utf-8','.py':'text/plain; charset=utf-8'};
function publishedFiles(){return new Set(execFileSync('git',['ls-files','-z','--cached','--others','--exclude-standard','--','index.html','sw.js','offline-manifest.js','js','css','libs','assets'],{cwd:ROOT,encoding:'utf8'}).split('\0').filter(Boolean));}
function createServer(root=ROOT,files=publishedFiles()){
 return http.createServer((req,res)=>{
  const pathname=decodeURIComponent(new URL(req.url,'http://localhost').pathname);
  if(pathname==='/'){res.writeHead(302,{Location:PREFIX});return res.end();}
  if(!pathname.startsWith(PREFIX)){res.writeHead(404);return res.end();}
  const relative=pathname.slice(PREFIX.length)||'index.html',file=path.resolve(root,relative);
  if(!file.startsWith(path.resolve(root)+path.sep)||!files.has(relative)){res.writeHead(404);return res.end();}
  fs.stat(file,(error,stat)=>{
   if(error||!stat.isFile()){res.writeHead(404);return res.end();}
   res.writeHead(200,{'Content-Type':mime[path.extname(file)]||'application/octet-stream','Content-Length':stat.size,'Cache-Control':'no-cache'});
   if(req.method==='HEAD')res.end();else fs.createReadStream(file).pipe(res);
  });
 });
}
module.exports={createServer,publishedFiles};
if(require.main===module)createServer().listen(8766,'127.0.0.1',()=>console.log('Test site http://127.0.0.1:8766'+PREFIX));
