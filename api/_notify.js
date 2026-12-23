// Kirim notifikasi ke Telegram admin. Gagal kirim tidak boleh menggagalkan pesanan.
module.exports=async(text)=>{
 const {TELEGRAM_BOT_TOKEN:t,TELEGRAM_CHAT_ID:c}=process.env;
 if(!t||!c)return;
 const ac=new AbortController(),timer=setTimeout(()=>ac.abort(),3000);
 try{
  const r=await fetch('https://api.telegram.org/bot'+t+'/sendMessage',{method:'POST',signal:ac.signal,headers:{'Content-Type':'application/json'},body:JSON.stringify({chat_id:c,text,disable_web_page_preview:true})});
  if(!r.ok)console.error('Telegram gagal:',r.status);
 }catch(e){console.error('Telegram error:',e.name);}
 finally{clearTimeout(timer);}
};
