const auth=require('./_auth');
const {supa}=require('./_supa');
const PRICES=require('./_prices');
const {effective}=require('./_sale');
const T='/rest/v1/store_products',H={'Content-Type':'application/json'};
const list=async()=>{const r=await supa(T+'?select=*&order=category.asc,price.asc&limit=1000');if(!r.ok)throw new Error(await r.text());return r.json();};
module.exports=async(req,res)=>{
 res.setHeader('Cache-Control','no-store');
 if(!['GET','POST','DELETE'].includes(req.method))return res.status(405).json({error:'Method tidak diizinkan.'});
 if(req.method!=='GET'&&!auth(req))return res.status(401).json({error:'Silakan login kembali.'});
 try{
  if(req.method==='GET'){
   let p=await list();
   if(!p.length){ // isi awal dari daftar harga lama
    const rows=Object.entries(PRICES).map(([k,price])=>{const [category,name]=k.split('|');return{category,name,price};});
    await supa(T+'?on_conflict=category,name',{method:'POST',headers:{...H,Prefer:'resolution=ignore-duplicates'},body:JSON.stringify(rows)});
    p=await list();
   }
   const admin=auth(req),now=Date.now();
   return res.status(200).json({products:p.map(row=>{
    const{sale_pct,sale_start,sale_end,...rest}=row,out={...rest,...effective(row,now)};
    // harga asli dan jadwal hanya dikirim ke admin
    return admin?{...out,regular_price:row.price,regular_old_price:row.old_price??null,sale_pct,sale_start,sale_end}:out;
   })});
  }
  const b=req.body||{},id=Number(b.id)||0;
  if(req.method==='DELETE'){
   if(!Number.isInteger(id)||id<1)return res.status(400).json({error:'ID tidak valid.'});
   const r=await supa(T+'?id=eq.'+id,{method:'DELETE'});
   return r.ok?res.status(200).json({ok:true}):res.status(502).json({error:'Gagal menghapus.'});
  }
  if(req.method==='POST'&&Array.isArray(b.ids)){ // jadwalkan atau batalkan diskon
   const ids=b.ids.map(Number);
   if(!ids.length||ids.length>1000||!ids.every(i=>Number.isInteger(i)&&i>0))return res.status(400).json({error:'Produk tidak valid.'});
   let body={sale_pct:null,sale_start:null,sale_end:null};
   if(b.sale_pct!==null){
    const pct=Number(b.sale_pct),start=new Date(b.sale_start),end=new Date(b.sale_end);
    if(!(Number.isInteger(pct)&&pct>=1&&pct<=99)||!(end>Date.now())||!(start<end))return res.status(400).json({error:'Periksa persen diskon dan waktu jadwal.'});
    body={sale_pct:pct,sale_start:start.toISOString(),sale_end:end.toISOString()};
   }
   const r=await supa(T+'?id=in.('+ids.join(',')+')',{method:'PATCH',headers:H,body:JSON.stringify(body)});
   return r.ok?res.status(200).json({ok:true}):res.status(502).json({error:'Gagal menyimpan jadwal. Pastikan SQL sudah dijalankan.'});
  }
  const category=String(b.category||'').trim(),name=String(b.name||'').trim(),price=Number(b.price),old_price=b.old_price?Number(b.old_price):null;
  if(!category||category.length>80||category.includes('|')||!name||name.length>120||!Number.isInteger(price)||price<1||(old_price!==null&&!(Number.isInteger(old_price)&&old_price>price)))return res.status(400).json({error:'Periksa section, nama, dan harga. Harga diskon harus lebih murah.'});
  const r=await supa(T+(id?'?id=eq.'+id:''),{method:id?'PATCH':'POST',headers:H,body:JSON.stringify({category,name,price,old_price})});
  return r.ok?res.status(200).json({ok:true}):res.status(502).json({error:'Gagal menyimpan. Nama produk mungkin sudah ada.'});
 }catch(e){console.error(e);return res.status(500).json({error:'Database produk tidak dapat diakses.'});}
};
