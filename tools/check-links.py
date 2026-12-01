import concurrent.futures,json,urllib.request,urllib.error,time
from pathlib import Path
from datetime import datetime,timezone
root=Path(__file__).resolve().parent.parent
links=json.loads((root/'docs/verification/external-links.json').read_text(encoding='utf-8'))
def check(item):
 url=item['url'];result={'url':url,'pages':item['pages']}
 for attempt in range(2):
  try:
   req=urllib.request.Request(url,headers={'User-Agent':'Mozilla/5.0 (compatible; learning-site-link-check/1.0)'})
   with urllib.request.urlopen(req,timeout=15) as r:
    body=r.read(3000000).decode('utf-8',errors='replace');status=r.status;final=r.url
   result.update(status=status,final_url=final,outcome='ok')
   fragment=urllib.parse.urlsplit(url).fragment
   if fragment:
    import html,re
    ids=set(html.unescape(x) for x in re.findall(r'(?:id|name)=[\"\x27]([^\"\x27]+)',body))
    result['fragment_found']=urllib.parse.unquote(fragment) in ids
   return result
  except urllib.error.HTTPError as e:result.update(status=e.code,outcome='broken' if e.code in (404,410) else 'unverified',error=str(e))
  except Exception as e:result.update(outcome='unverified',error=str(e))
 return result
with concurrent.futures.ThreadPoolExecutor(max_workers=12) as pool:results=list(pool.map(check,links))
report={'checked_at':datetime.now(timezone.utc).isoformat(),'total':len(results),'results':results}
(root/'docs/verification/link-check.json').write_text(json.dumps(report,ensure_ascii=False,indent=2),encoding='utf-8')
print(json.dumps({outcome:sum(r['outcome']==outcome for r in results) for outcome in ['ok','broken','unverified']}))
for r in results:
 if r['outcome']!='ok' or r.get('fragment_found') is False:print(json.dumps(r,ensure_ascii=False))
