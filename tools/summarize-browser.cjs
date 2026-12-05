const fs=require('node:fs'),path=require('node:path');
const root=path.resolve(__dirname,'..');
const report=JSON.parse(fs.readFileSync(path.join(root,'test-results/browser-results.json'),'utf8'));
const tests=[];let logs='';
function collect(suite){for(const spec of suite.specs||[])for(const test of spec.tests||[]){const result=test.results.at(-1);tests.push({title:spec.title,status:result.status,duration_ms:result.duration});for(const item of result.stdout||[])logs+=item.text||'';}for(const child of suite.suites||[])collect(child);}
for(const suite of report.suites||[])collect(suite);
if(tests.length!==47 || tests.some(test=>test.status!=='passed') || report.errors?.length)throw Error('Browser acceptance is not fully passing');
logs=logs.replace(/\u001b\[[0-9;]*m/g,'');
const version=logs.match(/Chromium version:\s*([\d.]+)/)?.[1];if(!version)throw Error('Browser version missing');
const summary={checked_at:new Date().toISOString(),browser:'Chromium '+version,playwright:require('@playwright/test/package.json').version,site_path:'/python-learn-site/',test_environment:'Isolated desktop Chromium and mobile/touch emulation; persistent test profiles for process restart/native browser zoom',passed:tests.length,failed:0,weak_network:{latency_ms:300,download_kib_per_second:256,upload_kib_per_second:128,cold_dom_ready_ms:Number(logs.match(/Cold weak network DOM ready ms\s*(\d+)/)?.[1])},tests};
const dir=path.join(root,'docs/verification');fs.mkdirSync(path.join(dir,'screenshots'),{recursive:true});fs.writeFileSync(path.join(dir,'browser-check.json'),JSON.stringify(summary,null,2)+'\n');
for(const name of ['desktop-progress.png','mobile-exercise.png','zoom-400.png','offline-restart.png','search-desktop.png','search-mobile-320.png','search-mobile-390.png','account-login-pending.png','account-menu-desktop.png','account-checkin-mobile-320.png','account-checkin-mobile-390.png','account-ui-search.png'])fs.copyFileSync(path.join(root,'test-results',name),path.join(dir,'screenshots',name));
console.log(JSON.stringify({passed:summary.passed,browser:summary.browser,weak_network:summary.weak_network}));
