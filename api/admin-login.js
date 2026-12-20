const crypto=require('crypto');
function sign(payload,secret){const data=Buffer.from(JSON.stringify(payload)).toString('base64url');const sig=crypto.createHmac('sha256',secret).update(data).digest('base64url');return data+'.'+sig;}
module.exports=async(req,res)=>{
 if(req.method!=='POST')return res.status(405).json({error:'Method tidak diizinkan.'});
 const {ADMIN_PIN,ADMIN_SESSION_SECRET}=process.env;if(!ADMIN_PIN||!ADMIN_SESSION_SECRET)return res.status(500).json({error:'Environment admin belum diatur.'});
 const pin=String((req.body||{}).pin||'');const a=Buffer.from(pin),b=Buffer.from(ADMIN_PIN);
 if(a.length!==b.length||!crypto.timingSafeEqual(a,b))return res.status(401).json({error:'PIN salah.'});
 const token=sign({exp:Date.now()+8*60*60*1000},ADMIN_SESSION_SECRET);
 res.setHeader('Set-Cookie',`pinz_admin=${token}; HttpOnly; Secure; SameSite=Strict; Path=/; Max-Age=28800`);
 return res.status(200).json({ok:true});
};
