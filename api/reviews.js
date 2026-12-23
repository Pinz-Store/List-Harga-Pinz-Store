const {supa}=require('./_supa');
const sign=require('./_sign');
const notify=require('./_notify');
const digits=w=>String(w||'').replace(/\D/g,'').replace(/^62/,'0');
const mask=n=>{n=String(n).trim();return n.slice(0,2)+'***';};
const isImage=(b,p)=>p.endsWith('.jpg')?b.subarray(0,3).toString('hex')==='ffd8ff':p.endsWith('.png')?b.subarray(0,8).toString('hex')==='89504e470d0a1a0a':(b.toString('latin1',0,4)==='RIFF'&&b.toString('latin1',8,12)==='WEBP');
module.exports=async(req,res)=>{
 res.setHeader('Cache-Control','no-store');
 try{
  if(req.method==='GET'){
   const r=await supa('/rest/v1/reviews?status=eq.approved&select=display_name,service_name,rating,comment,image_path,created_at&order=created_at.desc&limit=30');
   if(!r.ok)return res.status(502).json({error:'Gagal memuat ulasan.'});
   const rows=await r.json();
   const urls=await sign(rows.map(x=>x.image_path).filter(Boolean));
   const a=await supa('/rest/v1/reviews?status=eq.approved&select=rating');
   const all=a.ok?await a.json():[];
   const avg=all.length?all.reduce((s,x)=>s+x.rating,0)/all.length:0;
   return res.status(200).json({count:all.length,average:Math.round(avg*10)/10,reviews:rows.map(x=>({name:x.display_name,product:x.service_name,rating:x.rating,comment:x.comment,date:x.created_at,image:urls[x.image_path]||null}))});
  }
  if(req.method!=='POST')return res.status(405).json({error:'Method tidak diizinkan.'});
  const b=req.body||{};
  const code=String(b.order_code||'').trim().toUpperCase().slice(0,40),rating=Number(b.rating);
  const comment=String(b.comment||'').trim().slice(0,500),path=b.image_path?String(b.image_path):null;
  if(!code||!digits(b.whatsapp))return res.status(400).json({error:'Isi kode pesanan dan nomor WhatsApp.'});
  if(!Number.isInteger(rating)||rating<1||rating>5)return res.status(400).json({error:'Pilih jumlah bintang.'});
  if(path&&!/^[0-9a-f-]{36}\.(jpg|png|webp)$/.test(path))return res.status(400).json({error:'Gambar tidak valid.'});
  const o=await supa('/rest/v1/orders?select=id,customer_name,whatsapp,service_name,order_status,deleted_at&order_code=eq.'+encodeURIComponent(code));
  const order=o.ok?(await o.json())[0]:null;
  if(!order||digits(order.whatsapp)!==digits(b.whatsapp)||order.order_status!=='completed'||order.deleted_at)
   return res.status(400).json({error:'Kode pesanan atau nomor WhatsApp tidak cocok, atau pesanan belum selesai.'});
  const ex=await supa('/rest/v1/reviews?select=id&order_id=eq.'+order.id);
  if(ex.ok&&(await ex.json()).length)return res.status(409).json({error:'Pesanan ini sudah punya ulasan.'});
  if(path){
   const f=await supa('/storage/v1/object/review-images/'+path);
   if(!f.ok)return res.status(400).json({error:'Gambar gagal dibaca. Unggah ulang.'});
   const buf=Buffer.from(await f.arrayBuffer());
   if(buf.length>5*1024*1024||!isImage(buf,path)){await supa('/storage/v1/object/review-images/'+path,{method:'DELETE'});return res.status(400).json({error:'File bukan gambar yang valid.'});}
  }
  const ins=await supa('/rest/v1/reviews',{method:'POST',headers:{'Content-Type':'application/json',Prefer:'return=minimal'},body:JSON.stringify({order_id:order.id,display_name:mask(order.customer_name),service_name:order.service_name,rating,comment:comment||null,image_path:path})});
  if(!ins.ok){console.error('insert review:',await ins.text());return res.status(502).json({error:'Ulasan gagal disimpan.'});}
  await notify(`⭐ Ulasan baru (${rating}/5) untuk ${code}\n${comment||'(tanpa komentar)'}\nSetujui di https://${req.headers.host}/admin.html`);
  return res.status(201).json({ok:true});
 }catch(e){console.error(e);return res.status(500).json({error:'Kesalahan server.'});}
};
