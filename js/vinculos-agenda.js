function situacaoVinculoAgenda(p,agenda){
 if(!Array.isArray(agenda))return 'indisponivel';
 if(!p.eventoId)return 'semAgenda';
 const e=agenda.find(x=>x.id===p.eventoId);
 if(!e)return 'vinculoInvalido';
 if(p.data&&p.data!==e.data)return 'divergenciaData';
 return 'comAgenda';
}
function eventosSemAcervo(agenda,acervo,hoje){
 const ids=new Set(acervo.filter(p=>p.ativo!==false&&p.eventoId).map(p=>p.eventoId));
 return agenda.filter(e=>e.data<hoje&&!ids.has(e.id));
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
