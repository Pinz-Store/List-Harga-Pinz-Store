exports.supa=(path,opts={})=>{
 const key=process.env.SUPABASE_SERVICE_ROLE_KEY;
 return fetch(process.env.SUPABASE_URL.replace(/\/$/,'')+path,{...opts,headers:{apikey:key,Authorization:'Bearer '+key,...opts.headers}});
};
