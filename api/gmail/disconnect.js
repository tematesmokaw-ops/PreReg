import {cookie,sendJson} from '../../lib/gmail.js';
export default function handler(req,res){
 if(req.method!=='POST')return sendJson(res,405,{error:'Method not allowed'});
 res.setHeader('Set-Cookie',cookie('gws_session','',{maxAge:0}));return sendJson(res,200,{connected:false});
}