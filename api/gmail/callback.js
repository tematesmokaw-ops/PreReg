import {gmailConfig,cookie,cookieMap,seal,sendJson} from '../../lib/gmail.js';
export default async function handler(req,res){
 if(req.method!=='GET')return sendJson(res,405,{error:'Method not allowed'});
 const cfg=gmailConfig(),cookies=cookieMap(req),{code,state,error}=req.query||{};
 const clearState=cookie('gws_oauth_state','',{maxAge:0});
 if(!cfg.configured){res.setHeader('Set-Cookie',clearState);return sendJson(res,503,{error:'Google Workspace OAuth is not configured.'});}
 if(error||!code||!state||!cookies.gws_oauth_state||state!==cookies.gws_oauth_state){res.setHeader('Set-Cookie',clearState);return sendJson(res,400,{error:'Google authorization was cancelled or could not be verified. Please try again.'});}
 try{
  const redirectUri=process.env.GOOGLE_REDIRECT_URI||'https://'+req.headers.host+'/api/gmail/callback';
  const tokenResponse=await fetch('https://oauth2.googleapis.com/token',{method:'POST',headers:{'Content-Type':'application/x-www-form-urlencoded'},body:new URLSearchParams({code,client_id:cfg.clientId,client_secret:cfg.clientSecret,redirect_uri:redirectUri,grant_type:'authorization_code'})});
  const tokens=await tokenResponse.json();
  if(!tokenResponse.ok||!tokens.refresh_token)throw new Error('Google did not return an offline refresh token. Revoke the prior app grant and reconnect with consent.');
  const profileResponse=await fetch('https://openidconnect.googleapis.com/v1/userinfo',{headers:{Authorization:'Bearer '+tokens.access_token}});
  const profile=await profileResponse.json();
  const session=seal({refreshToken:tokens.refresh_token,email:profile.email||'',createdAt:Date.now()},cfg.key);
  res.setHeader('Set-Cookie',[clearState,cookie('gws_session',session,{maxAge:60*60*24*30})]);
  res.statusCode=302;res.setHeader('Location','/');res.end();
 }catch(e){res.setHeader('Set-Cookie',clearState);return sendJson(res,502,{error:e.message||'Google Workspace authorization failed.'});}
}