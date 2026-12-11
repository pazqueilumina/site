function normalizarTituloVinculo(s){
 return String(s||'').normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase().replace(/[^a-z0-9]+/g,' ').trim();
}
function sugerirVinculosAgenda(p,agenda,acervo=[]){
 if(!Array.isArray(agenda)||p.eventoId||p.situacaoAgenda==='online')return [];
 const norm=normalizarTituloVinculo,titulo=norm(p.titulo);
 if(!titulo)return [];
 const ocupados=new Set(acervo.filter(x=>x.pid!==p.pid&&x.ativo!==false&&x.eventoId).map(x=>x.eventoId));
 return agenda.filter(e=>e.id&&!ocupados.has(e.id)).flatMap(e=>{
  const t=norm(e.titulo);if(!t)return [];
  const exato=t===titulo,parcial=!exato&&Math.min(t.length,titulo.length)>=15&&(titulo.startsWith(t+' ')||t.startsWith(titulo+' '));
  if(!exato&&!parcial)return [];
  const dia=!!p.data&&p.data===e.data;
  const centro=!!p.centroId&&!!e.localId&&p.centroId===e.localId;
  const conflito=!!p.centroId&&!!e.localId&&!centro;
  const distancia=p.data&&e.data?Math.abs(Date.parse(p.data)-Date.parse(e.data))/86400000:Infinity;
  const forte=exato&&dia&&centro&&!p.dataAproximada;
  return [{evento:e,forte,exato,dia,centro,conflito,distancia,score:(exato?40:20)+(dia?30:distancia<=7?15:0)+(centro?25:0)-(conflito?20:0)}];
 }).sort((a,b)=>b.score-a.score||a.distancia-b.distancia||a.evento.data.localeCompare(b.evento.data));
}
function situacaoVinculoAgenda(p,agenda,acervo=[]){
 if(!p.eventoId&&p.situacaoAgenda==='online')return 'online';
 if(!Array.isArray(agenda))return 'indisponivel';
 if(!p.eventoId)return sugerirVinculosAgenda(p,agenda,acervo).length?'possivelAgenda':'semAgenda';
 const e=agenda.find(x=>x.id===p.eventoId);
 if(!e)return 'vinculoInvalido';
 if(p.data&&p.data!==e.data)return 'divergenciaData';
 return 'comAgenda';
}
function eventosSemAcervo(agenda,acervo,hoje,semGravacao=[]){
 const ids=new Set(acervo.filter(p=>p.ativo!==false&&p.eventoId).map(p=>p.eventoId));
 const dispensados=new Set(semGravacao);
 return agenda.filter(e=>e.id&&e.data<hoje&&!ids.has(e.id)&&!dispensados.has(e.id));
}

function hojeBrasilia(now=new Date()){
 const p=Object.fromEntries(new Intl.DateTimeFormat('en-GB',{timeZone:'America/Sao_Paulo',year:'numeric',month:'2-digit',day:'2-digit'}).formatToParts(now).map(x=>[x.type,x.value]));return p.year+'-'+p.month+'-'+p.day;
}
function materialPodeSerPendente(p,agenda,hoje=hojeBrasilia()){
 if(!Array.isArray(agenda))return false;
 const evento=p.eventoId?agenda.find(e=>e.id===p.eventoId):null;
 if(p.eventoId&&!evento)return false;
 const data=evento?.data||p.data;
 return p.ativo!==false&&/^\d{4}-\d{2}-\d{2}$/.test(data||'')&&data<hoje;
}

