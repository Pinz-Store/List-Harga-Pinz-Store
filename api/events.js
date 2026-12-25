const auth=require('./_auth');
const {supa}=require('./_supa');
module.exports=async(req,res)=>{
 if(req.query?.r==='products')return require('./_products')(req,res);
 if(req.query?.r==='store')return require('./_store')(req,res);
 res.setHeader('Cache-Control','no-store');
 if(!['GET','POST','DELETE'].includes(req.method))return res.status(405).json({error:'Method tidak diizinkan.'});
 if(req.method!=='GET'&&!auth(req))return res.status(401).json({error:'Silakan login kembali.'});
 const fail=()=>res.status(502).json({error:'Database event tidak dapat diakses.'});
 try{
  if(req.method==='GET'){
   const now=encodeURIComponent(new Date().toISOString());
   await supa('/rest/v1/events?ends_at=lte.'+now,{method:'DELETE'});
   const r=await supa('/rest/v1/events?select=id,title,description,starts_at,ends_at&title=neq.__led__&ends_at=gt.'+now+'&order=ends_at.asc&limit=20');
   const l=await supa('/rest/v1/events?select=description&title=eq.__led__&order=id.desc&limit=1');
   return r.ok&&l.ok?res.status(200).json({events:await r.json(),led:(await l.json())[0]?.description||''}):fail();
  }
  if(req.method==='DELETE'){
   const id=Number(req.body?.id);
   if(!Number.isInteger(id)||id<1)return res.status(400).json({error:'ID tidak valid.'});
   const r=await supa('/rest/v1/events?id=eq.'+id,{method:'DELETE'});
   return r.ok?res.status(200).json({ok:true}):fail();
  }
  if(typeof req.body?.led==='string'){
   const text=req.body.led.trim();
   if(text.length>300)return res.status(400).json({error:'Teks LED maksimal 300 karakter.'});
   const del=await supa('/rest/v1/events?title=eq.__led__',{method:'DELETE'});
   if(!del.ok)return fail();
   if(!text)return res.status(200).json({ok:true});
   const r=await supa('/rest/v1/events',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({title:'__led__',description:text,ends_at:'9999-01-01T00:00:00Z'})});
   return r.ok?res.status(201).json({ok:true}):fail();
  }
  const title=String(req.body?.title||'').trim(),description=String(req.body?.description||'').trim(),end=new Date(req.body?.ends_at),start=req.body?.starts_at?new Date(req.body.starts_at):new Date();
  if(!title||title==='__led__'||title.length>80||description.length>300||!(end>Date.now()))return res.status(400).json({error:'Isi judul dan waktu berakhir yang belum lewat.'});
  if(!(start<end))return res.status(400).json({error:'Waktu berakhir harus setelah waktu mulai.'});
  const r=await supa('/rest/v1/events',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({title,description,starts_at:start.toISOString(),ends_at:end.toISOString()})});
  return r.ok?res.status(201).json({ok:true}):fail();
 }catch(e){console.error(e);return res.status(500).json({error:'Kesalahan server.'});}
};
