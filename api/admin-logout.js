module.exports=(req,res)=>{res.setHeader('Set-Cookie','pinz_admin=; HttpOnly; Secure; SameSite=Strict; Path=/; Max-Age=0');return res.status(200).json({ok:true});};
