import {gmailConfig,sessionFor,sendJson} from '../../lib/gmail.js';
export default async function handler(req,res){
 if(req.method!=='GET')return sendJson(res,405,{error:'Method not allowed'});
 const cfg=gmailConfig();if(!cfg.configured)return sendJson(res,200,{configured:false,connected:false});
 const {session}=await sessionFor(req);return sendJson(res,200,{configured:true,connected:Boolean(session?.refreshToken),email:session?.email||''});
}