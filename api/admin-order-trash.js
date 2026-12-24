const auth=require('./_auth');
const {supa}=require('./_supa');
module.exports=async(req,res)=>{
 if(!auth(req))return res.status(401).json({error:'Silakan login kembali.'});
 if(req.method!=='POST')return res.status(405).json({error:'Method tidak diizinkan.'});
 const {id,action}=req.body||{};
 const n=Number(id);
 if(!Number.isInteger(n)||n<1||!['delete','restore','purge'].includes(action))return res.status(400).json({error:'Permintaan tidak valid.'});
 const base='/rest/v1/orders?id=eq.'+n;
 const json={'Content-Type':'application/json',Prefer:'return=representation'};
 try{
  let r,msg;
  if(action==='delete'){
   msg='Hanya pesanan selesai atau dibatalkan yang bisa dihapus.';
   r=await supa(base+'&deleted_at=is.null&order_status=in.(completed,cancelled)',{method:'PATCH',headers:json,body:JSON.stringify({deleted_at:new Date().toISOString()})});
  }else if(action==='restore'){
   msg='Pesanan tidak ada di sampah.';
   r=await supa(base+'&deleted_at=not.is.null',{method:'PATCH',headers:json,body:JSON.stringify({deleted_at:null})});
  }else{
   msg='Hanya pesanan di sampah yang bisa dihapus permanen.';
   r=await supa(base+'&deleted_at=not.is.null',{method:'DELETE',headers:{Prefer:'return=representation'}});
  }
  if(!r.ok){
   const e=await r.json().catch(()=>({}));
   console.error('admin-order-trash gagal',action,n,r.status,JSON.stringify(e));
   const detail=[r.status,e.code,e.message].filter(Boolean).join(' · ');
   return res.status(502).json({error:'Database menolak: '+detail});
  }
  const rows=await r.json();
  if(!rows.length)return res.status(409).json({error:msg});
  if(action==='purge'&&rows[0].payment_proof_path){
   const d=await supa('/storage/v1/object/payment-proofs/'+rows[0].payment_proof_path,{method:'DELETE'});
   if(!d.ok)console.error('hapus bukti gagal',rows[0].payment_proof_path);
  }
  return res.status(200).json({ok:true});
 }catch(e){console.error(e);return res.status(500).json({error:'Kesalahan server.'});}
};
