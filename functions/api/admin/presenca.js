const pages=new Set(['Agenda','Inscritos','Locais','Palestras','Shorts','Comunicação']);
const respond=(body,status=200)=>new Response(JSON.stringify(body),{status,headers:{'Content-Type':'application/json; charset=utf-8','Cache-Control':'private, no-store','X-Content-Type-Options':'nosniff'}});
export async function onRequestPost({request,env,data}){
 if(request.headers.get('Origin')!==new URL(request.url).origin)return respond({error:'Origem inválida'},403);
 if(!data.adminEmail)return respond({error:'Acesso restrito'},403);
 if(!env.EMAIL_DB)return respond({error:'Banco indisponível'},503);
 let body;try{body=await request.json();}catch{return respond({error:'JSON inválido'},400);}
 if(!pages.has(body?.page))return respond({error:'Página inválida'},400);
 const db=env.EMAIL_DB,now=Date.now();
 try{
  await db.prepare('CREATE TABLE IF NOT EXISTS pqi_admin_presence (email TEXT PRIMARY KEY, page TEXT NOT NULL, seen_at INTEGER NOT NULL)').run();
  await db.batch([db.prepare('DELETE FROM pqi_admin_presence WHERE seen_at<?').bind(now-120000),db.prepare('INSERT INTO pqi_admin_presence(email,page,seen_at) VALUES(?,?,?) ON CONFLICT(email) DO UPDATE SET page=excluded.page,seen_at=excluded.seen_at').bind(data.adminEmail,body.page,now)]);
  const rows=await db.prepare('SELECT email,page FROM pqi_admin_presence WHERE seen_at>=? ORDER BY email').bind(now-120000).all();
  return respond({users:rows.results.map(r=>({name:r.email===data.adminEmail?'Você':r.email,page:r.page,self:r.email===data.adminEmail}))});
 }catch{return respond({error:'Presença indisponível'},503);}
}