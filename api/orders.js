const crypto = require('crypto');
const {supa} = require('./_supa');
const notify = require('./_notify');
const {effective} = require('./_sale');
function isImage(b,path){
 if(path.endsWith('.jpg')) return b.subarray(0,3).toString('hex')==='ffd8ff';
 if(path.endsWith('.png')) return b.subarray(0,8).toString('hex')==='89504e470d0a1a0a';
 return b.toString('latin1',0,4)==='RIFF' && b.toString('latin1',8,12)==='WEBP';
}
function json(res, status, body) { res.status(status).setHeader('Content-Type','application/json'); res.end(JSON.stringify(body)); }
module.exports = async (req,res) => {
 if(req.method !== 'POST') return json(res,405,{error:'Method tidak diizinkan.'});
 const {SUPABASE_URL,SUPABASE_SERVICE_ROLE_KEY} = process.env;
 if(!SUPABASE_URL || !SUPABASE_SERVICE_ROLE_KEY) return json(res,500,{error:'Konfigurasi database belum lengkap.'});
 try {
  const b=req.body || {};
  const name=String(b.customer_name||'').trim(), wa=String(b.whatsapp||'').replace(/[^0-9+]/g,'');
  const service=String(b.service_name||'').trim(), category=String(b.category||'').trim(), target=String(b.target_url||'').trim();
  const quantity=Number(b.quantity);
  if(name.length<2 || name.length>80 || wa.length<8 || wa.length>18 || !service || service.length>120 || !category || category.length>80 || !target || target.length>500 || !Number.isInteger(quantity) || quantity<1 || quantity>1000000) return json(res,400,{error:'Periksa kembali data pesanan.'});
  const pr=await supa('/rest/v1/store_products?select=*&category=eq.'+encodeURIComponent(category)+'&name=eq.'+encodeURIComponent(service));
  if(!pr.ok) return json(res,502,{error:'Daftar harga tidak dapat diakses.'});
  const row=(await pr.json())[0];
  const price=row&&effective(row).price;
  if(!price) return json(res,400,{error:'Produk tidak ditemukan. Muat ulang halaman.'});
  const st=await require('./_store').get().catch(()=>({}));
  if(st.closed) return json(res,403,{error:st.closedMsg||'Toko sedang tutup.'});
  if(st.status?.[category+'|'+service]) return json(res,400,{error:'Produk sedang '+st.status[category+'|'+service]+'.'});
  const total_price=price*quantity;
  const path=String(b.proof_path||'');
  if(!/^[0-9a-f-]{36}\.(jpg|png|webp)$/.test(path)) return json(res,400,{error:'Bukti pembayaran wajib diunggah.'});
  const f=await supa('/storage/v1/object/payment-proofs/'+path);
  if(!f.ok) return json(res,400,{error:'Bukti pembayaran gagal dibaca. Unggah ulang.'});
  const file=Buffer.from(await f.arrayBuffer());
  if(file.length>5*1024*1024 || !isImage(file,path)){
   await supa('/storage/v1/object/payment-proofs/'+path,{method:'DELETE'});
   return json(res,400,{error:'File bukti bukan gambar yang valid atau terlalu besar.'});
  }
  const order_code='PZ-'+Date.now().toString(36).toUpperCase()+'-'+crypto.randomBytes(2).toString('hex').toUpperCase();
  const url=process.env.SUPABASE_URL.replace(/\/$/,'')+'/rest/v1/orders';
  const r=await fetch(url,{method:'POST',headers:{apikey:SUPABASE_SERVICE_ROLE_KEY,Authorization:'Bearer '+SUPABASE_SERVICE_ROLE_KEY,'Content-Type':'application/json',Prefer:'return=minimal'},body:JSON.stringify({order_code,customer_name:name,whatsapp:wa,service_name:service+' ['+category+']',target_url:target,quantity,total_price,payment_proof_path:path,payment_status:'pending',order_status:'waiting'})});
  if(!r.ok){const t=await r.text(); console.error('Supabase insert:',t);return json(res,502,{error:'Database menolak pesanan. Periksa struktur tabel orders.'});}
  await notify(`🛒 Pesanan baru ${order_code}\nPelanggan: ${name} (${wa})\nProduk: ${service} × ${quantity}\nTotal: Rp${total_price.toLocaleString('id-ID')}\nTujuan: ${target}\nBukti sudah diunggah, menunggu verifikasi.\nhttps://${req.headers.host}/admin.html`);
 return json(res,201,{ok:true,order_code,total_price});
 } catch(e){ console.error(e); return json(res,500,{error:'Terjadi kesalahan server.'}); }
};
