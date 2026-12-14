// Monitor de e-mails do painel administrativo.
// Protegido por functions/api/admin/_middleware.js (Cloudflare Access).
// Requer binding D1 EMAIL_DB apontando para o banco do Worker pazqueilumina-lembretes.
// Nunca expor payload_json, destinatários, hashes, IDs do Resend ou segredos.
function respond(body,status=200) {
  return new Response(JSON.stringify(body), {status,headers:{
    'Content-Type':'application/json; charset=utf-8',
    'Cache-Control':'private, no-store',
    'X-Content-Type-Options':'nosniff',
    'Referrer-Policy':'same-origin'
  }});
}
const safeCount = n => Number.isFinite(Number(n)) ? Math.max(0,Number(n)) : 0;
const safeText = (value,max=160) => String(value||'').replace(/\b[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}\b/gi,'[e-mail]').slice(0,max);
const VALID_TABLES = new Set(['reminder_deliveries','monthly_deliveries','weekly_deliveries','email_worker_runs','pqi_comm_state','pqi_comm_attempts','pqi_mailtrap_attempts','subscription_welcome_deliveries']);
async function monitorTables(db) {
 const result=await db.prepare("SELECT name FROM sqlite_master WHERE type='table'").all();
 return new Set(result.results.map(r=>r.name).filter(name=>VALID_TABLES.has(name)));
}
async function deliveryStats(db,table,start,end,now) {
  if(!VALID_TABLES.has(table) || table==='email_worker_runs') throw Error('Tabela inválida');
  const row = await db.prepare(`SELECT
    COUNT(*) AS total,
    COALESCE(SUM(CASE WHEN status='sent' THEN 1 ELSE 0 END),0) AS sent,
    COALESCE(SUM(CASE WHEN status='failed' THEN 1 ELSE 0 END),0) AS failed,
    COALESCE(SUM(CASE WHEN status='sending' AND lease_until < ? THEN 1 ELSE 0 END),0) AS stalled,
    MAX(CASE WHEN status='sent' THEN updated_at ELSE NULL END) AS last_sent_at,
    MAX(updated_at) AS last_activity_at
    FROM ${table} WHERE updated_at >= ? AND updated_at < ?`).bind(now,start,end).first();
  const recent = await db.prepare(`SELECT status,attempts,last_error,updated_at,
    ${table==='reminder_deliveries' ? 'reminder_type,event_id' : table==='weekly_deliveries' ? 'week_key' : 'month_key'}
    FROM ${table}
    WHERE updated_at >= ? AND updated_at < ? AND (status='failed' OR (status='sending' AND lease_until < ?))
    ORDER BY updated_at DESC LIMIT 8`).bind(start,end,now).all();
  return {
    total:safeCount(row?.total),sent:safeCount(row?.sent),failed:safeCount(row?.failed),stalled:safeCount(row?.stalled),
    lastSentAt:row?.last_sent_at||null,lastActivityAt:row?.last_activity_at||null,
    failures:(Array.isArray(recent?.results)?recent.results:[]).map(item=>({
      kind:table==='reminder_deliveries'?'lembrete':table==='weekly_deliveries'?'semanal':'mensal',
      category:table==='reminder_deliveries'?String(item.reminder_type||'').slice(0,8):String(table==='weekly_deliveries'?item.week_key:item.month_key||'').slice(0,18),
      eventId:table==='reminder_deliveries'?String(item.event_id||'').slice(0,64):null,
      status:item.status==='failed'?'failed':'stalled',
      attempts:safeCount(item.attempts),at:item.updated_at||null,
      error:safeText(item.last_error|| (item.status==='sending'?'Envio interrompido ou expirado.':'Falha não detalhada.'))
    }))
  };
}
async function unifiedHistory(db,tables,start,end,recentStart,now){
 if(!tables.has('pqi_comm_state')||!tables.has('pqi_comm_attempts'))return null;
 const state=await db.prepare('SELECT data FROM pqi_comm_state WHERE id=1').first();
 let cut;try{cut=JSON.parse(state?.data||'{}').installedAt;}catch{return null;}
 if(!cut||!Number.isFinite(Date.parse(cut)))return null;
 const sources=[];
 for(const [table,kind] of [['reminder_deliveries',"CASE WHEN event_id LIKE 'evt-teste-%' THEN 'test:'||reminder_type ELSE reminder_type END"],['monthly_deliveries',"CASE WHEN month_key LIKE 'test-%' THEN 'test:monthly' ELSE 'monthly' END"],['weekly_deliveries',"CASE WHEN week_key LIKE 'test-%' THEN 'test:weekly' ELSE 'weekly' END"]]){
  if(tables.has(table))sources.push({sql:"SELECT "+kind+" AS kind,status,updated_at AS at,last_error AS error FROM "+table+" WHERE updated_at<?",args:[cut]});
 }
 if(tables.has('subscription_welcome_deliveries'))sources.push({sql:"SELECT 'welcome' AS kind,CASE WHEN sent_at IS NOT NULL THEN 'sent' WHEN last_error IS NOT NULL THEN 'failed' ELSE 'pending' END AS status,COALESCE(sent_at,created_at) AS at,last_error AS error FROM subscription_welcome_deliveries WHERE COALESCE(sent_at,created_at)<?",args:[cut]});
 // D1 limita cada UNION ALL a cinco SELECTs. Separe as quatro fontes
 // anteriores à instalação das duas atuais, preservando o corte exclusivo.
 const legacy=sources.splice(0);
 sources.push({sql:"SELECT kind,status,at,error FROM pqi_comm_attempts WHERE at>=?",args:[cut]});
 if(tables.has('pqi_mailtrap_attempts'))sources.push({sql:"SELECT kind,CASE WHEN status='uncertain' THEN 'failed' ELSE status END AS status,at,error FROM pqi_mailtrap_attempts WHERE at>=?",args:[cut]});
 const labels={monthly:'Agenda mensal',weekly:'Agenda semanal','24h':'Lembrete de 24 horas','1h':'Lembrete de 1 hora',signup:'Confirmação de inscrição',cancel:'Confirmação de cancelamento',welcome:'Boas-vindas'};
 async function stats(a,b){
  const totals={realSent:0,testSent:0,failed:0,failures:[]};
  for(const group of [legacy,sources]){
   if(!group.length)continue;
   const history='WITH history AS ('+group.map(s=>s.sql).join(' UNION ALL ')+') ';
   const args=[...group.flatMap(s=>s.args),a,b];
   const r=await db.prepare(history+`SELECT
    SUM(CASE WHEN status='sent' AND kind NOT LIKE 'test:%' THEN 1 ELSE 0 END) AS realSent,
    SUM(CASE WHEN status='sent' AND kind LIKE 'test:%' THEN 1 ELSE 0 END) AS testSent,
    SUM(CASE WHEN status='failed' THEN 1 ELSE 0 END) AS failed
    FROM history WHERE at>=? AND at<?`).bind(...args).first();
   for(const key of ['realSent','testSent','failed'])totals[key]+=safeCount(r[key]);
   if(!safeCount(r.failed))continue;
   const list=await db.prepare(history+"SELECT kind,at,error FROM history WHERE at>=? AND at<? AND status='failed' ORDER BY at DESC LIMIT 12").bind(...args).all();
   for(const x of list.results){
    const kind=String(x.kind||'Envio');
    totals.failures.push({label:(kind.startsWith('test:')?'Teste · ':'')+(labels[kind.replace(/^test:/,'')]||safeText(kind)),at:x.at,error:safeText(x.error),status:'failed'});
   }
  }
  totals.failures.sort((x,y)=>String(y.at).localeCompare(String(x.at)));
  totals.failures=totals.failures.slice(0,12);
  return totals;
 }
 return {annual:await stats(start,end),recent:await stats(recentStart,now)};
}

