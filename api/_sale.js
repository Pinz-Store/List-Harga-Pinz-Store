// Harga yang berlaku saat ini, dengan memperhitungkan jadwal diskon.
const active=(p,now=Date.now())=>!!p.sale_pct&&now>=Date.parse(p.sale_start)&&now<Date.parse(p.sale_end);
exports.effective=(p,now)=>{
 if(!active(p,now))return{price:p.price,old_price:p.old_price??null};
 const base=p.old_price||p.price;
 return{price:Math.max(1,Math.round(base*(100-p.sale_pct)/100)),old_price:base};
};
