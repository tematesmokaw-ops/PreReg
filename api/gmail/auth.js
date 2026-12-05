import crypto from 'node:crypto';
import {gmailConfig,cookie,sendJson} from '../../lib/gmail.js';
export default function handler(req,res){
 if(req.method!=='GET')return sendJson(res,405,{error:'Method not allowed'});
 const cfg=gmailConfig();if(!cfg.configured)return sendJson(res,503,{configured:false,error:'Google Workspace OAuth is not configured. Add GOOGLE_CLIENT_ID, GOOGLE_CLIENT_SECRET, and GMAIL_SESSION_ENCRYPTION_KEY in Vercel Environment Variables, then redeploy.'});
 const state=crypto.randomBytes(24).toString('hex');
 const redirectUri=process.env.GOOGLE_REDIRECT_URI||'https://'+req.headers.host+'/api/gmail/callback';
 const url=new URL('https://accounts.google.com/o/oauth2/v2/auth');
 for(const [k,v] of Object.entries({client_id:cfg.clientId,redirect_uri:redirectUri,response_type:'code',scope:'openid email https://www.googleapis.com/auth/gmail.compose',access_type:'offline',prompt:'consent',include_granted_scopes:'true',state}))url.searchParams.set(k,v);
 res.setHeader('Set-Cookie',cookie('gws_oauth_state',state,{maxAge:600}));
 res.statusCode=302;res.setHeader('Location',url.toString());res.end();
}