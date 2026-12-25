const auth=require('./_auth');
const {supa}=require('./_supa');
const get=async()=>{const r=await supa('/rest/v1/store_settings?select=data&id=eq.1');if(!r.ok)throw new Error(await r.text());return (await r.json())[0]?.data||{};};
module.exports=async(req,res)=>{
 res.setHeader('Cache-Control','no-store');
 try{
  if(req.method==='GET')return res.status(200).json({store:await get()});
  if(req.method!=='POST')return res.status(405).json({error:'Method tidak diizinkan.'});
  if(!auth(req))return res.status(401).json({error:'Silakan login kembali.'});
  const data=req.body?.store;
  if(!data||JSON.stringify(data).length>900000||(data.qris&&!/^data:image\//.test(data.qris)))return res.status(400).json({error:'Data toko tidak valid atau terlalu besar.'});
  const r=await supa('/rest/v1/store_settings?on_conflict=id',{method:'POST',headers:{'Content-Type':'application/json',Prefer:'resolution=merge-duplicates'},body:JSON.stringify({id:1,data})});
  return r.ok?res.status(200).json({ok:true}):res.status(502).json({error:'Gagal menyimpan.'});
 }catch(e){console.error(e);return res.status(500).json({error:'Database toko tidak dapat diakses.'});}
};
module.exports.get=get;
