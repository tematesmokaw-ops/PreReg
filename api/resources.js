function decodeHtml(value=''){return value.replace(/&amp;/g,'&').replace(/&quot;/g,'"').replace(/&#39;|&#x27;/g,"'").replace(/&lt;/g,'<').replace(/&gt;/g,'>').replace(/<[^>]*>/g,'').replace(/&#(\d+);/g,(_,n)=>String.fromCodePoint(Number(n))).trim();}
function official(url){try{const h=new URL(url).hostname.toLowerCase();return h.endsWith('.gov')||h==='gov'||h.endsWith('.myflorida.com')||h==='myflorida.com'||h.endsWith('.fldoe.org')||h==='fldoe.org'||h.endsWith('.k12.fl.us')||h.endsWith('.myflfamilies.com')||h==='flsenate.gov'||h.endsWith('.flsenate.gov')||h==='floridahealth.gov'||h.endsWith('.floridahealth.gov');}catch{return false;}}
function unwrap(href){try{const u=new URL(href,'https://html.duckduckgo.com');if(u.searchParams.has('uddg'))return u.searchParams.get('uddg');return u.toString();}catch{return '';}}
const curated=[
 {title:'Florida APD — Agency information and services',url:'https://apd.myflorida.com/',snippet:'Official Florida Agency for Persons with Disabilities information and service resources.',domain:'apd.myflorida.com',source:'Official resource'},
 {title:'Florida DOE — Requesting student records',url:'https://www.fldoe.org/newsroom/public-records-requests.stml',snippet:'Florida DOE explains that student education records are held by the school district where the student attended, not by the state Department of Education.',domain:'fldoe.org',source:'Official resource'},
 {title:'Florida DOE — School district contacts',url:'https://www.fldoe.org/accountability/data-sys/school-dis-data/superintendents.stml',snippet:'Official directory of Florida school district contacts.',domain:'fldoe.org',source:'Official resource'},
 {title:'Florida DOE — K-12 public schools',url:'https://www.fldoe.org/schools/k-12-public-schools/',snippet:'Official public school information and district contact guidance.',domain:'fldoe.org',source:'Official resource'}
];
function parseBing(xml){
 const results=[],items=xml.match(/<item>[\s\S]*?<\/item>/gi)||[];
 for(const item of items){const title=item.match(/<title>([\s\S]*?)<\/title>/i)?.[1]||'',link=item.match(/<link>([\s\S]*?)<\/link>/i)?.[1]||'',desc=item.match(/<description>([\s\S]*?)<\/description>/i)?.[1]||'';const url=decodeHtml(link),name=decodeHtml(title);if(!official(url)||!name)continue;let domain='';try{domain=new URL(url).hostname.replace(/^www\./,'')}catch{}if(!results.some(x=>x.url===url))results.push({title:name,url,snippet:decodeHtml(desc),domain,source:'Live Bing search'});if(results.length>=10)break;}
 return results;
}
function parseDuck(html){
 const results=[],regex=/<a[^>]*class="result__a"[^>]*href="([^"]+)"[^>]*>([\s\S]*?)<\/a>/gi;let m;
 while((m=regex.exec(html))&&results.length<10){const url=unwrap(m[1]),title=decodeHtml(m[2]);if(!url||!official(url)||!title)continue;const tail=html.slice(regex.lastIndex,regex.lastIndex+1800);const sm=tail.match(/class="result__snippet"[^>]*>([\s\S]*?)<\/td>/i);let snippet=sm?decodeHtml(sm[1]):'Official government or school-district search result.';let domain='';try{domain=new URL(url).hostname.replace(/^www\./,'')}catch{}if(!results.some(x=>x.url===url))results.push({title,url,snippet,domain,source:'Live DuckDuckGo search'});}
 return results;
}
function respond(res,status,payload,cache='no-store'){res.statusCode=status;res.setHeader('Content-Type','application/json; charset=utf-8');res.setHeader('Cache-Control',cache);res.end(JSON.stringify(payload));}
export default async function handler(req,res){
 if(req.method!=='GET')return respond(res,405,{error:'Method not allowed'});
 const q=String(req.query?.q||'').trim().slice(0,120);
 if(!q)return respond(res,400,{error:'Enter a general topic to search.'});
 if(/@|(?:\+?\d[\d\s().-]{6,}\d)/.test(q))return respond(res,400,{error:'Search only general topics. Remove email addresses, phone numbers, and identifying numbers.'});
 const query=q+' (site:gov OR site:myflorida.com OR site:fldoe.org OR site:k12.fl.us OR site:myflfamilies.com)';
 let matches=[],providers=[];
 if(process.env.GOOGLE_CSE_API_KEY&&process.env.GOOGLE_CSE_ENGINE_ID){
  try{
   const url=new URL('https://www.googleapis.com/customsearch/v1');
   url.searchParams.set('key',process.env.GOOGLE_CSE_API_KEY);url.searchParams.set('cx',process.env.GOOGLE_CSE_ENGINE_ID);url.searchParams.set('q',query);url.searchParams.set('num','10');
   const response=await fetch(url.toString());const data=await response.json();
   if(response.ok&&Array.isArray(data.items)){matches=data.items.filter(x=>official(x.link)).map(x=>{let domain='';try{domain=new URL(x.link).hostname.replace(/^www\\./,'')}catch{}return {title:x.title,url:x.link,snippet:x.snippet||'Official government or school-district search result.',domain,source:'Live Google Programmable Search'};});if(matches.length)providers.push('Google Programmable Search');}
  }catch{}
 }
 if(!matches.length)try{
  const bing=await fetch('https://www.bing.com/search?format=rss&q='+encodeURIComponent(query),{headers:{'User-Agent':'Mozilla/5.0 (compatible; SupportHubResourceSearch/1.0)','Accept':'application/rss+xml, application/xml, text/xml'}});
  if(bing.ok){matches=parseBing(await bing.text());if(matches.length)providers.push('Bing');}
 }catch{}
 if(!matches.length)try{
  const ddg=await fetch('https://html.duckduckgo.com/html/?q='+encodeURIComponent(query),{headers:{'User-Agent':'Mozilla/5.0 (compatible; SupportHubResourceSearch/1.0)','Accept':'text/html'}});
  if(ddg.ok){matches=parseDuck(await ddg.text());if(matches.length)providers.push('DuckDuckGo');}
 }catch{}
 const results=[...matches,...curated.filter(c=>!matches.some(m=>m.url===c.url))].slice(0,10);
 return respond(res,200,{query:q,results,live:matches.length>0,notice:matches.length?'Live official-source search results are shown first.':(process.env.GOOGLE_CSE_API_KEY&&process.env.GOOGLE_CSE_ENGINE_ID?'Live search providers returned no verified official matches; showing curated official starting points.':'For fully live results, an administrator must configure GOOGLE_CSE_API_KEY and GOOGLE_CSE_ENGINE_ID. Showing curated official starting points until then.')},'s-maxage=300, stale-while-revalidate=600');
}
