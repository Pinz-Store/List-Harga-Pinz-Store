const {supa}=require('./_supa');
// Tanda tangan banyak gambar ulasan sekaligus (berlaku 1 jam). Mengembalikan {path: url}.
module.exports=async(paths)=>{
 const out={};
 if(!paths.length)return out;
 const r=await supa('/storage/v1/object/sign/review-images',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({expiresIn:3600,paths})});
 if(!r.ok)return out;
 for(const x of await r.json())if(x.signedURL)out[x.path]=process.env.SUPABASE_URL.replace(/\/$/,'')+'/storage/v1'+x.signedURL;
 return out;
};
