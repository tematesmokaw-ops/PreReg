import {gmailConfig,sessionFor,accessToken,sendJson} from '../../lib/gmail.js';
export default async function handler(req,res){
 if(req.method!=='POST')return sendJson(res,405,{error:'Method not allowed'});
 const cfg=gmailConfig();if(!cfg.configured)return sendJson(res,503,{error:'Google Workspace OAuth is not configured yet.'});
 const {session}=await sessionFor(req);if(!session?.refreshToken)return sendJson(res,401,{error:'Connect Google Workspace before saving a Gmail draft.'});
 const {to='',subject='',body=''}=req.body||{};
 if(!to||!/^\S+@\S+\.\S+$/.test(to)||/[\r\n]/.test(to))return sendJson(res,400,{error:'Enter a valid recipient email address in the applicant record.'});
 if(!subject.trim()||!body.trim()||subject.length>180||body.length>12000)return sendJson(res,400,{error:'A subject and message body are required. The message is too long or incomplete.'});
 try{
  const token=await accessToken(session.refreshToken,cfg.clientId,cfg.clientSecret);
  const mime='To: '+to+'\r\nSubject: '+subject.replace(/[\r\n]/g,' ')+'\r\nMIME-Version: 1.0\r\nContent-Type: text/plain; charset=UTF-8\r\nContent-Transfer-Encoding: 8bit\r\n\r\n'+body;
  const raw=Buffer.from(mime,'utf8').toString('base64url');
  const response=await fetch('https://gmail.googleapis.com/gmail/v1/users/me/drafts',{method:'POST',headers:{Authorization:'Bearer '+token,'Content-Type':'application/json'},body:JSON.stringify({message:{raw}})});
  const data=await response.json();if(!response.ok)throw new Error(data.error?.message||'Gmail could not create the draft.');
  return sendJson(res,200,{created:true,draftId:data.id,messageId:data.message?.id,sent:false});
 }catch(e){return sendJson(res,502,{error:e.message||'Unable to save the Gmail draft.'});}
}