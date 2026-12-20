const crypto = require('crypto');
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
  const order_code='PZ-'+Date.now().toString(36).toUpperCase()+'-'+crypto.randomBytes(2).toString('hex').toUpperCase();
  const url=process.env.SUPABASE_URL.replace(/\/$/,'')+'/rest/v1/orders';
  const r=await fetch(url,{method:'POST',headers:{apikey:SUPABASE_SERVICE_ROLE_KEY,Authorization:'Bearer '+SUPABASE_SERVICE_ROLE_KEY,'Content-Type':'application/json',Prefer:'return=minimal'},body:JSON.stringify({order_code,customer_name:name,whatsapp:wa,service_name:service+' ['+category+']',target_url:target,quantity,total_price:0,payment_status:'pending',order_status:'waiting'})});
  if(!r.ok){const t=await r.text(); console.error('Supabase insert:',t);return json(res,502,{error:'Database menolak pesanan. Periksa struktur tabel orders.'});}
  return json(res,201,{ok:true,order_code});
 } catch(e){ console.error(e); return json(res,500,{error:'Terjadi kesalahan server.'}); }
};
