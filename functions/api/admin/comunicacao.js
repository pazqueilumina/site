// Comunicação — área protegida pelo middleware de Cloudflare Access.
// D1 compartilhado com Worker. Nunca retorna destinatários, payloads reais, tokens ou chaves.
const TYPES=['monthly','weekly','24h','1h','signup','cancel'];
const TABLES=['reminder_deliveries','monthly_deliveries','weekly_deliveries','subscription_welcome_deliveries','monthly_subscribers','pqi_comm_settings','pqi_comm_state','pqi_comm_templates','pqi_comm_tests','pqi_comm_attempts','pqi_mailtrap_attempts'];
const respond=(body,status=200)=>new Response(JSON.stringify(body),{status,headers:{'Content-Type':'application/json; charset=utf-8','Cache-Control':'private, no-store','X-Content-Type-Options':'nosniff','Referrer-Policy':'same-origin'}});
const clean=v=>String(v||'').replace(/\b[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}\b/gi,'[e-mail]').slice(0,180);
const num=v=>Number.isFinite(Number(v))?Math.max(0,Number(v)):0;
async function tables(db){return new Set((await db.prepare("SELECT name FROM sqlite_master WHERE type='table'").all()).results.map(r=>r.name).filter(x=>TABLES.includes(x)));}
async function state(db,names){if(!names.has('pqi_comm_state'))return {active:false,data:{},at:null};const row=await db.prepare('SELECT updated_at,data FROM pqi_comm_state WHERE id=1').first();let data={};try{data=JSON.parse(row?.data||'{}');}catch{}return {active:!!row&&data.version===1&&Date.now()-Date.parse(row.updated_at)<15*60000,data,at:row?.updated_at||null};}
async function cloudflare(env){
 if(!env.CF_ACCOUNT_ID||!env.CF_ANALYTICS_TOKEN)return {status:'not_configured',message:'CF_ACCOUNT_ID e CF_ANALYTICS_TOKEN com leitura de Analytics da conta são necessários.'};
 const now=new Date().toISOString(),day=now.slice(0,10),month=day.slice(0,7)+'-01';
 async function query(kind,start,end){
  const workers=kind==='workers',fields=workers?'requests':'rowsRead rowsWritten';
  const query=workers?'query Q($a:string,$s:string,$e:string){viewer{accounts(filter:{accountTag:$a}){workersInvocationsAdaptive(limit:1,filter:{datetime_geq:$s,datetime_leq:$e}){sum{'+fields+'}}}}}':'query Q($a:string,$s:string,$e:string){viewer{accounts(filter:{accountTag:$a}){d1AnalyticsAdaptiveGroups(limit:1,filter:{date_geq:$s,date_leq:$e}){sum{'+fields+'}}}}}';
  try{
   const r=await fetch('https://api.cloudflare.com/client/v4/graphql',{method:'POST',headers:{Authorization:'Bearer '+env.CF_ANALYTICS_TOKEN,'Content-Type':'application/json'},body:JSON.stringify({query,variables:{a:env.CF_ACCOUNT_ID,s:start,e:end}}),redirect:'manual',signal:AbortSignal.timeout(8000)});
   if(!r.ok)return null;const data=await r.json();if(data.errors?.length)return null;
   const rows=data.data?.viewer?.accounts?.[0]?.[workers?'workersInvocationsAdaptive':'d1AnalyticsAdaptiveGroups'];
   if(!Array.isArray(rows))return null;
   return workers?{requests:rows.reduce((s,r)=>s+num(r.sum?.requests),0)}:{reads:rows.reduce((s,r)=>s+num(r.sum?.rowsRead),0),writes:rows.reduce((s,r)=>s+num(r.sum?.rowsWritten),0)};
  }catch{return null;}
 }
 const [wd,wm,dd,dm]=await Promise.all([query('workers',day+'T00:00:00Z',now),query('workers',month+'T00:00:00Z',now),query('d1',day,day),query('d1',month,day)]);
 return {status:wd||wm||dd||dm?'ok':'unavailable',day:{workers:wd,d1:dd},month:{workers:wm,d1:dm},checkedAt:now,limits:{requests:100000,reads:5000000,writes:100000}};
}
export async function onRequestGet({env,request}){
 if(new URL(request.url).searchParams.get('cloudflare')==='1')return respond(await cloudflare(env));
 const db=env.EMAIL_DB;if(!db?.prepare)return respond({status:'not_configured',message:'Binding EMAIL_DB não configurado.'},503);
 try{
  const names=await tables(db),st=await state(db,names),now=new Date().toISOString(),day=now.slice(0,10)+'T00:00:00.000Z',month=now.slice(0,7)+'-01T00:00:00.000Z';
  const templates=names.has('pqi_comm_templates')?(await db.prepare('SELECT kind,subject,html FROM pqi_comm_templates').all()).results:[];
  const settings=names.has('pqi_comm_settings')?(await db.prepare('SELECT kind,enabled,updated_at FROM pqi_comm_settings').all()).results:[];
  const tests=names.has('pqi_comm_tests')?(await db.prepare('SELECT id,kind,status,created_at,updated_at,error FROM pqi_comm_tests ORDER BY created_at DESC LIMIT 20').all()).results:[];
  let active=0,weekly=0;
  if(names.has('monthly_subscribers')){
   const cols=(await db.prepare('PRAGMA table_info(monthly_subscribers)').all()).results;
   const hasWeekly=cols.some(x=>x.name==='weekly_opt_in');
   const row=await db.prepare("SELECT COUNT(*) AS active,"+(hasWeekly?"COALESCE(SUM(weekly_opt_in),0)":"0")+" AS weekly FROM monthly_subscribers WHERE status='active'").first();
   active=num(row?.active);weekly=num(row?.weekly);
  }
  const cut=st.data.installedAt||now,history=[],legacy={day:0,month:0};
  const oldTables=[['reminder_deliveries',"CASE WHEN event_id LIKE 'evt-teste-%' THEN 'test:'||reminder_type ELSE reminder_type END"],['monthly_deliveries',"CASE WHEN month_key LIKE 'test-%' THEN 'test:monthly' ELSE 'monthly' END"],['weekly_deliveries',"CASE WHEN week_key LIKE 'test-%' THEN 'test:weekly' ELSE 'weekly' END"]];
  for(const [t,kind] of oldTables)if(names.has(t)){
   const r=await db.prepare("SELECT "+kind+" AS kind,status,updated_at AS at,last_error AS error FROM "+t+" WHERE updated_at<? ORDER BY updated_at DESC LIMIT 35").bind(cut).all();
   history.push(...r.results.map(x=>({...x,legacy:true})));
   const c=await db.prepare("SELECT COUNT(*) AS month,COALESCE(SUM(CASE WHEN updated_at>=? THEN 1 ELSE 0 END),0) AS day FROM "+t+" WHERE status='sent' AND updated_at>=? AND updated_at<?").bind(day,month,cut).first();legacy.day+=num(c?.day);legacy.month+=num(c?.month);
  }
  if(names.has('subscription_welcome_deliveries')){
   const r=await db.prepare("SELECT 'welcome' AS kind,CASE WHEN sent_at IS NOT NULL THEN 'sent' WHEN last_error IS NOT NULL THEN 'failed' ELSE 'pending' END AS status,COALESCE(sent_at,created_at) AS at,last_error AS error FROM subscription_welcome_deliveries WHERE COALESCE(sent_at,created_at)<? ORDER BY at DESC LIMIT 35").bind(cut).all();history.push(...r.results.map(x=>({...x,legacy:true})));
   const c=await db.prepare("SELECT COUNT(*) AS month,COALESCE(SUM(CASE WHEN sent_at>=? THEN 1 ELSE 0 END),0) AS day FROM subscription_welcome_deliveries WHERE sent_at>=? AND sent_at<?").bind(day,month,cut).first();legacy.day+=num(c?.day);legacy.month+=num(c?.month);
  }
  let attempts={day:0,month:0,sinceQuota:0};
  const q=st.data.quota||null;
  if(names.has('pqi_comm_attempts')){
   const r=await db.prepare('SELECT kind,status,at,error FROM pqi_comm_attempts ORDER BY at DESC LIMIT 100').all();history.push(...r.results.map(x=>({...x,legacy:false,provider:'Resend'})));
   const c=await db.prepare("SELECT COUNT(*) AS month,COALESCE(SUM(CASE WHEN at>=? THEN 1 ELSE 0 END),0) AS day,COALESCE(SUM(CASE WHEN at>=? THEN 1 ELSE 0 END),0) AS sinceQuota FROM pqi_comm_attempts WHERE at>=? AND status IN ('sent','reserved','failed')").bind(day,q?.checkedAt||now,month).first();
   attempts={day:num(c?.day),month:num(c?.month),sinceQuota:num(c?.sinceQuota)};
  }
  let mailtrap=null;
  if(st.data.mailtrap||names.has('pqi_mailtrap_attempts')){
   mailtrap={configured:false,localDailyLimit:null,...st.data.mailtrap,day:0,month:0};
   if(names.has('pqi_mailtrap_attempts')){
    const r=await db.prepare('SELECT kind,status,at,error FROM pqi_mailtrap_attempts ORDER BY at DESC LIMIT 100').all();
    history.push(...r.results.map(x=>({...x,legacy:false,provider:'Mailtrap'})));
    const c=await db.prepare("SELECT COUNT(*) AS month,COALESCE(SUM(CASE WHEN at>=? THEN 1 ELSE 0 END),0) AS day FROM pqi_mailtrap_attempts WHERE at>=? AND status IN ('sent','reserved','failed','uncertain')").bind(day,month).first();
    mailtrap.day=num(c?.day);mailtrap.month=num(c?.month);
   }
  }
  return respond({status:'ok',mailtrap,worker:{ready:st.active,at:st.at,version:st.data.version||null,scheduleAt:st.data.scheduleAt||null,previewRevision:st.data.previewRevision||null},settings:settings.filter(x=>TYPES.includes(x.kind)),templates:templates.filter(x=>TYPES.includes(x.kind)).map(x=>({...x,meta:st.data.previewMeta?.[x.kind]||null})),tests:tests.map(x=>({...x,error:clean(x.error)})),history:history.sort((a,b)=>String(b.at).localeCompare(String(a.at))).slice(0,100).map(x=>({...x,error:clean(x.error)})),subscribers:{active,weekly},upcoming:st.data.upcoming||[],fixedRecipients:st.data.fixedRecipients??null,quota:{diagnostic:st.data.quotaDiagnostic||null,official:q,local:{day:legacy.day+attempts.day,month:legacy.month+attempts.month},sinceQuota:attempts.sinceQuota,limits:{day:100,month:3000},reserve:{day:15,month:300}},checkedAt:now});
 }catch(e){console.error('Falha na leitura de Comunicação.');return respond({status:'error',message:'Não foi possível consultar o D1 de e-mails.'},503);}
}
export async function onRequestPost({env,request}){
 const url=new URL(request.url);
 if(request.headers.get('Origin')!==url.origin||(request.headers.get('Sec-Fetch-Site')&&request.headers.get('Sec-Fetch-Site')!=='same-origin'))return respond({message:'Origem não autorizada.'},403);
 if(!(request.headers.get('Content-Type')||'').toLowerCase().startsWith('application/json'))return respond({message:'Formato inválido.'},415);
 const raw=await request.text();if(raw.length>1024)return respond({message:'Solicitação muito grande.'},413);
 let b;try{b=JSON.parse(raw);}catch{return respond({message:'Dados inválidos.'},400);}
 if(b?.action!=='testBatch'&&!TYPES.includes(b?.kind))return respond({message:'Tipo inválido.'},400);
 const db=env.EMAIL_DB;if(!db?.prepare)return respond({message:'Banco não configurado.'},503);
 try{
  const names=await tables(db),st=await state(db,names);if(!st.active)return respond({message:'Worker de Comunicação não está conectado ou está desatualizado.'},503);
  const now=new Date().toISOString();
  if(b.action==='toggle'&&typeof b.enabled==='boolean'){
   const result=await db.prepare('UPDATE pqi_comm_settings SET enabled=?,updated_at=? WHERE kind=?').bind(Number(b.enabled),now,b.kind).run();
   if(result.meta?.changes!==1)return respond({message:'Configuração não encontrada.'},409);
   return respond({status:'ok',message:'Configuração salva. A próxima execução usará a nova situação.'});
  }
  if(['test','testBatch'].includes(b.action)&&b.confirm===true){
   const kinds=b.action==='test'?[b.kind]:b.kinds;
   if(!Array.isArray(kinds)||kinds.length<1||kinds.length>6||new Set(kinds).size!==kinds.length||!kinds.every(k=>TYPES.includes(k)))return respond({message:'Seleção de modelos inválida.'},400);
   const email=String(b.email||'').trim().toLowerCase();
   if(email.length>254||!/^[^\s@]{1,64}@[^\s@]{1,190}\.[^\s@]{2,}$/.test(email))return respond({message:'E-mail de teste inválido.'},400);
   const ids=kinds.map(()=>crypto.randomUUID()),since=new Date(Date.now()-3600000).toISOString();
   const values=kinds.map(()=>"(?,?,?,'queued',?,?)").join(',');
   const args=kinds.flatMap((kind,i)=>[ids[i],kind,email,now,now]);
   const r=await db.prepare("WITH jobs(id,kind,email,status,created_at,updated_at) AS (VALUES "+values+") INSERT INTO pqi_comm_tests(id,kind,email,status,created_at,updated_at) SELECT id,kind,email,status,created_at,updated_at FROM jobs WHERE (SELECT COUNT(*) FROM pqi_comm_tests WHERE created_at>=?)+?<=6 AND (SELECT COUNT(*) FROM pqi_comm_tests WHERE status IN ('queued','sending'))+?<=6").bind(...args,since,kinds.length,kinds.length).run();
   if(r.meta?.changes!==kinds.length)return respond({message:'Limite de seis testes por hora ou seis pendentes atingido. Reduza a seleção ou aguarde.'},429);
   return respond({status:'ok',ids,message:kinds.length+' teste(s) na fila. Confira o histórico após o próximo cron.'},202);
  }
  return respond({message:'Ação inválida.'},400);
 }catch(e){console.error('Falha na operação de Comunicação.');return respond({message:'Não foi possível executar a operação.'},503);}
}
