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
