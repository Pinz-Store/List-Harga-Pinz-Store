const auth=require('./_auth');
const {supa}=require('./_supa');
module.exports=async(req,res)=>{
 res.setHeader('Cache-Control','no-store');
 if(!['GET','POST','DELETE'].includes(req.method))return res.status(405).json({error:'Method tidak diizinkan.'});
 if(req.method!=='GET'&&!auth(req))return res.status(401).json({error:'Silakan login kembali.'});
 const fail=()=>res.status(502).json({error:'Database event tidak dapat diakses.'});
 try{
  if(req.method==='GET'){
   const now=encodeURIComponent(new Date().toISOString());
   await supa('/rest/v1/events?ends_at=lte.'+now,{method:'DELETE'});
   const r=await supa('/rest/v1/events?select=id,title,description,ends_at&ends_at=gt.'+now+'&order=ends_at.asc&limit=20');
   return r.ok?res.status(200).json({events:await r.json()}):fail();
  }
  if(req.method==='DELETE'){
   const id=Number(req.body?.id);
   if(!Number.isInteger(id)||id<1)return res.status(400).json({error:'ID tidak valid.'});
   const r=await supa('/rest/v1/events?id=eq.'+id,{method:'DELETE'});
   return r.ok?res.status(200).json({ok:true}):fail();
  }
  const title=String(req.body?.title||'').trim(),description=String(req.body?.description||'').trim(),end=new Date(req.body?.ends_at);
  if(!title||title.length>80||description.length>300||!(end>Date.now()))return res.status(400).json({error:'Isi judul dan waktu berakhir yang belum lewat.'});
  const r=await supa('/rest/v1/events',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({title,description,ends_at:end.toISOString()})});
  return r.ok?res.status(201).json({ok:true}):fail();
 }catch(e){console.error(e);return res.status(500).json({error:'Kesalahan server.'});}
};
