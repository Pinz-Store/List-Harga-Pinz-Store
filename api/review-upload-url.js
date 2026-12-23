const crypto=require('crypto');
const {supa}=require('./_supa');
const EXT={'image/jpeg':'jpg','image/png':'png','image/webp':'webp'};
module.exports=async(req,res)=>{
 if(req.method!=='POST')return res.status(405).json({error:'Method tidak diizinkan.'});
 const {type,size}=req.body||{};
 if(!EXT[type])return res.status(400).json({error:'Format file tidak didukung.'});
 if(!(size>0&&size<=5*1024*1024))return res.status(400).json({error:'Ukuran file maksimal 5 MB.'});
 try{
  const path=crypto.randomUUID()+'.'+EXT[type];
  const r=await supa('/storage/v1/object/upload/sign/review-images/'+path,{method:'POST'});
  if(!r.ok){console.error('sign review upload:',await r.text());return res.status(502).json({error:'Penyimpanan tidak dapat diakses.'});}
  const {url}=await r.json();
  return res.status(200).json({path,upload_url:process.env.SUPABASE_URL.replace(/\/$/,'')+'/storage/v1'+url});
 }catch(e){console.error(e);return res.status(500).json({error:'Kesalahan server.'});}
};
