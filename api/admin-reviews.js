const auth=require('./_auth');
const {supa}=require('./_supa');
const sign=require('./_sign');
module.exports=async(req,res)=>{
 if(!auth(req))return res.status(401).json({error:'Silakan login kembali.'});
 res.setHeader('Cache-Control','no-store');
 try{
  if(req.method==='GET'){
   const r=await supa('/rest/v1/reviews?select=id,display_name,service_name,rating,comment,image_path,status,created_at&order=created_at.desc&limit=200');
   if(!r.ok)return res.status(502).json({error:'Gagal memuat ulasan.'});
   const rows=await r.json();
   const urls=await sign(rows.map(x=>x.image_path).filter(Boolean));
   return res.status(200).json({reviews:rows.map(x=>({...x,image_url:urls[x.image_path]||null}))});
  }
  if(req.method!=='PATCH')return res.status(405).json({error:'Method tidak diizinkan.'});
  const {id,status}=req.body||{},n=Number(id);
  if(!Number.isInteger(n)||n<1||!['approved','hidden','pending'].includes(status))return res.status(400).json({error:'Permintaan tidak valid.'});
  const r=await supa('/rest/v1/reviews?id=eq.'+n,{method:'PATCH',headers:{'Content-Type':'application/json',Prefer:'return=representation'},body:JSON.stringify({status})});
  if(!r.ok)return res.status(502).json({error:'Database tidak dapat diakses.'});
  if(!(await r.json()).length)return res.status(404).json({error:'Ulasan tidak ditemukan.'});
  return res.status(200).json({ok:true});
 }catch(e){console.error(e);return res.status(500).json({error:'Kesalahan server.'});}
};
