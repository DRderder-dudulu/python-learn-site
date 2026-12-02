const {loadCatalog}=require('./catalog.cjs');
const {createAnswerService,createApiServer}=require('./answer.cjs');
const apiBase=process.env.AI_API_BASE||'https://api.deepseek.com/v1';
if(new URL(apiBase).protocol!=='https:')throw Error('生产模型接口必须使用 HTTPS');
const service=createAnswerService({catalog:loadCatalog(),apiKey:process.env.AI_API_KEY,apiBase,model:process.env.AI_MODEL||'deepseek-chat'});
const allowedOrigins=(process.env.ALLOWED_ORIGINS||'https://drderder-dudulu.github.io').split(',').map(s=>s.trim()).filter(Boolean);
createApiServer({service,allowedOrigins}).listen(Number(process.env.PORT)||8787,process.env.HOST||'127.0.0.1',()=>console.log('Python answer service started; AI configured:',service.configured));