export async function onRequestGet({env,request}) {
  if(!env.EMAIL_DB || typeof env.EMAIL_DB.prepare!=='function') {
    return respond({status:'not_configured',message:'Vincule o banco D1 pazqueilumina-lembretes ao projeto Pages com o nome EMAIL_DB.'});
  }
  const db=env.EMAIL_DB;
  // O ano do monitor é independente do filtro de datas do restante do Dashboard.
  const now=new Date(),currentYear=Number(new Intl.DateTimeFormat('en-US',{timeZone:'America/Sao_Paulo',year:'numeric'}).format(now));
  const param=new URL(request.url).searchParams.get('year');
  const year=param===null?currentYear:Number(param);
  if((param!==null&&!/^\d{4}$/.test(param))||!Number.isInteger(year)||year<2026||year>currentYear) {
    return respond({status:'invalid_year',message:'Ano inválido para o monitor de e-mails.'},400);
  }
  const start=new Date(Date.UTC(year,0,1,3)).toISOString();
  const end=new Date(Date.UTC(year+1,0,1,3)).toISOString();
  const nowIso=now.toISOString(),recentStart=new Date(now.getTime()-30*86400000).toISOString();
  let stage='estrutura do banco';
  try {
    const tables=await monitorTables(db);
    const [hasReminder,hasMonthly,hasWeekly,hasRuns]=['reminder_deliveries','monthly_deliveries','weekly_deliveries','email_worker_runs'].map(name=>tables.has(name));
    const stats=async (name,from,to)=>{
      try{return await deliveryStats(db,name,from,to,nowIso);}
      catch(error){
        const label={reminder_deliveries:'lembretes',monthly_deliveries:'agenda mensal',weekly_deliveries:'agenda semanal'}[name];
        throw Object.assign(new Error('Falha nas entregas'),{cause:error,monitorStage:label});
      }
    };
    if(!hasReminder) return respond({status:'incomplete',message:'Tabela de lembretes não encontrada no D1 vinculado. Confira o banco selecionado.'});
    const [reminder,monthly,weekly,recentReminder,recentMonthly,recentWeekly]=await Promise.all([
      stats('reminder_deliveries',start,end),
      hasMonthly?stats('monthly_deliveries',start,end):Promise.resolve(null),
      hasWeekly?stats('weekly_deliveries',start,end):Promise.resolve(null),
      stats('reminder_deliveries',recentStart,nowIso),
      hasMonthly?stats('monthly_deliveries',recentStart,nowIso):Promise.resolve(null),
      hasWeekly?stats('weekly_deliveries',recentStart,nowIso):Promise.resolve(null)
    ]);
    stage='execuções do agendador';
    let runs=[];
    if(hasRuns) {
      const result=await db.prepare(`SELECT job,last_run_at,last_success_at,last_error_at,last_error
        FROM email_worker_runs WHERE job IN ('cron','reminders','monthly','test_templates','test_monthly','weekly','test_weekly')`).all();
      runs=(Array.isArray(result?.results)?result.results:[]).map(r=>({
        job:String(r.job||''),lastRunAt:r.last_run_at||null,lastSuccessAt:r.last_success_at||null,
        lastErrorAt:r.last_error_at||null,error:r.last_error?safeText(r.last_error):null
      }));
    }
    const cron=runs.find(r=>r.job==='cron')||null;
    const staleCron=!!cron?.lastRunAt && (now.getTime()-Date.parse(cron.lastRunAt)>15*60000);
    const executionErrors=runs.filter(r=>!!r.error);
    const failures=[...reminder.failures,...(monthly?.failures||[]),...(weekly?.failures||[])].sort((a,b)=>String(b.at).localeCompare(String(a.at))).slice(0,12);
    const recentFailures=[...recentReminder.failures,...(recentMonthly?.failures||[]),...(recentWeekly?.failures||[])].sort((a,b)=>String(b.at).localeCompare(String(a.at))).slice(0,12);
    stage='histórico consolidado';
    let unified,historyUnavailable=false;
    try{unified=await unifiedHistory(db,tables,start,end,recentStart,nowIso);}
    catch{
      historyUnavailable=true;
      console.error('Monitor de e-mails: histórico consolidado indisponível');
    }
    return respond({
      status:'ok',historyUnavailable,year,periodStart:start,periodEnd:end,
      deliveries:{
        sent:reminder.sent+(monthly?.sent||0)+(weekly?.sent||0),failed:reminder.failed+(monthly?.failed||0)+(weekly?.failed||0),
        stalled:reminder.stalled+(monthly?.stalled||0)+(weekly?.stalled||0),
        lastSentAt:[reminder.lastSentAt,monthly?.lastSentAt,weekly?.lastSentAt].filter(Boolean).sort().at(-1)||null,
        reminders:reminder,monthly:monthly?{...monthly,failures:undefined}:null,
        monthlyReady:hasMonthly,weeklyReady:hasWeekly,failures,...(historyUnavailable?{sent:null,failed:null,failures:[]}:unified?{unified:true,realSent:unified.annual.realSent,testSent:unified.annual.testSent,sent:unified.annual.realSent+unified.annual.testSent,failed:unified.annual.failed,failures:unified.annual.failures}: {})
      },
      alerts:{
        windowDays:30,failed:recentReminder.failed+(recentMonthly?.failed||0)+(recentWeekly?.failed||0),
        stalled:recentReminder.stalled+(recentMonthly?.stalled||0)+(recentWeekly?.stalled||0),failures:recentFailures,...(historyUnavailable?{failed:null,failures:[]}:unified?{failed:unified.recent.failed,failures:unified.recent.failures}:{})
      },
      monitor:{
        installed:hasRuns,pending:hasRuns&&!cron,lastRunAt:cron?.lastRunAt||null,lastSuccessAt:cron?.lastSuccessAt||null,
        stale:staleCron,executionErrors:executionErrors.length,
        errors:executionErrors.map(r=>({job:r.job,error:r.error,at:r.lastErrorAt})).slice(0,8)
      },
      checkedAt:nowIso
    });
  } catch(e) {
    // Não retornar SQL nem detalhes internos ao navegador.
    const step=e?.monitorStage||stage;
    const detail=String(e?.cause?.message||e?.message||'');
    const reason=/no such (column|table)/i.test(detail)?'estrutura incompatível':
      /quota|limit exceeded/i.test(detail)?'limite do banco':
      /timeout|timed out/i.test(detail)?'tempo esgotado':'consulta indisponível';
    console.error('Monitor de e-mails',step,reason);
    return respond({status:'error',message:'Falha no monitor de e-mails ('+step+'): '+reason+'.'},503);
  }
}
