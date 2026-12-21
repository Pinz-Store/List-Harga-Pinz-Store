const auth=require('./_auth');
const {supa}=require('./_supa');
module.exports=async(req,res)=>{
 if(!auth(req))return res.status(401).json({error:'Silakan login kembali.'});
 if(req.method!=='GET')return res.status(405).json({error:'Method tidak diizinkan.'});
 const id=Number(req.query.id);
 if(!Number.isInteger(id)||id<1)return res.status(400).json({error:'ID tidak valid.'});
 try{
  const q=await supa('/rest/v1/orders?select=payment_proof_path&id=eq.'+id);
  if(!q.ok)return res.status(502).json({error:'Gagal mengambil pesanan.'});
  const path=(await q.json())[0]?.payment_proof_path;
  if(!path)return res.status(404).json({error:'Pesanan ini belum punya bukti.'});
  const r=await supa('/storage/v1/object/sign/payment-proofs/'+path,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({expiresIn:120})});
  if(!r.ok)return res.status(502).json({error:'Bukti gagal dibaca.'});
  const {signedURL}=await r.json();
  res.setHeader('Cache-Control','no-store');
  return res.status(200).json({url:process.env.SUPABASE_URL.replace(/\/$/,'')+'/storage/v1'+signedURL});
 }catch(e){console.error(e);return res.status(500).json({error:'Kesalahan server.'});}
};
