import crypto from 'node:crypto';

export function gmailConfig(){
 const {GOOGLE_CLIENT_ID,GOOGLE_CLIENT_SECRET,GMAIL_SESSION_ENCRYPTION_KEY}=process.env;
 const key=GMAIL_SESSION_ENCRYPTION_KEY?Buffer.from(GMAIL_SESSION_ENCRYPTION_KEY,'base64'):null;
 return {clientId:GOOGLE_CLIENT_ID,clientSecret:GOOGLE_CLIENT_SECRET,key,configured:Boolean(GOOGLE_CLIENT_ID&&GOOGLE_CLIENT_SECRET&&key?.length===32)};
}
export function cookieMap(req){
 return Object.fromEntries((req.headers.cookie||'').split(';').map(x=>x.trim()).filter(Boolean).map(x=>{const i=x.indexOf('=');return [x.slice(0,i),decodeURIComponent(x.slice(i+1))]}));
}
export function cookie(name,value,{maxAge=0,path='/api/gmail'}={}){
 return name+'='+encodeURIComponent(value)+'; Path='+path+'; HttpOnly; Secure; SameSite=Lax; Max-Age='+maxAge;
}
export function seal(value,key){
 const iv=crypto.randomBytes(12),cipher=crypto.createCipheriv('aes-256-gcm',key,iv);
 const encrypted=Buffer.concat([cipher.update(JSON.stringify(value),'utf8'),cipher.final()]);
 return Buffer.concat([iv,cipher.getAuthTag(),encrypted]).toString('base64url');
}
export function unseal(value,key){
 try{const b=Buffer.from(value,'base64url'),iv=b.subarray(0,12),tag=b.subarray(12,28),data=b.subarray(28);const d=crypto.createDecipheriv('aes-256-gcm',key,iv);d.setAuthTag(tag);return JSON.parse(Buffer.concat([d.update(data),d.final()]).toString('utf8'));}catch{return null;}
}
export function sendJson(res,status,body){res.statusCode=status;res.setHeader('Content-Type','application/json; charset=utf-8');res.setHeader('Cache-Control','no-store');res.end(JSON.stringify(body));}
export async function sessionFor(req){
 const cfg=gmailConfig();if(!cfg.configured)return {cfg,session:null};
 const raw=cookieMap(req).gws_session;return {cfg,session:raw?unseal(raw,cfg.key):null};
}
export async function accessToken(refreshToken,clientId,clientSecret){
 const response=await fetch('https://oauth2.googleapis.com/token',{method:'POST',headers:{'Content-Type':'application/x-www-form-urlencoded'},body:new URLSearchParams({client_id:clientId,client_secret:clientSecret,refresh_token:refreshToken,grant_type:'refresh_token'})});
 const data=await response.json();if(!response.ok||!data.access_token)throw new Error('Google token refresh failed. Reconnect Google Workspace.');return data.access_token;
}
