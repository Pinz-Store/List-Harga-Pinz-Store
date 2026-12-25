const crypto=require('crypto');
const auth=require('./_auth');
const {supa}=require('./_supa');
const sign=require('./_sign');
const CATS=['Suntik Sosmed','APK Premium','GGMP','Drag Headshot','Lainnya'];
// SS "Cerita dari Chat". Digabung di sini supaya jumlah fungsi Vercel tidak bertambah.
async function chat(req,res){
 const fail=()=>res.status(502).json({error:'Gagal mengakses data chat. Cek tabel chat_stories di Supabase.'});
 if(req.method==='GET'){
  const r=await supa('/rest/v1/chat_stories?select=id,category,image_path&order=created_at.desc&limit=60');
  if(!r.ok)return fail();
  const rows=await r.json(),urls=await sign(rows.map(x=>x.image_path));
  return res.status(200).json({chats:rows.map(x=>({id:x.id,category:x.category,image_url:urls[x.image_path]||null}))});
 }
 const b=req.body||{};
 if(req.method==='DELETE'){
  const id=Number(b.id);
  if(!Number.isInteger(id)||id<1)return res.status(400).json({error:'ID tidak valid.'});
  const r=await supa('/rest/v1/chat_stories?id=eq.'+id,{method:'DELETE',headers:{Prefer:'return=representation'}});
  if(!r.ok)return fail();
  for(const x of await r.json())await supa('/storage/v1/object/review-images/'+x.image_path,{method:'DELETE'});
  return res.status(200).json({ok:true});
 }
 if(b.action==='sign'){
  const path='chat/'+crypto.randomUUID()+'.jpg';
  const r=await supa('/storage/v1/object/upload/sign/review-images/'+path,{method:'POST'});
  if(!r.ok)return res.status(502).json({error:'Penyimpanan tidak dapat diakses.'});
  const {url}=await r.json();
  return res.status(200).json({path,upload_url:process.env.SUPABASE_URL.replace(/\/$/,'')+'/storage/v1'+url});
 }
 if(!CATS.includes(b.category)||!/^chat\/[0-9a-f-]{36}\.jpg$/.test(String(b.path)))return res.status(400).json({error:'Data tidak valid.'});
 const r=await supa('/rest/v1/chat_stories',{method:'POST',headers:{'Content-Type':'application/json',Prefer:'return=minimal'},body:JSON.stringify({category:b.category,image_path:b.path})});
 if(!r.ok)return fail();
 return res.status(201).json({ok:true});
}
module.exports=async(req,res)=>{
 if(!auth(req))return res.status(401).json({error:'Silakan login kembali.'});
 res.setHeader('Cache-Control','no-store');
 try{
  if(req.method==='POST'||req.method==='DELETE'||(req.method==='GET'&&/[?&]chat=1/.test(req.url||'')))return await chat(req,res);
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
