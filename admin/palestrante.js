'use strict';
const $=id=>document.getElementById(id),nf=n=>Number(n).toLocaleString('pt-BR'),pad=n=>String(n).padStart(2,'0');
const iso=d=>d.getFullYear()+'-'+pad(d.getMonth()+1)+'-'+pad(d.getDate());
const date=s=>/^\d{4}-\d{2}-\d{2}$/.test(s||'')?new Date(s+'T12:00:00'):null;
const shortDate=d=>pad(d.getDate())+'/'+pad(d.getMonth()+1)+'/'+String(d.getFullYear()).slice(-2);
const fmtDate=s=>{const d=date(s);return d?shortDate(d):'Sem data';};
const fmtMonthYear=(d,month='long')=>d.toLocaleDateString('pt-BR',{month,year:'numeric'}).replace(/\s+de\s+/gi,' ').replace(/\./g,'');
const duration=s=>{const v=String(s||'').trim();if(!/^\d+(?::[0-5]\d){1,2}$/.test(v))return null;const n=v.split(':').reduce((a,b)=>a*60+Number(b),0);return n>0&&Number.isSafeInteger(n)?n:null;};
// O cadastro atual prevalece; a cópia pública só complementa o mesmo ID e a mesma gravação.
function integrarDuracoesAcervo(registros,publicados){
 const byId=new Map(publicados.filter(p=>p.ativo!==false&&p.pid).map(p=>[p.pid,p]));
 return registros.map(p=>{if(duration(p.duracao)!==null)return p;const q=byId.get(p.pid);
  if(!q||!p.youtubeId||p.youtubeId!==q.youtubeId||duration(q.duracao)===null)return p;
  return {...p,duracao:q.duracao};
 });
}
const naoGravada=p=>p.situacaoGravacao==='nao-gravada';
// A duração informada no cadastro é válida mesmo quando a apresentação não foi gravada.
const tempoGravado=p=>duration(p.duracao);
const statusDuracao=p=>p.seconds!==null?hm(p.seconds):naoGravada(p)?'Não foi gravada':p.agendaOnly?'Sem vínculo com Acervo':PqiVideo.link(p)||p.audio?'Duração não cadastrada':'Sem gravação cadastrada';
const hm=seconds=>{if(seconds==null)return '—';const m=Math.round(seconds/60),h=Math.floor(m/60);return h?nf(h)+'h'+pad(m%60)+'min':nf(m)+'min';};
const chartTime=seconds=>{const m=Math.round(seconds/60),h=Math.floor(m/60);return h?nf(h)+'h'+(m%60?pad(m%60):''):nf(m)+'min';};
const agendaTime=hour=>{const m=/^(\d{2}):(\d{2})$/.exec(hour||'');return m?Number(m[1])+'h'+(m[2]==='00'?'':m[2]+'min'):hour;};
const el=(tag,text,cls)=>{const x=document.createElement(tag);if(text!=null)x.textContent=text;if(cls)x.className=cls;return x;};
const set=(id,value)=>$(id).textContent=value;
const empty=(host,msg)=>host.append(el('p',msg,'speaker-empty'));
const clear=id=>{$(id).replaceChildren();return $(id);};
const topicNames={'doutrina':'Doutrina e História','temas':'Reflexões','ultimos-dias':'Últimos Dias de Jesus','evangelho':'Evangelho','parabolas':'Parábolas','ministerio':'Ministério de Jesus'};
function tituloFraseApresentacao(titulo) {
  return formatarTituloSite(titulo);
}
let records=[],materials=[],agendaEvents=[],shorts=[],places=new Map(),placeDetails=new Map(),error=null,range={kind:'month'},applied={month:new Date().getMonth(),year:new Date().getFullYear(),start:'',end:''};
const today=()=>{const d=new Date();d.setHours(23,59,59,999);return d;};
const midnight=d=>new Date(d.getFullYear(),d.getMonth(),d.getDate());
function boundaries(){
 const now=today(),k=range.kind;
 if(k==='all')return [new Date(1900,0,1),now];
 if(k==='month')return [new Date(applied.year,applied.month,1),new Date(applied.year,applied.month+1,0,23,59,59,999)];
 if(k==='year')return [new Date(applied.year,0,1),new Date(applied.year,11,31,23,59,59,999)];
 if(k==='custom')return [new Date(applied.start+'T00:00:00'),new Date(applied.end+'T23:59:59.999')];
 const days=Number(k)||30,start=midnight(now);start.setDate(start.getDate()-(days-1));return [start,now];
}
const filtered=()=>{const [a,b]=boundaries();return records.filter(p=>p.when&&p.when>=a&&p.when<=b);};
function modalidadeApresentacao(p){
 if(p.situacaoAgenda==='online'&&!p.eventoId)return 'online';
 const local=String([p.centroId,p.localAgenda,p.endereco].filter(Boolean).join(' ')).normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase();
 if(/\b(online|on.line|you\s*tube|instagram|web.radio|webradio|live)\b/.test(local))return 'online';
 if(p.centroId||p.localAgenda)return 'presencial';
 return 'indefinida';
}

function consolidarAtividades(presentations,agenda,now){
 const norm=s=>String(s||'').normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase().replace(/[^a-z0-9]+/g,' ').trim();
 const past=e=>e.data<now.date||(e.data===now.date&&e.horario<=now.time);
 const months=new Set(agenda.map(e=>e.data.slice(0,7))),used=new Set(),linked=new Map();
 for(const e of agenda){const exact=presentations.filter(p=>e.id&&p.eventoId===e.id);if(exact.length===1){linked.set(e,exact[0]);used.add(exact[0]);}}
 const candidates=(e,p)=>p.situacaoAgenda!=='online'&&!p.eventoId&&norm(e.titulo)===norm(p.titulo)&&e.data===p.data&&!!e.localId&&e.localId===p.centroId;
 for(const e of agenda){if(linked.has(e))continue;const matches=presentations.filter(p=>!used.has(p)&&candidates(e,p));if(matches.length===1&&agenda.filter(x=>candidates(x,matches[0])).length===1){linked.set(e,matches[0]);used.add(matches[0]);}}
 const tipo=t=>/^programa\b/.test(norm(t))?'programa':/^live\b/.test(norm(t))?'live':'palestra';
 const records=agenda.filter(past).map(e=>{const p=linked.get(e);return {...(p||{}),titulo:e.titulo,data:e.data,when:date(e.data),horario:e.horario,centroId:e.localId||p?.centroId||'',localAgenda:e.local,endereco:e.endereco,eventoId:e.id||'',seconds:p?tempoGravado(p):null,approx:false,agendaOnly:!p,agendaLinked:!!p,tipo:tipo(e.titulo),source:'agenda'};});
 for(const p of presentations){if(used.has(p)||!date(p.data)||p.data>now.date||(p.situacaoAgenda!=='online'&&months.has(p.data.slice(0,7))))continue;records.push({...p,when:date(p.data),seconds:tempoGravado(p),approx:!!p.dataAproximada,tipo:tipo(p.titulo),source:'acervo'});}
 const reverse=new Map([...linked].map(([e,p])=>[p,e]));
 const materials=presentations.flatMap(p=>{const e=reverse.get(p);if(e&&!past(e))return [];const d=e?e.data:p.data;if(!date(d)||d>now.date)return [];return [{...p,data:d,when:date(d),seconds:tempoGravado(p),approx:e?false:!!p.dataAproximada,localAgenda:e?.local,centroId:e?.localId||p.centroId||''}];});
 return {records,materials};
}
const filteredMaterials=()=>{const [a,b]=boundaries();return materials.filter(p=>p.when&&p.when>=a&&p.when<=b);};
const seconds=items=>items.reduce((n,p)=>n+(p.seconds||0),0);
const knownSeconds=items=>items.filter(p=>p.seconds!==null);
const total=items=>knownSeconds(items).length?hm(seconds(items)):'—';
const unique=(items,key)=>new Set(items.map(p=>p[key]).filter(Boolean)).size;
const hasCentre=p=>!!p.centroId&&modalidadeApresentacao(p)==='presencial';
const displayPlatform=s=>String(s||'').replace(/you\s*tube/gi,'You Tube').replace(/\b(You Tube|Instagram)\s*\(online\)/gi,'$1');
const centreName=p=>displayPlatform(p.localAgenda||(!p.centroId?'Centro Espírita não informado':p.centroId==='youtube'?'You Tube':places.get(p.centroId)||p.centroId));
function countBy(items,key){const m=new Map();for(const p of items){const k=typeof key==='function'?key(p):p[key];m.set(k,(m.get(k)||0)+1);}return [...m.entries()].sort((a,b)=>b[1]-a[1]||String(a[0]).localeCompare(String(b[0]),'pt-BR'));}
function setNotice(msg){$('avisoTexto').textContent=msg;$('aviso').hidden=false;}
const speakerMonths=['Janeiro','Fevereiro','Março','Abril','Maio','Junho','Julho','Agosto','Setembro','Outubro','Novembro','Dezembro'];
let speakerPickerYear=applied.year;
function speakerPeriodUI(){
 const yearly=range.kind==='year',retro=document.body.classList.contains('speaker-retrospective'),now=new Date();
 set('speakerPeriodLabel',yearly?String(applied.year):speakerMonths[applied.month]+' de '+applied.year);
 $('speakerModeMonth').classList.toggle('active',!yearly&&!retro);
 $('speakerModeYear').classList.toggle('active',yearly&&!retro);
 $('speakerModeRetro').classList.toggle('active',retro);
 $('speakerModeMonth').setAttribute('aria-pressed',String(!yearly&&!retro));
 $('speakerModeYear').setAttribute('aria-pressed',String(yearly&&!retro));
 $('speakerModeRetro').setAttribute('aria-pressed',String(retro));
 $('speakerNext').disabled=yearly?applied.year>=now.getFullYear():applied.year>now.getFullYear()||(applied.year===now.getFullYear()&&applied.month>=now.getMonth());
 $('speakerPickerNext').disabled=speakerPickerYear>=now.getFullYear();
 set('speakerPickerYear',speakerPickerYear);
 const host=clear('speakerPickerMonths');
 speakerMonths.forEach((month,i)=>{
  const btn=el('button',month.slice(0,3),'speaker-picker-month');
  btn.type='button';
  btn.disabled=speakerPickerYear>now.getFullYear()||(speakerPickerYear===now.getFullYear()&&i>now.getMonth());
  if(speakerPickerYear===applied.year&&i===applied.month&&!yearly)btn.classList.add('active');
  btn.addEventListener('click',()=>{applied.year=speakerPickerYear;applied.month=i;range.kind='month';document.body.classList.remove('speaker-retrospective');speakerClosePicker();speakerPeriodUI();render();});
  host.append(btn);
 });
}
function speakerClosePicker(){
 $('speakerPeriodPicker').hidden=true;
 $('speakerPeriodLabel').setAttribute('aria-expanded','false');
}
function speakerChangePeriod(step){
 if(range.kind==='year')applied.year+=step;
 else{
  const d=new Date(applied.year,applied.month+step,1);
  applied.year=d.getFullYear();applied.month=d.getMonth();
 }
 speakerPickerYear=applied.year;speakerClosePicker();speakerPeriodUI();render();
}
function initFilters(){
 $('speakerPrev').addEventListener('click',()=>speakerChangePeriod(-1));
 $('speakerNext').addEventListener('click',()=>speakerChangePeriod(1));
 $('speakerModeMonth').addEventListener('click',()=>{range.kind='month';document.body.classList.remove('speaker-retrospective');speakerClosePicker();speakerPeriodUI();render();});
 $('speakerModeYear').addEventListener('click',()=>{range.kind='year';document.body.classList.remove('speaker-retrospective');speakerClosePicker();speakerPeriodUI();render();});
 $('speakerModeRetro').addEventListener('click',()=>{range.kind='year';document.body.classList.add('speaker-retrospective');speakerClosePicker();speakerPeriodUI();render();});
 $('speakerPeriodLabel').addEventListener('click',()=>{
  const show=$('speakerPeriodPicker').hidden;
  speakerPickerYear=applied.year;
  speakerPeriodUI();
  $('speakerPeriodPicker').hidden=!show;
  $('speakerPeriodLabel').setAttribute('aria-expanded',String(show));
 });
 $('speakerPickerPrev').addEventListener('click',()=>{speakerPickerYear--;speakerPeriodUI();});
 $('speakerPickerNext').addEventListener('click',()=>{if(speakerPickerYear<new Date().getFullYear()){speakerPickerYear++;speakerPeriodUI();}});
 document.addEventListener('click',e=>{if(!e.target.closest('.speaker-period-controls'))speakerClosePicker();});
 document.addEventListener('keydown',e=>{if(e.key==='Escape')speakerClosePicker();});
 $('fecharAviso').addEventListener('click',()=>$('aviso').hidden=true);
 for(const [buttonId,subId] of [['dashboardToggle','subDashboard'],['gestaoToggle','subGestao']]){
  const button=$(buttonId),sub=$(subId);
  if(window.matchMedia('(max-width: 760px)').matches){button.setAttribute('aria-expanded','false');sub.hidden=true;}
  button.addEventListener('click',()=>{const open=button.getAttribute('aria-expanded')==='true';button.setAttribute('aria-expanded',String(!open));sub.hidden=open;});
 }
 $('acervoToggle').addEventListener('click',()=>{const btn=$('acervoToggle'),expanded=btn.getAttribute('aria-expanded')==='true';btn.setAttribute('aria-expanded',String(!expanded));$('subAcervo').hidden=expanded;});
 $('atualizar').addEventListener('click',load);
 $('journeyMapExpand').addEventListener('click',()=>{
  journeySetMapExpanded(!$('journeyMapFrame').classList.contains('is-expanded'));
 });
 document.addEventListener('keydown',e=>{
  if(e.key==='Escape'&&$('journeyMapFrame').classList.contains('is-expanded')){
   e.preventDefault();
   journeySetMapExpanded(false,true);
  }
 });
 speakerPeriodUI();
}
const topicLabel=p=>topicNames[p.serie]||p.serie||'Sem tema informado';
function producoesOnlineSemAgenda(items){
 return items.filter(p=>p.source==='acervo'&&p.situacaoAgenda==='online'&&!p.eventoId).sort((a,b)=>b.data.localeCompare(a.data)||a.titulo.localeCompare(b.titulo,'pt-BR'));
}
function centreRanking(){
 // Separar os centros presenciais (mesmos dados do mapa) das instituições online (Agenda).
 const host=clear('centros'),past=journeyPastEvents(),physical=new Map(),online=new Map(),producoes=producoesOnlineSemAgenda(filtered());
 const identity=(id,name)=>id&&placeDetails.has(id)?'id:'+id:'name:'+journeyNorm(name);
 const ensure=(map,key,name)=>{
  if(!map.has(key))map.set(key,{key,name,n:0,last:'',seconds:0,knownTime:0,channels:new Map()});
  return map.get(key);
 };
 const onlineChannel=e=>{
  const value=journeyNorm([e.endereco,e.local].join(' '));
  if(/\byou\s*tube\b/.test(value))return 'YouTube';
  if(/\binstagram\b/.test(value))return 'Instagram';
  if(/\bweb\s*radio\b/.test(value))return 'Web rádio';
  if(/\blive\b/.test(value))return 'Live';
  return 'Online';
 };
 const onlineInstitution=e=>{
  const place=e.localId&&placeDetails.get(e.localId);
  return place?.nome||e.local||'Instituição não informada';
 };
 const onlineKey=e=>'name:'+journeyNorm(onlineInstitution(e));
 // Contar apresentações presenciais, não viagens: duas palestras no mesmo local/dia
 // são duas atividades, embora representem um único deslocamento no mapa/quilometragem.
 for(const e of past){
  if(journeyIsOnline(e))continue;
  const venue=journeyVenue(e);
  if(!venue)continue;
  const g=ensure(physical,identity(venue.id,venue.nome),venue.nome||'Centro Espírita');
  g.n++;
  if(e.data>g.last)g.last=e.data;
 }
 for(const e of past){
  if(!journeyIsOnline(e))continue;
  const name=onlineInstitution(e),key=onlineKey(e),channel=onlineChannel(e);
  const g=ensure(online,key,name);
  g.n++;
  g.channels.set(channel,(g.channels.get(channel)||0)+1);
  if(e.data>g.last)g.last=e.data;
 }
 // Nunca atribuir duração por semelhança de nome: somente por eventoId explícito.
 const byEvent=new Map();
 for(const p of records){
  const id=String(p.eventoId||'').trim();
  if(!id)continue;
  if(!byEvent.has(id))byEvent.set(id,[]);
  byEvent.get(id).push(p.seconds);
 }
 for(const e of past){
  const isOnline=journeyIsOnline(e);
  const venue=isOnline?null:journeyVenue(e);
  const g=isOnline?online.get(onlineKey(e)):venue?physical.get(identity(venue.id,venue.nome)):null;
  const durations=byEvent.get(e.id);
  if(!g||!durations||durations.length!==1||durations[0]===null)continue;
  g.seconds+=durations[0];
  g.knownTime++;
 }
 for(const p of producoes){
  const name=PqiVideo.of(p)?.name||({youtube:'YouTube',instagram:'Instagram',facebook:'Facebook'})[p.plataformaOnline]||'On-line';
  const key='name:'+journeyNorm(name);
  const g=ensure(online,key,name);
  g.n++;
  g.channels.set(name,(g.channels.get(name)||0)+1);
  if(p.data>g.last)g.last=p.data;
  if(p.seconds!==null&&Number.isFinite(Number(p.seconds))){
   g.seconds+=Number(p.seconds);
   g.knownTime++;
  }
 }
 const sort=(a,b)=>b.n-a.n||a.name.localeCompare(b.name,'pt-BR');
 const pres=[...physical.values()].sort(sort),rem=[...online.values()].sort(sort);
 // Uma mesma instituição presencial e online conta uma vez no indicador de centros.
 const institutions=new Set([...pres,...rem].map(g=>journeyNorm(g.name)));
 set('kCentros',nf(institutions.size));
 if(!pres.length&&!rem.length&&!filtered().length){
  empty(host,'Nenhuma visita presencial ou participação online identificada na Agenda neste período.');
  return;
 }
 const columns=el('div',null,'speaker-centres-columns');
 const section=(title,items,mode)=>{
  const group=el('section',null,'speaker-centre-section '+(mode==='online'?'is-online':'is-presential'));
  const header=el('div',null,'speaker-centre-section-header');
  const label=el('h3',title,'speaker-centre-section-title');
  const sum=items.reduce((n,g)=>n+g.n,0);
  const summary=nf(items.length)+' Centro'+(items.length===1?'':'s')+' · '+nf(sum)+' '+(mode==='online'?(sum===1?'participação':'participações') :(sum===1?'apresentação':'apresentações'));
  header.append(label,el('span',summary,'speaker-centre-section-total'));
  group.append(header);
  if(!items.length){
   group.append(el('p',mode==='online'?'Nenhuma participação online no período.':'Nenhuma visita presencial no período.','speaker-centre-section-empty'));
   return group;
  }
  for(const g of items){
   const item=el('div',null,'speaker-centre-item');
   const heading=el('div',null,'speaker-centre-item-heading');
   heading.append(el('strong',g.name,'speaker-centre-item-name'),el('span',nf(g.n)+(mode==='online'?(g.n===1?' participação':' participações'):(g.n===1?' visita':' visitas')),'speaker-centre-item-count'));
   item.append(heading);
   if(mode==='online'){
    const channels=el('div',null,'speaker-centre-item-channels');
    for(const [channel,count] of [...g.channels.entries()].sort((a,b)=>b[1]-a[1]||a[0].localeCompare(b[0],'pt-BR'))){
     channels.append(el('span',channel+(g.channels.size>1?' · '+nf(count):''),'speaker-centre-channel'));
    }
    item.append(channels);
   }
   const details=el('div',null,'speaker-centre-item-meta');
   if(g.last)details.append(el('span',(mode==='online'?'Última participação: ':'Última visita: ')+fmtDate(g.last)));
   if(g.knownTime)details.append(el('span','Duração vinculada: '+hm(g.seconds)+' ('+nf(g.knownTime)+' palestra'+(g.knownTime===1?'':'s')+')'));
   item.append(details);
   group.append(item);
  }
  return group;
 };
 columns.append(section('Apresentações presenciais',pres,'physical'),section('Participações online',rem,'online'));
 host.append(columns);
 const items=filtered(),origem=resumoOrigemAtividades(items);
 const numVisitas=pres.reduce((n,g)=>n+g.n,0),numParticipacoes=rem.reduce((n,g)=>n+g.n,0);
 const participacoesDaAgenda=numParticipacoes-producoes.length;
 const partes=[nf(numVisitas)+' apresentações presenciais',nf(numParticipacoes)+' participações on-line'];
 const outros=origem.agenda-numVisitas-participacoesDaAgenda+origem.historico;
 if(outros>0)partes.push(nf(outros)+' outras atividades');
 host.append(el('p',partes.join(' + ')+' = '+nf(items.length)+' atividades realizadas','speaker-centre-item-meta'));
}
function resumoOrigemAtividades(items){
 const agenda=items.filter(p=>p.source==='agenda').length;
 const online=producoesOnlineSemAgenda(items).length;
 return {agenda,online,historico:items.length-agenda-online};
}
function donut(items){
 const host=clear('temas'),entries=countBy(items,topicLabel);
 if(!entries.length){empty(host,'Nenhuma palestra encontrada neste período.');return;}
 const colors=['#497CE2','#9065D8','#28AD91','#F0AA47','#EA7792','#7F91AB','#5371B3','#A87BC8'];
 const total=items.length,wrap=el('div',null,'speaker-donut-layout'),chart=el('div',null,'speaker-donut-chart');
 let start=0;const stops=[];
 entries.forEach(([label,n],i)=>{const end=start+n/total*100;stops.push(colors[i%colors.length]+' '+start.toFixed(3)+'% '+end.toFixed(3)+'%');start=end;});
 chart.style.background='conic-gradient('+stops.join(',')+')';
 chart.setAttribute('role','img');chart.setAttribute('aria-label',entries.map(([name,n])=>name+': '+n+' atividade'+(n===1?'':'s')+' ('+(n/total*100).toFixed(1)+'%)').join('; '));
 const labels=document.createElementNS('http://www.w3.org/2000/svg','svg');
 labels.setAttribute('viewBox','0 0 200 200');labels.setAttribute('class','speaker-donut-labels');
 labels.setAttribute('aria-hidden','true');
 let angle=-90;
 entries.forEach(([,n])=>{
  const sweep=n/total*360,mid=(angle+sweep/2)*Math.PI/180;
  const x=100+Math.cos(mid)*78,y=100+Math.sin(mid)*78;
  const number=document.createElementNS('http://www.w3.org/2000/svg','text');
  number.setAttribute('x',x.toFixed(2));number.setAttribute('y',y.toFixed(2));
  number.setAttribute('text-anchor','middle');number.setAttribute('dominant-baseline','central');
  number.textContent=nf(n);labels.append(number);angle+=sweep;
 });
 chart.append(labels);
 const inner=el('div',null,'speaker-donut-center');
 inner.append(el('strong',nf(total)),el('span','atividades'));chart.append(inner);
 const legend=el('div',null,'speaker-donut-legend');
 entries.forEach(([label,n],i)=>{
  const line=el('div',null,'speaker-donut-legend-row'),dot=el('span',null,'speaker-donut-dot');
  dot.style.backgroundColor=colors[i%colors.length];
  const name=el('span',null,'speaker-donut-topic');name.append(dot,document.createTextNode(label));
  const percentage=el('span',(100*n/total).toFixed(1).replace('.',',')+'%','speaker-donut-percentage');
  line.append(name,percentage);legend.append(line);
 });
 wrap.append(chart,legend);host.append(wrap);
 const top=entries[0],percentage=(100*top[1]/total).toFixed(1).replace('.',',');
 const summary=el('div',null,'speaker-donut-summary');
 summary.append(el('span','Tema em destaque','speaker-donut-summary-kicker'));
 summary.append(el('strong',top[0]+' · '+percentage+'%','speaker-donut-summary-title'));
 summary.append(el('p',top[0]+' é o tema mais frequente do período, reunindo '+percentage+'% das atividades realizadas.','speaker-donut-summary-copy'));
 const presencial=items.filter(p=>modalidadeApresentacao(p)==='presencial').length;
 const online=items.filter(p=>modalidadeApresentacao(p)==='online').length;
 const stats=el('div',null,'speaker-donut-summary-stats');
 const statPres=el('div',null,'speaker-donut-summary-stat');statPres.append(el('strong',nf(presencial)),el('span','Presenciais'));
 const statOnline=el('div',null,'speaker-donut-summary-stat');statOnline.append(el('strong',nf(online)),el('span','On-line'));
 stats.append(statPres,statOnline);summary.append(stats);
 host.append(summary);
}

function drawCumulativeChart(host,bins,unit,from,to){
 const w=660,h=230,L=39,R=13,T=46,B=40,inner=w-L-R,plotBottom=h-B;
 const total=bins.reduce((n,b)=>n+b.count,0),step=Math.max(1,Math.ceil(total/4)),max=step*4;
 const x=i=>bins.length===1?L+inner/2:L+inner*i/(bins.length-1);
 const y=n=>T+(plotBottom-T)*(1-n/max);
 const ns='http://www.w3.org/2000/svg',svg=document.createElementNS(ns,'svg');
 svg.setAttribute('viewBox','0 0 '+w+' '+h);
 svg.setAttribute('role','img');
 svg.setAttribute('aria-label','Evolução acumulada de '+nf(total)+' palestras no período selecionado');
 const defs=document.createElementNS(ns,'defs'),gradient=document.createElementNS(ns,'linearGradient');
 gradient.setAttribute('id','speakerCumulativeFill');
 gradient.setAttribute('x1','0');gradient.setAttribute('y1','0');gradient.setAttribute('x2','0');gradient.setAttribute('y2','1');
 for(const [offset,opacity] of [['0%','.43'],['100%','.025']]){
  const stop=document.createElementNS(ns,'stop');
  stop.setAttribute('offset',offset);stop.setAttribute('stop-color','#49a8ff');stop.setAttribute('stop-opacity',opacity);gradient.append(stop);
 }
 defs.append(gradient);svg.append(defs);
 const node=(tag,attrs={},value)=>{const element=document.createElementNS(ns,tag);for(const [k,v] of Object.entries(attrs))element.setAttribute(k,String(v));if(value!=null)element.textContent=value;svg.append(element);return element;};
 if(unit==='year'){
  node('text',{x:L+inner/2,y:18,'text-anchor':'middle',class:'year-label speaker-axis-year count'},bins[0].year===bins[bins.length-1].year?String(bins[0].year):bins[0].year+'–'+bins[bins.length-1].year);
 }else{
  let start=0;
  while(start<bins.length){
   let end=start+1;while(end<bins.length&&bins[end].year===bins[start].year)end++;
   node('text',{x:x((start+end-1)/2),y:18,'text-anchor':'middle',class:'year-label speaker-axis-year count'},String(bins[start].year));
   start=end;
  }
 }
 for(let j=0;j<=4;j++){
  const value=step*j,yy=y(value);
  node('line',{x1:L,y1:yy,x2:w-R,y2:yy,class:'axis'});
  node('text',{x:L-7,y:yy+4,'text-anchor':'end'},String(value));
 }
 let running=0;
 const points=bins.map((b,i)=>{running+=b.count;return {x:x(i),y:y(running),value:running,bin:b};});
 const line=points.map((p,i)=>(i?'L':'M')+p.x.toFixed(1)+' '+p.y.toFixed(1)).join(' ');
 const area=line+' L'+points[points.length-1].x.toFixed(1)+' '+plotBottom+' L'+points[0].x.toFixed(1)+' '+plotBottom+' Z';
 node('path',{d:area,class:'speaker-area'});
 node('path',{d:line,class:'speaker-line'});
 const dateSkip=Math.max(1,Math.ceil(bins.length/10)),valueSkip=Math.max(1,Math.ceil(bins.length/12));
 points.forEach((p,i)=>{
  const circle=node('circle',{cx:p.x,cy:p.y,r:3.5,class:'speaker-point'});
  const tooltip=document.createElementNS(ns,'title');
  tooltip.textContent=p.bin.fullLabel+': '+nf(p.value)+' palestras acumuladas';
  circle.append(tooltip);
  if(i%valueSkip===0||i===points.length-1){
   node('text',{x:p.x,y:Math.max(T-8,p.y-10),'text-anchor':'middle',class:'speaker-point-value'},String(p.value));
  }
  if(i%dateSkip===0||i===points.length-1){
   node('text',{x:p.x,y:h-15,'text-anchor':'middle',class:'speaker-axis-date count'},p.bin.label);
  }
 });
 host.append(svg);
 host.append(el('p','Período: '+shortDate(from)+' a '+shortDate(to)+' · Agenda nos meses cobertos; Acervo no histórico restante.','widget-subtitle'));
}

function chart(id,items,field){
 const host=clear(id);let [from,to]=boundaries();
 if(range.kind==='all'){
  const valid=records.filter(p=>p.when).map(p=>p.when).sort((a,b)=>a-b);
  if(!valid.length){empty(host,'Ainda não há palestras com data informada.');return;}
  from=new Date(valid[0].getFullYear(),valid[0].getMonth(),1);
  to=new Date(valid[valid.length-1].getFullYear(),valid[valid.length-1].getMonth()+1,0,23,59,59);
 }
 const span=(to-from)/86400000,unit=span<=45?'day':span<=730?'month':'year';
 const bins=[],cursor=unit==='day'?midnight(from):unit==='month'?new Date(from.getFullYear(),from.getMonth(),1):new Date(from.getFullYear(),0,1);
 const maxBins=unit==='day'?46:unit==='month'?25:50;
 while(cursor<=to&&bins.length<maxBins){
  const begin=new Date(cursor),next=new Date(cursor);
  if(unit==='day')next.setDate(next.getDate()+1);
  else if(unit==='month')next.setMonth(next.getMonth()+1);
  else next.setFullYear(next.getFullYear()+1);
  const subset=items.filter(p=>p.when&&p.when>=begin&&p.when<next);
  const label=unit==='day'?pad(begin.getDate())+'/'+pad(begin.getMonth()+1):unit==='month'?begin.toLocaleDateString('pt-BR',{month:'short'}).replace('.',''):String(begin.getFullYear());
  bins.push({label,year:begin.getFullYear(),fullLabel:unit==='day'?shortDate(begin):unit==='month'?fmtMonthYear(begin):label,count:subset.length,seconds:seconds(subset),estimated:subset.some(p=>p.approx),known:knownSeconds(subset).length});
  cursor.setTime(next.getTime());
 }
 if(unit==='day'){for(let i=bins.length-1;i>=0;i--)if(!bins[i].count)bins.splice(i,1);}
 if(!bins.length){empty(host,'Não há palestras nas datas do período selecionado.');return;}
 if(field==='count'){drawCumulativeChart(host,bins,unit,from,to);return;}
 // Escala: contagens inteiras e durações em minutos (sem horas decimais).
 const vals=bins.map(b=>field==='count'?b.count:b.seconds/60);
 const peak=Math.max(0,...vals);
 const countStep=Math.max(1,Math.ceil(peak/4));
 const timeSteps=[30,60,90,120,180,240,300,360,480,600,720,900,1200,1800,2400,3600];
 const timeStep=timeSteps.find(step=>step*4>=peak)||Math.ceil(peak/240)*60;
 const step=field==='count'?countStep:timeStep,max=step*4;
 const timeTick=minutes=>{
  if(minutes===0)return '0';
  const hours=Math.floor(minutes/60),rest=minutes%60;
  return (hours?hours+'h':'')+(rest?rest+'min':'');
 };
 const w=660,h=230,L=39,R=13,T=38,B=40,inner=w-L-R,bw=inner/bins.length;
 const svg=document.createElementNS('http://www.w3.org/2000/svg','svg');svg.setAttribute('viewBox','0 0 '+w+' '+h);svg.setAttribute('role','img');
 svg.setAttribute('aria-label',(field==='count'?'Quantidade de palestras':'Horas de palestras')+' por '+(unit==='day'?'dia':unit==='month'?'mês':'ano')+' no período selecionado');
 const node=(tag,attrs,txt)=>{const x=document.createElementNS('http://www.w3.org/2000/svg',tag);for(const [k,v] of Object.entries(attrs||{}))x.setAttribute(k,String(v));if(txt!=null)x.textContent=txt;svg.append(x);return x;};
 if(unit==='year'){
  node('text',{x:L+inner/2,y:18,'text-anchor':'middle',class:'year-label speaker-axis-year '+(field==='count'?'count':'hours')},bins[0].year===bins[bins.length-1].year?String(bins[0].year):bins[0].year+'–'+bins[bins.length-1].year);
 }else{
  let start=0;
  while(start<bins.length){
   let end=start+1;while(end<bins.length&&bins[end].year===bins[start].year)end++;
   node('text',{x:L+(start+end)*bw/2,y:18,'text-anchor':'middle',class:'year-label speaker-axis-year '+(field==='count'?'count':'hours')},String(bins[start].year));
   start=end;
  }
 }
 for(let j=0;j<=4;j++){
  const v=step*j,y=T+(h-T-B)*(1-j/4);
  node('line',{x1:L,y1:y,x2:w-R,y2:y,class:'axis'});
  node('text',{x:L-7,y:y+4,'text-anchor':'end'},field==='count'?String(v):timeTick(v));
 }
 const skip=unit==='day'?1:Math.max(1,Math.ceil(bins.length/12));
 vals.forEach((v,i)=>{
  const height=v/max*(h-T-B),barWidth=Math.min(42,bw*.64),x=L+i*bw+(bw-barWidth)/2,y=h-B-height;
  const rect=node('rect',{x,y,width:barWidth,height:Math.max(0,height),rx:Math.min(4,barWidth*.15),class:field==='count'?'bar':'bar-alt'});
  const title=document.createElementNS('http://www.w3.org/2000/svg','title');title.textContent=bins[i].fullLabel+': '+nf(bins[i].count)+' palestra(s) · '+(bins[i].known?hm(bins[i].seconds):'duração não registrada');rect.append(title);
  if(v>0)node('text',{x:x+barWidth/2,y:Math.max(T-2,y-2),'text-anchor':'middle',class:'speaker-bar-value '+(field==='count'?'count':'hours')},field==='count'?String(bins[i].count):chartTime(bins[i].seconds));
  if(i%skip===0||i===bins.length-1)node('text',{x:x+barWidth/2,y:h-15,'text-anchor':'middle',class:'speaker-axis-date '+(field==='count'?'count':'hours')},bins[i].label);
 });
 host.append(svg);
 const fmt=d=>shortDate(d);
 host.append(el('p','Período: '+fmt(from)+' a '+fmt(to)+' · Agenda prevalece quando há vínculo confirmado; algumas datas do acervo são aproximadas.','widget-subtitle'));
}
function comparison(){
 const k=range.kind,now=today();
 let first,last,prevFirst,prevLast,kind;
 if(k==='month'||k==='all'){
  let year=applied.year,month=applied.month;
  if(k==='all'){
   const latest=records.filter(p=>p.when&&p.when<=now).sort((a,b)=>b.when-a.when)[0];
   const ref=latest?latest.when:now;year=ref.getFullYear();month=ref.getMonth();
  }
  first=new Date(year,month,1);last=new Date(year,month+1,0,23,59,59,999);
  prevFirst=new Date(year,month-1,1);prevLast=new Date(year,month,0,23,59,59,999);kind='month';
 }else if(k==='year'){
  first=new Date(applied.year,0,1);last=new Date(applied.year,11,31,23,59,59,999);
  prevFirst=new Date(applied.year-1,0,1);prevLast=new Date(applied.year-1,11,31,23,59,59,999);kind='year';
 }else{
  [first,last]=boundaries();
  const days=Math.round((midnight(last)-midnight(first))/86400000)+1;
  prevLast=new Date(first.getTime()-1);prevFirst=midnight(first);prevFirst.setDate(prevFirst.getDate()-days);kind='days';
 }
 const current=records.filter(p=>p.when&&p.when>=first&&p.when<=last);
 const previous=records.filter(p=>p.when&&p.when>=prevFirst&&p.when<=prevLast);
 const n=current.length,p=previous.length,diff=n-p,pct=p?100*diff/p:null;
 const currentMedia=materials.filter(p=>p.when>=first&&p.when<=last),previousMedia=materials.filter(p=>p.when>=prevFirst&&p.when<=prevLast);const secs=seconds(currentMedia),prevSecs=seconds(previousMedia),secDiff=secs-prevSecs;
 const timeComparable=knownSeconds(previousMedia).length>0&&knownSeconds(currentMedia).length>0;
 const compactDate=d=>shortDate(d);
 const monthDate=d=>fmtMonthYear(d);
 const periodLabel=(a,b)=>kind==='year'?String(a.getFullYear()):kind==='month'?monthDate(a):compactDate(a)+' a '+compactDate(b);
 const short=(a,b)=>kind==='year'?String(a.getFullYear()):kind==='month'?fmtMonthYear(a,'short'):compactDate(a)+' – '+compactDate(b);
 const currentLabel=periodLabel(first,last),previousLabel=periodLabel(prevFirst,prevLast);
 const signed=value=>value>0?'+':value<0?'−':'';
 const change=value=>signed(value)+nf(Math.abs(value));
 const durationLabel=items=>items.length===0?'0min':total(items);
 set('cmpPeriod',currentLabel+' × '+previousLabel);
 set('cmpPercent',pct===null?'—':signed(pct)+Math.abs(pct).toFixed(1).replace('.',',')+'%');
 set('cmpDeltaCount',p?change(diff)+' palestra'+(Math.abs(diff)===1?'':'s'):'Sem base anterior');
 $('cmpDeltaCount').className='compare-delta-count '+(!p?'neutral':diff<0?'negative':diff>0?'positive':'neutral');
 set('cmpCountNow',nf(n));set('cmpCountPrev',nf(p));
 set('cmpTimeDelta',timeComparable?signed(secDiff)+hm(Math.abs(secDiff)):'—');
 set('cmpTimeNow',durationLabel(currentMedia));set('cmpTimePrev',durationLabel(previousMedia));
 $('cmpPercent').className='compare-change '+(pct===null?'neutral':diff<0?'negative':diff>0?'positive':'neutral');
 $('cmpTimeDelta').className='compare-change '+(!timeComparable?'neutral':secDiff<0?'negative':secDiff>0?'positive':'neutral');
 const bars=(prefix,oldValue,newValue,formatter)=>{
  const max=Math.max(oldValue,newValue,1);
  set('cmp'+prefix+'ValPrev',formatter(oldValue));set('cmp'+prefix+'ValNow',formatter(newValue));
  set('cmp'+prefix+'MonthPrev',short(prevFirst,prevLast));set('cmp'+prefix+'MonthNow',short(first,last));
  $('cmp'+prefix+'FillPrev').style.height=(oldValue?Math.max(7,oldValue/max*100):0)+'%';
  $('cmp'+prefix+'FillNow').style.height=(newValue?Math.max(7,newValue/max*100):0)+'%';
  $('cmp'+prefix+'Plot').setAttribute('aria-label',previousLabel+': '+formatter(oldValue)+'; '+currentLabel+': '+formatter(newValue));
 };
 bars('Count',p,n,nf);bars('Time',prevSecs,secs,hm);
 const tone=value=>value<0?'negative':value>0?'positive':'neutral';
 const summaryHost=clear('cmpSummary');
 const summaryLine=(label,period,value)=>{
  const row=el('p',null,'compare-summary-line');
  row.append(el('span',label,'compare-summary-label'),document.createTextNode(' '+period+' — '),el('strong',value,'compare-summary-value'));
  return row;
 };
 summaryHost.append(summaryLine('Período atual:',currentLabel,nf(n)+' palestra'+(n===1?'':'s')+' · '+durationLabel(currentMedia)));
 summaryHost.append(summaryLine('Período anterior:',previousLabel,nf(p)+' palestra'+(p===1?'':'s')));
 const variation=el('p',null,'compare-summary-line');
 variation.append(el('span','Variação:','compare-summary-label'),document.createTextNode(' '));
 if(p){
  variation.append(el('strong',change(diff)+' palestra'+(Math.abs(diff)===1?'':'s'),'compare-delta '+tone(diff)));
  variation.append(document.createTextNode(' ('));
  variation.append(el('strong',signed(pct)+Math.abs(pct).toFixed(1).replace('.',',')+'%','compare-delta '+tone(pct)));
  variation.append(document.createTextNode(')'));
 }else variation.append(el('strong','Sem base anterior','compare-delta neutral'));
 variation.append(document.createTextNode(' · '));
 if(timeComparable){
  variation.append(el('strong',signed(secDiff)+hm(Math.abs(secDiff)),'compare-delta '+tone(secDiff)));
  variation.append(document.createTextNode(' de duração'));
 }else variation.append(el('span','Duração sem base de comparação','compare-delta neutral'));
 summaryHost.append(variation);
 const caveats=[];
 if(k==='all')caveats.push('No histórico completo, a comparação utiliza o último mês com palestras e o mês anterior.');
 if(k==='month'&&first<=now&&now<=last)caveats.push('Mês em andamento: comparação parcial com o mês anterior completo.');
 if(k==='year'&&first<=now&&now<=last)caveats.push('Ano em andamento: comparação parcial com o ano anterior completo.');
 if(first>now)caveats.push('O período selecionado ainda não começou.');
 if(!p)caveats.push('Não há palestras no período anterior; a variação percentual não é calculável.');
 if(p&&!timeComparable)caveats.push('Durações insuficientes para comparar o tempo total.');
 const missingDuration=[...current,...previous].filter(x=>x.seconds===null&&!naoGravada(x)).length;
 if(missingDuration)caveats.push(nf(missingDuration)+' atividade'+(missingDuration===1?' sem duração registrada':'s sem duração registrada')+'; o total considera apenas as gravações com duração no Acervo.');
 const approx=[...current,...previous].filter(x=>x.approx).length;
 if(approx)caveats.push(nf(approx)+' palestra'+(approx===1?' tem':'s têm')+' data estimada; os resultados podem mudar após confirmação.');
 set('cmpCaveat',caveats.join(' '));
}

/* Viagens concluídas da Agenda. Distâncias são cadastradas por local, nunca inferidas de linha reta. */
/* Viagens presenciais concluídas, com rotas calculadas em serviço protegido. */
const journeyNorm=s=>String(s||'').normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLocaleLowerCase('pt-BR').replace(/[^a-z0-9]+/g,' ').trim();
const journeyRouteKm=new Map(),journeyRouteFailures=new Map();
let journeyRoutingBusy=false,journeyRoutingError='';
function journeyIsOnline(e){
 return /\b(online|you\s*tube|instagram|web radio|webradio|live)\b/.test(journeyNorm([e.local,e.endereco].join(' ')));
}
function journeyVenue(e){
 if(e.enderecoProprio!=='sim'){
  if(e.localId&&placeDetails.has(e.localId))return placeDetails.get(e.localId);
  const known=[...placeDetails.values()].find(p=>journeyNorm(p.nome)===journeyNorm(e.local));
  if(known)return known;
 }
 if(!e.endereco||e.endereco.length<4)return null;
 const id='agenda-'+journeyNorm([e.endereco,e.bairro,e.local].join(' ')).replace(/ /g,'-').slice(0,105);
 return {id,nome:e.local,endereco:e.endereco,bairro:e.bairro||'',cidade:'Rio de Janeiro',uf:'RJ'};
}
function journeyBrazilNow(){
 const parts=new Intl.DateTimeFormat('en-GB',{timeZone:'America/Sao_Paulo',year:'numeric',month:'2-digit',day:'2-digit',hour:'2-digit',minute:'2-digit',hourCycle:'h23'}).formatToParts(new Date());
 const part=type=>parts.find(p=>p.type===type)?.value||'00';
 return {date:part('year')+'-'+part('month')+'-'+part('day'),time:part('hour')+':'+part('minute')};
}
function journeyPastEvents(){
 const [from,to]=boundaries(),now=journeyBrazilNow();
 return agendaEvents.filter(e=>{
  const d=date(e.data);
  return d&&d>=from&&d<=to&&(e.data<now.date||(e.data===now.date&&e.horario<=now.time));
 });
}
function journeyTrips(){
 const uniqueTrips=new Map();
 let missing=0;
 for(const e of journeyPastEvents()){
  if(journeyIsOnline(e))continue;
  const venue=journeyVenue(e);
  if(!venue){missing++;continue;}
  const key=e.data+'|'+venue.id;
  if(uniqueTrips.has(key))continue;
  const manual=Number(String(venue.kmIdaVolta||'').replace(',','.'));
  const automatic=journeyRouteKm.get(venue.id);
  const km=automatic?.km>0?automatic.km:Number.isFinite(manual)&&manual>0?manual:null;
  uniqueTrips.set(key,{data:e.data,venue,km,aproximado:automatic?.aproximado||false});
 }
 return {trips:[...uniqueTrips.values()].sort((a,b)=>b.data.localeCompare(a.data)||a.venue.nome.localeCompare(b.venue.nome,'pt-BR')),missing};
}
async function fetchJourneyRoutes(venues){
 journeyRoutingBusy=true;
 try{
  const response=await fetch('/api/admin/rotas',{method:'POST',credentials:'same-origin',headers:{'Content-Type':'application/json'},body:JSON.stringify({locais:venues.map(v=>({id:v.id,nome:v.nome||'',endereco:v.endereco,bairro:v.bairro||'',cidade:v.cidade||'Rio de Janeiro',uf:v.uf||'RJ',...(v.latitude&&v.longitude?{latitude:v.latitude,longitude:v.longitude}:{}),...(v.maps?{maps:v.maps}:{})}))})});
  const data=await response.json().catch(()=>({}));
  if(!response.ok)throw Error(data.erro||'Não foi possível consultar o serviço de rotas.');
  for(const route of data.rotas||[])if(route.id&&Number.isFinite(route.km)&&route.km>0)journeyRouteKm.set(route.id,{km:route.km,aproximado:!!route.aproximado});
  for(const item of data.erros||[])if(item.id)journeyRouteFailures.set(item.id,item.erro||'Rota indisponível.');
  const returned=new Set([...(data.rotas||[]).map(x=>x.id),...(data.erros||[]).map(x=>x.id)]);
  for(const v of venues)if(!returned.has(v.id))journeyRouteFailures.set(v.id,'Não foi possível calcular a rota.');
 }catch(e){journeyRoutingError=String(e.message||'Falha no cálculo automático.');}
 finally{journeyRoutingBusy=false;renderJourneys();}
}
function renderJourneys(){
 const period=range.kind==='month'?speakerMonths[applied.month]+' '+applied.year:range.kind==='year'?String(applied.year):range.kind==='all'?'Todo o período':'Período selecionado';
 set('journeyPeriod',period);
 const {trips,missing}=journeyTrips();
 const measured=trips.filter(t=>t.km!==null),totalKm=measured.reduce((sum,t)=>sum+t.km,0);
 const kmText=n=>n.toLocaleString('pt-BR',{minimumFractionDigits:0,maximumFractionDigits:1})+' km';
 const longest=[...measured].sort((a,b)=>b.km-a.km)[0];
 set('journeyTotal',measured.length?kmText(totalKm):'— km');
 set('journeyCount',nf(trips.length));
 if(document.body.classList.contains('speaker-retrospective')){const box=document.querySelector('.speaker-retro-stat.is-distance');if(box){box.querySelector('strong').textContent=measured.length?kmText(totalKm):'— km';box.querySelector('small').textContent=nf(measured.length)+' viagens · ida e volta';}}
 set('journeyAverage',measured.length?kmText(totalKm/measured.length):'— km');
 set('journeyMax',longest?kmText(longest.km):'— km');
 set('journeyMaxPlace',longest?longest.venue.nome:'Destino');
 $('journeyMaxPlace').title=longest?longest.venue.nome:'';
 const list=clear('journeyList');
 if(!trips.length)empty(list,'Nenhuma viagem presencial com local cadastrado neste período.');
 for(const t of trips){
  const row=el('div',null,'speaker-journey-line'),left=el('span');
  left.append(el('b',t.venue.nome),el('small',fmtDate(t.data)));
  row.append(left,el('strong',t.km===null?(journeyRouteFailures.get(t.venue.id)||'Calculando…'):kmText(t.km)+(t.aproximado?' aprox.':'')));list.append(row);
 }
 const notes=[];
 if(journeyRoutingError)notes.push(journeyRoutingError);
 else if(journeyRoutingBusy)notes.push('Calculando automaticamente as rotas rodoviárias…');
 else if(trips.length&&!measured.length)notes.push('Não há distâncias calculadas para as viagens deste período.');
 else if(measured.length<trips.length)notes.push('Total parcial: '+nf(trips.length-measured.length)+' viagem(ns) sem rota disponível.');
 if(missing)notes.push(nf(missing)+' evento(s) presenciais sem endereço válido não contabilizado(s).');
 if(measured.length)notes.push('Quilometragem estimada por rotas rodoviárias de ida e volta; não é medição do odômetro.');
 set('journeyNote',notes.join(' '));
 renderJourneyMap(trips);
 if(!journeyRoutingBusy&&!journeyRoutingError){
  const needed=[...new Map(trips.filter(t=>t.km===null&&!journeyRouteFailures.has(t.venue.id)).map(t=>[t.venue.id,t.venue])).values()];
  if(needed.length)void fetchJourneyRoutes(needed.slice(0,20));
 }
}



/* Ampliação visual do mapa: sem abrir outra página nem reinstanciar o Leaflet. */
function journeySetMapExpanded(expanded,restoreFocus=false){
 const frame=$('journeyMapFrame'),button=$('journeyMapExpand'),map=$('journeyMap');
 if(expanded&&(button.hidden||map.hidden||journeyMapTilesUnavailable||!journeyMapInstance))return;
 if(frame.classList.contains('is-expanded')===expanded)return;
 frame.classList.toggle('is-expanded',expanded);
 document.body.classList.toggle('speaker-map-expanded',expanded);
 button.setAttribute('aria-expanded',String(expanded));
 const label=expanded?'Fechar mapa':'Ampliar mapa';
 button.setAttribute('aria-label',label);
 button.title=label;
 $('journeyMapExpandIcon').setAttribute('d',expanded?'M6 6l12 12M18 6L6 18':'M8 3H3v5M16 3h5v5M3 16v5h5M21 16v5h-5');
 if(!expanded&&restoreFocus&&!button.hidden)button.focus();
 requestAnimationFrame(()=>{
  if(journeyMapInstance&&!map.hidden)journeyMapInstance.invalidateSize({pan:false,animate:false});
 });
}

/* Mapa dos centros presenciais visitados no período: não expõe a residência. */
const journeyMapPoints=new Map(),journeyMapIssues=new Map();

/* Cache por endereço: ArcGIS apenas em memória, sem armazenamento persistente. */
const JOURNEY_POINT_STORAGE='pazqueilumina-mapa-pontos-v1';
const JOURNEY_POINT_TTL=30*24*60*60*1000;
const journeyPointCache=new Map();
let journeyMapGeneration=0;
const journeyPointSignature=v=>[v.id,v.nome,v.endereco,v.bairro,v.cidade,v.uf,v.maps,v.latitude,v.longitude].map(x=>String(x||'').trim()).join('|');
const journeyValidPoint=p=>p&&Number.isFinite(p.lat)&&Number.isFinite(p.lon)&&p.lat>=-34&&p.lat<=6&&p.lon>=-75&&p.lon<=-33;
function journeyReadPointCache(){
 try{
  const saved=JSON.parse(localStorage.getItem(JOURNEY_POINT_STORAGE)||'null');
  if(!Array.isArray(saved?.items))return;
  for(const entry of saved.items.slice(0,500)){
   if(!entry||typeof entry.id!=='string'||typeof entry.signature!=='string'||typeof entry.fonte!=='string')continue;
   if(!['OpenStreetMap','Cadastro','Google Maps'].includes(entry.fonte))continue;
   if(!Number.isFinite(entry.savedAt)||Date.now()-entry.savedAt>JOURNEY_POINT_TTL||entry.savedAt>Date.now()+60000)continue;
   if(!journeyValidPoint(entry.point))continue;
   journeyPointCache.set(entry.id,entry);
  }
 }catch{/* Armazenamento bloqueado: cache somente na memória. */}
}
function journeyWritePointCache(){
 try{
  const items=[...journeyPointCache.values()].filter(e=>['OpenStreetMap','Cadastro','Google Maps'].includes(e.fonte)&&Date.now()-e.savedAt<=JOURNEY_POINT_TTL).slice(-250);
  localStorage.setItem(JOURNEY_POINT_STORAGE,JSON.stringify({items}));
 }catch{/* Armazenamento bloqueado: continuar sem cache persistente. */}
}
function journeyRememberPoint(venue,point,fonte){
 if(!journeyValidPoint(point))return;
 const entry={id:venue.id,signature:journeyPointSignature(venue),point:{lat:point.lat,lon:point.lon,precisao:point.precisao||'exata'},fonte,savedAt:Date.now()};
 journeyPointCache.set(venue.id,entry);
 journeyMapPoints.set(venue.id,entry.point);
 if(['OpenStreetMap','Cadastro','Google Maps'].includes(fonte))journeyWritePointCache();
}
function journeyCachedPoint(venue){
 const lat=Number(venue.latitude),lon=Number(venue.longitude);
 if(venue.latitude&&venue.longitude&&journeyValidPoint({lat,lon})){
  const point={lat,lon,precisao:'manual'};
  journeyRememberPoint(venue,point,'Cadastro');
  return point;
 }
 const entry=journeyPointCache.get(venue.id);
 if(!entry)return null;
 if(entry.signature!==journeyPointSignature(venue)||!journeyValidPoint(entry.point)||Date.now()-entry.savedAt>JOURNEY_POINT_TTL){
  journeyPointCache.delete(venue.id);
  journeyWritePointCache();
  return null;
 }
 return entry.point;
}
journeyReadPointCache();

let journeyMapBusy=false,journeyMapInstance=null,journeyMapMarkers=null,journeyMapSignature='';
let journeyTileLayer=null,journeyTileWatchdog=null,journeyTileRetryTimer=null,journeyMapTilesUnavailable=false,journeyMapLastTrips=[],journeyMapRenderVersion=0;
function journeyMapVenues(trips){
 const uniquePlaces=new Map();
 for(const trip of trips){
  let item=uniquePlaces.get(trip.venue.id);
  if(!item){item={venue:trip.venue,visitas:0,km:trip.km,aproximado:trip.aproximado};uniquePlaces.set(trip.venue.id,item);}
  item.visitas++;
  if(item.km===null&&trip.km!==null){item.km=trip.km;item.aproximado=trip.aproximado;}
 }
 return [...uniquePlaces.values()].sort((a,b)=>String(a.venue.nome).localeCompare(String(b.venue.nome),'pt-BR'));
}
function journeyMapPopup(item){
 const box=el('div',null,'speaker-map-popup'),v=item.venue;
 box.append(el('strong',v.nome||'Centro Espírita'));
 box.append(el('span',[v.endereco,v.bairro,v.cidade].filter(Boolean).join(' · ')));
 box.append(el('span',nf(item.visitas)+' visita'+(item.visitas===1?'':'s')+' no período'));
 if(item.km!==null)box.append(el('span',item.km.toLocaleString('pt-BR',{maximumFractionDigits:1})+' km por viagem (ida e volta)'));
 const point=journeyMapPoints.get(v.id);
 if(point?.precisao==='manual'||point?.precisao==='link')box.append(el('small','Localização informada no cadastro; confira o ponto.'));
 return box;
}
async function fetchJourneyMap(venues){
 const generation=journeyMapGeneration;
 journeyMapBusy=true;
 try{
  for(let start=0;start<venues.length;start+=12){
   const batch=venues.slice(start,start+12);
   const locais=batch.map((v,i)=>({
    id:'mapa-'+i,nome:v.nome||'Local da Agenda',endereco:v.endereco,
    bairro:v.bairro||'',cidade:v.cidade||'Rio de Janeiro',uf:v.uf||'RJ',
    ...(v.latitude&&v.longitude?{latitude:v.latitude,longitude:v.longitude}:{}),
    ...(v.maps?{maps:v.maps}:{})
   }));
   const response=await fetch('/api/admin/mapa-centros',{
    method:'POST',credentials:'same-origin',
    headers:{'Content-Type':'application/json'},body:JSON.stringify({locais})
   });
   const data=await response.json().catch(()=>({}));
   if(generation!==journeyMapGeneration)return;
   if(!response.ok)throw Error(data.erro||'Não foi possível consultar o mapa.');
   for(const p of data.pontos||[]){
    const idx=Number(String(p.id).replace('mapa-',''));
    const v=batch[idx];
    if(v&&Number.isFinite(p.latitude)&&Number.isFinite(p.longitude))
     journeyRememberPoint(v,{lat:p.latitude,lon:p.longitude,precisao:p.precisao||'exata'},p.fonte||'ArcGIS');
   }
   for(const p of data.erros||[]){
    const idx=Number(String(p.id).replace('mapa-',''));
    const v=batch[idx];if(v)journeyMapIssues.set(v.id,p.motivo||'Localização não confirmada.');
   }
   for(const v of batch)if(!journeyMapPoints.has(v.id)&&!journeyMapIssues.has(v.id))
    journeyMapIssues.set(v.id,'Localização não disponível.');
  }
 }catch(e){
  if(generation===journeyMapGeneration)for(const v of venues)if(!journeyMapPoints.has(v.id))journeyMapIssues.set(v.id,String(e.message||'Serviço de mapas indisponível.'));
 }finally{
  if(generation===journeyMapGeneration){journeyMapBusy=false;renderJourneyMap(journeyTrips().trips);}
 }
}

/* Leaflet nativo, CSS/JS locais. O Leaflet gerencia tiles e posicionamento. */
function journeyShowMapLoading(visible){
 const overlay=$('journeyMapLoading');
 if(overlay)overlay.hidden=!visible;
}
function journeyClearTileTimers(){
 if(journeyTileWatchdog!==null){clearTimeout(journeyTileWatchdog);journeyTileWatchdog=null;}
 if(journeyTileRetryTimer!==null){clearTimeout(journeyTileRetryTimer);journeyTileRetryTimer=null;}
}
function journeyRemoveTileLayer(){
 journeyClearTileTimers();
 journeyShowMapLoading(false);
 const layer=journeyTileLayer;
 journeyTileLayer=null;
 if(layer&&journeyMapInstance)journeyMapInstance.removeLayer(layer);
}
function journeyDisableMapTiles(){
 if(journeyMapTilesUnavailable)return;
 journeyMapTilesUnavailable=true;
 journeyRemoveTileLayer();
 renderJourneyMap(journeyMapLastTrips);
}
function journeyInstallTileLayer(attempt=0){
 if(!journeyMapInstance||!window.L||journeyMapTilesUnavailable)return;
 journeyRemoveTileLayer();
 const base='https://server.arcgisonline.com/ArcGIS/rest/services/World_Street_Map/MapServer/tile/{z}/{y}/{x}';
 const url=base+(attempt?'?pqi_retry=1':'');
 const attribution='Tiles &copy; Esri — Sources: Esri, HERE, Garmin, USGS, OpenStreetMap contributors and GIS User Community';
 const layer=window.L.tileLayer(url,{maxZoom:19,attribution,updateWhenIdle:true,keepBuffer:1});
 journeyTileLayer=layer;
 let failed=false,loadedTiles=0,retrying=false;
 const watchdog=()=>{
  if(journeyTileLayer!==layer)return;
  if(journeyTileWatchdog!==null)clearTimeout(journeyTileWatchdog);
  journeyTileWatchdog=setTimeout(()=>{
   if(journeyTileLayer===layer)journeyDisableMapTiles();
  },18000);
 };
 layer.on('loading',()=>{
  if(journeyTileLayer!==layer)return;
  journeyShowMapLoading(true);
  watchdog();
 });
 layer.on('tileload',()=>{
  if(journeyTileLayer===layer)loadedTiles++;
 });
 layer.on('tileerror',()=>{
  if(journeyTileLayer!==layer)return;
  failed=true;
  if(attempt===0&&!retrying){
   retrying=true;
   journeyTileRetryTimer=setTimeout(()=>{
    if(journeyTileLayer===layer)journeyInstallTileLayer(1);
   },900);
  }else if(attempt>0){
   journeyDisableMapTiles();
  }
 });
 layer.on('load',()=>{
  if(journeyTileLayer!==layer||journeyMapTilesUnavailable||failed||!loadedTiles)return;
  journeyClearTileTimers();
  journeyShowMapLoading(false);
 });
 journeyShowMapLoading(true);
 watchdog();
 layer.addTo(journeyMapInstance);
}

function letraCentroMapa(index){
 let n=index+1,label='';
 while(n>0){n--;label=String.fromCharCode(65+n%26)+label;n=Math.floor(n/26);}
 return label;
}
function renderJourneyMap(trips){
 journeyMapLastTrips=trips;
 const items=journeyMapVenues(trips),host=clear('journeyCentresList');
 for(const item of items)if(!journeyMapPoints.has(item.venue.id)){
  const cached=journeyCachedPoint(item.venue);
  if(cached)journeyMapPoints.set(item.venue.id,cached);
 }
 const frame=$('journeyMap'),message=$('journeyMapMessage');
 set('journeyCentresTitle','Centros ('+nf(items.length)+')');
 const located=items.filter(item=>journeyMapPoints.has(item.venue.id));
 $('journeyMapExpand').hidden=!located.length||!window.L||journeyMapTilesUnavailable;
 if($('journeyMapExpand').hidden)journeySetMapExpanded(false);
 set('journeyMapSummary',nf(located.length)+' de '+nf(items.length)+' localizados');
 const markers=new Map();
 for(let i=0;i<items.length;i++){
  const item=items[i],v=item.venue,point=journeyMapPoints.get(v.id);
  const row=el('button',null,'speaker-map-centre'),num=el('span',letraCentroMapa(i),'speaker-map-centre-num');
  const copy=el('span',null,'speaker-map-centre-copy');
  copy.append(el('strong',v.nome||'Centro Espírita'));
  const status=journeyMapIssues.get(v.id);
  const bairro=v.bairro||v.cidade||'';
  copy.append(el('small',status||((bairro?bairro+' · ':'')+nf(item.visitas)+' visita'+(item.visitas===1?'':'s'))));
  const km=el('span',item.km===null?'—':item.km.toLocaleString('pt-BR',{maximumFractionDigits:1})+' km','speaker-map-centre-km');
  row.type='button';row.disabled=!point||!window.L||journeyMapTilesUnavailable;
  row.append(num,copy,km);
  row.addEventListener('click',()=>{
   const marker=markers.get(v.id);
   if(marker&&journeyMapInstance){
    journeyMapInstance.setView([point.lat,point.lon],Math.max(14,journeyMapInstance.getZoom()));
    marker.openPopup();
   }
  });
  host.append(row);
 }
 if(!items.length){
  journeyMapRenderVersion++;
  journeyRemoveTileLayer();
  frame.hidden=true;message.hidden=false;message.textContent='Nenhum Centro presencial visitado no período selecionado.';
  if(journeyMapMarkers)journeyMapMarkers.clearLayers();
  journeyMapSignature='';
  return;
 }
 if(!located.length||!window.L||journeyMapTilesUnavailable){
  journeyMapRenderVersion++;
  if(!located.length)journeyRemoveTileLayer();
  frame.hidden=true;message.hidden=false;
  message.textContent=journeyMapTilesUnavailable?'Não foi possível carregar o mapa completo. A lista de Centros permanece disponível.':
   !window.L?'Mapa interativo indisponível. Verifique a conexão com a biblioteca de mapas.':
   journeyMapBusy?'Localizando os Centros visitados…':
   'Nenhum Centro pôde ser posicionado com segurança. Confira os endereços em Locais.';
 }else{
  const wasHidden=frame.hidden;
  frame.hidden=false;message.hidden=true;
  if(!journeyMapInstance){
   // Sem vista fictícia: enquadrar os centros antes de solicitar tiles.
   journeyMapInstance=window.L.map(frame,{scrollWheelZoom:false,zoomControl:true});
   journeyMapMarkers=window.L.layerGroup().addTo(journeyMapInstance);
  }
  journeyMapMarkers.clearLayers();
  const bounds=[];
  for(let i=0;i<items.length;i++){
   const item=items[i],point=journeyMapPoints.get(item.venue.id);
   if(!point)continue;
   const icon=window.L.divIcon({className:'speaker-map-pin-wrap',
    html:'<span class="speaker-map-pin"><b>'+letraCentroMapa(i)+'</b></span>',iconSize:[31,31],iconAnchor:[16,30]});
   const marker=window.L.marker([point.lat,point.lon],{icon}).bindPopup(journeyMapPopup(item));
   marker.addTo(journeyMapMarkers);markers.set(item.venue.id,marker);bounds.push([point.lat,point.lon]);
  }
  const signature=items.map(x=>{const p=journeyMapPoints.get(x.venue.id);return x.venue.id+':'+(p?p.lat+','+p.lon:'');}).join('|');
  const renderVersion=++journeyMapRenderVersion;
  requestAnimationFrame(()=>{
   if(renderVersion!==journeyMapRenderVersion||frame.hidden)return;
   // CSS ausente gera mosaicos em colunas e esconde marcadores: detectar.
   const pane=journeyMapInstance.getPane?.('tilePane');
   if(pane&&typeof window.getComputedStyle==='function'&&window.getComputedStyle(pane).position!=='absolute'){
    journeyDisableMapTiles();
    return;
   }
   journeyMapInstance.invalidateSize({pan:false,animate:false});
   if(signature!==journeyMapSignature||wasHidden){
    journeyMapSignature=signature;
    if(bounds.length===1)journeyMapInstance.setView(bounds[0],15,{animate:false});
    else journeyMapInstance.fitBounds(bounds,{padding:[35,35],maxZoom:15,animate:false});
   }
   if(!journeyTileLayer&&!journeyMapTilesUnavailable)journeyInstallTileLayer();
  });
 }
 if(!journeyMapBusy){
  const pending=items.filter(x=>!journeyMapPoints.has(x.venue.id)&&!journeyMapIssues.has(x.venue.id)).map(x=>x.venue);
  if(pending.length)void fetchJourneyMap(pending);
 }
}

let modalidadeFiltro='';
function renderModalidades(items){
 const host=clear('modalidades'),counts={presencial:0,online:0,indefinida:0};for(const p of items)counts[modalidadeApresentacao(p)]++;
 const grid=el('div',null,'speaker-modalidades-grid');
 for(const [key,label] of [['presencial','Presenciais'],['online','On-line']]){
  const btn=el('button',null,'speaker-modalidade '+key);btn.type='button';btn.setAttribute('aria-pressed',String(modalidadeFiltro===key));const pct=items.length?100*counts[key]/items.length:0;
  btn.append(el('span',label),el('strong',nf(counts[key])),el('small',pct.toFixed(1).replace('.',',')+'% das apresentações'));btn.onclick=()=>{modalidadeFiltro=modalidadeFiltro===key?'':key;renderModalidades(items);history(modalidadeFiltro?items.filter(p=>modalidadeApresentacao(p)===modalidadeFiltro):items);$('historico').scrollIntoView({block:'nearest',behavior:'smooth'});};grid.append(btn);
 }host.append(grid);
 const bar=el('div',null,'speaker-modalidades-bar');for(const key of ['presencial','online','indefinida']){const part=el('span',null,key);part.style.width=(items.length?100*counts[key]/items.length:0)+'%';bar.append(part);}host.append(bar);
 if(counts.indefinida)host.append(el('small',nf(counts.indefinida)+' sem modalidade identificada.','speaker-modalidades-note'));
 if(modalidadeFiltro){const reset=el('button','Limpar filtro do histórico','speaker-modalidades-reset');reset.type='button';reset.onclick=()=>{modalidadeFiltro='';renderModalidades(items);history(items);};host.append(reset);}
}
function annual(){
 const host=clear('anual'),years=[...new Set(records.filter(p=>p.when).map(p=>p.when.getFullYear()))].sort((a,b)=>b-a);
 if(!years.length){empty(host,'Ainda não há palestras com data informada.');return;}
 for(const y of years){
  const group=records.filter(p=>p.when?.getFullYear()===y),prior=records.filter(p=>p.when?.getFullYear()===y-1),groupMedia=materials.filter(p=>p.when?.getFullYear()===y),priorMedia=materials.filter(p=>p.when?.getFullYear()===y-1),card=el('article',null,'speaker-year-card');
  const heading=el('div',null,'speaker-year-heading'),tag=el('span','ANO '+y,'speaker-year-tag'),count=el('strong',nf(group.length)+' palestra'+(group.length===1?'':'s'),'speaker-year-total');
  heading.append(tag,count);card.append(heading);
  const metrics=el('div',null,'speaker-year-metrics');
  for(const [value,label] of [[total(groupMedia),'Horas registradas no Acervo'],[nf(unique(group.filter(hasCentre),'centroId')),'Centros Espíritas'],[nf(group.filter(p=>p.approx).length),'Datas estimadas']]){
   const item=el('div',null,'speaker-year-metric');item.append(el('strong',value),el('span',label));metrics.append(item);
  }
  card.append(metrics);
  const compare=el('div',null,'speaker-year-comparison');
  if(!prior.length){compare.textContent='Sem dados de '+(y-1)+' para comparar o crescimento anual.';}
  else{
   const diff=group.length-prior.length,pct=diff/prior.length*100,timeDiff=seconds(groupMedia)-seconds(priorMedia);
   const prefix=n=>n>0?'+':n<0?'−':'';
   compare.append(el('strong',prefix(pct)+Math.abs(pct).toFixed(1).replace('.',',')+'% de palestras em relação a '+(y-1)));
   compare.append(el('span','Variação: '+prefix(diff)+nf(Math.abs(diff))+' palestra'+(Math.abs(diff)===1?'':'s')+' · '+prefix(timeDiff)+hm(Math.abs(timeDiff))+' de duração.'));
  }
  if(y===new Date().getFullYear())compare.append(el('small','Ano ainda em andamento; comparação parcial.'));
  card.append(compare);host.append(card);
 }
}
function highlights(items){
 const media=filteredMaterials();
 const host=clear('destaques'),note=$('highlightsNote');note.textContent='';
 if(!items.length){empty(host,'Ainda não há palestras neste período.');return;}
 const topics=countBy(items.filter(p=>p.serie),p=>topicNames[p.serie]||p.serie);
 const knownCentres=items.filter(hasCentre),centres=countBy(knownCentres,p=>centreName(p));
 const longest=knownSeconds(media).sort((a,b)=>b.seconds-a.seconds)[0];
 const peak=countBy(items.filter(p=>p.when),p=>p.data.slice(0,7))[0];
 const peakDate=peak?new Date(peak[0]+'-01T12:00:00'):null;
 const peakLabel=peakDate?fmtMonthYear(peakDate):'Sem data informada';
 const cards=[
  {icon:'i-layers',tone:'violet',label:'Tema mais abordado',value:topics.length?nf(topics[0][1]):'—',name:topics.length?topics[0][0]:'Nenhum tema informado',detail:'atividades sobre este assunto'},
  {icon:'i-map-pin',tone:'mint',label:'Centro Espírita mais visitado',value:centres.length?nf(centres[0][1]):'—',name:centres.length?centres[0][0]:'Nenhum Centro Espírita informado',detail:centres.length?'Entre as '+nf(knownCentres.length)+' palestras com Centro Espírita ou You Tube informado':'Cadastre o Centro Espírita ou You Tube'},
  {icon:'i-calendar',tone:'blue',label:'Mês mais ativo',value:peak?nf(peak[1]):'—',name:peakLabel,detail:'palestras neste mês'},
  {icon:'i-clock',tone:'amber',label:'Palestra mais longa',value:longest?hm(longest.seconds):'—',name:longest?tituloFraseApresentacao(longest.titulo):'Duração não informada',detail:'maior duração entre as palestras'}
 ];
 for(const item of cards){
  const tile=el('article',null,'speaker-highlight-tile tone-'+item.tone);
  const top=el('div',null,'speaker-highlight-top'),ico=el('span',null,'speaker-highlight-icon');
  const svg=document.createElementNS('http://www.w3.org/2000/svg','svg');
  const use=document.createElementNS('http://www.w3.org/2000/svg','use');use.setAttribute('href','#'+item.icon);svg.append(use);ico.append(svg);
  top.append(ico,el('span',item.label,'speaker-highlight-label'));
  const num=el('strong',item.value,'speaker-highlight-number'),name=el('div',item.name,'speaker-highlight-name');
  name.title=item.name;
  tile.append(top,num,name,el('p',item.detail,'speaker-highlight-detail'));host.append(tile);
 }
 const notes=[];
 const missing=items.filter(p=>!p.centroId&&modalidadeApresentacao(p)!=='online').length;
 if(missing)notes.push(nf(missing)+' palestra'+(missing===1?' está':'s estão')+' sem Centro Espírita informado; o ranking de Centros Espíritas é parcial.');
 const approximate=items.filter(p=>p.approx).length;
 if(approximate)notes.push('O mês de maior atividade considera datas estimadas.');
 const monthGroups=new Map();
 for(const p of media.filter(x=>x.when)){const key=p.data.slice(0,7);monthGroups.set(key,(monthGroups.get(key)||0)+(p.seconds||0));}
 const best=[...monthGroups.entries()].sort((a,b)=>b[1]-a[1])[0];
 if(best&&best[1]>0){
  const date=new Date(best[0]+'-01T12:00:00');
  const record=el('div',null,'speaker-hours-record');
  record.append(el('strong','Recorde de horas em um mês'),el('span',fmtMonthYear(date)+' · '+hm(best[1])+' de palestras'));
  host.append(record);
 }
 note.textContent=notes.join(' ');
}
function calendar(){
 const host=clear('calendar'),now=new Date();
 let ref=now;
 if(range.kind==='month')ref=new Date(applied.year,applied.month,1);
 else if(range.kind==='year')ref=new Date(applied.year,applied.year===now.getFullYear()?now.getMonth():11,1);
 else if(range.kind==='custom'){const d=date(applied.end);if(d)ref=d;}
 const year=ref.getFullYear(),month=ref.getMonth(),first=new Date(year,month,1),lastDay=new Date(year,month+1,0).getDate(),todayIso=iso(now);
 const label=fmtMonthYear(first);set('calendarMonth',label.charAt(0).toUpperCase()+label.slice(1));
 // Reutilizar o histórico consolidado (Agenda + Acervo), sem duplicar eventos já vinculados.
 // A Agenda continua fornecendo as apresentações futuras.
 const nowTime=pad(now.getHours())+':'+pad(now.getMinutes());
 const upcoming=agendaEvents.filter(e=>e.data>todayIso||(e.data===todayIso&&e.horario>nowTime));
 const calendarItems=[...records,...upcoming.map(e=>({...e,localAgenda:e.local,source:'agenda'}))];
 const byDay=new Map();
 for(const p of calendarItems.filter(x=>x.data?.startsWith(year+'-'+pad(month+1)+'-'))){
  const d=Number(p.data.slice(-2));if(!byDay.has(d))byDay.set(d,[]);byDay.get(d).push(p);
 }
 set('calendarTotal',nf([...byDay.values()].reduce((n,v)=>n+v.length,0))+' eventos neste mês');
 for(const day of ['Dom','Seg','Ter','Qua','Qui','Sex','Sáb'])host.append(el('div',day,'speaker-calendar-weekday'));
 for(let i=0;i<first.getDay();i++)host.append(el('div',null,'speaker-calendar-blank'));
 for(let day=1;day<=lastDay;day++){
  const events=byDay.get(day),dayIso=iso(new Date(year,month,day)),status=dayIso<todayIso?'past':dayIso===todayIso?'today':'future';
  const cell=el('div',null,'speaker-calendar-day'+(events?' has-talks':'')+(events||status==='today'?' status-'+status:''));
  cell.append(el('span',String(day),'speaker-calendar-day-number'));
  if(events){
   for(const p of [...events].sort((a,b)=>(a.horario||'').localeCompare(b.horario||'')||a.titulo.localeCompare(b.titulo,'pt-BR'))){
    const talk=el('div',null,'speaker-calendar-talk');
    talk.append(el('strong',p.horario?agendaTime(p.horario):'Apresentação','speaker-calendar-talk-time'));
    talk.append(el('span',centreName(p),'speaker-calendar-talk-place'));
    talk.title=(p.horario?agendaTime(p.horario)+' · ':'')+centreName(p)+' · '+tituloFraseApresentacao(p.titulo);
    cell.append(talk);
   }
   cell.title=events.length+' evento(s) em '+fmtDate(dayIso);
  }
  host.append(cell);
 }
}
function history(items){
 const host=clear('historico');if(!items.length){const tr=el('tr'),td=el('td','Nenhuma palestra encontrada neste período.');td.colSpan=5;tr.append(td);host.append(tr);return;}
 for(const p of [...items].sort((a,b)=>b.data.localeCompare(a.data)).slice(0,120)){
  const tr=el('tr'),td=el('td');td.append(document.createTextNode(fmtDate(p.data)));tr.append(td);
  const title=el('td'),displayTitle=tituloFraseApresentacao(p.titulo);if(PqiVideo.link(p)){const a=el('a',displayTitle);a.href=PqiVideo.link(p);a.target='_blank';a.rel='noopener noreferrer';title.append(a);}else title.append(el('strong',displayTitle));
  tr.append(title,el('td',centreName(p)),el('td',topicNames[p.serie]||p.serie||'Sem etiqueta'),el('td',statusDuracao(p)));host.append(tr);
 }
 if(items.length>120){const tr=el('tr'),td=el('td','Exibindo as 120 palestras mais recentes.');td.colSpan=5;tr.append(td);host.append(tr);}
}
let dadosCarregados=false;

function annualOverview(items,media){
 const year=applied.year,months=Array.from({length:12},(_,i)=>({month:i,count:0,seconds:0}));
 for(const p of items)if(p.when&&p.when.getFullYear()===year)months[p.when.getMonth()].count++;
 for(const p of media)if(p.when&&p.when.getFullYear()===year&&Number.isFinite(p.seconds))months[p.when.getMonth()].seconds+=p.seconds;
 const maxCount=Math.max(0,...months.map(m=>m.count)),maxHours=Math.max(0,...months.map(m=>m.seconds));
 const active=months.filter(m=>m.count>0),minCount=active.length?Math.min(...active.map(m=>m.count)):0;
 const top=months.filter(m=>m.count===maxCount&&maxCount>0),bottom=active.filter(m=>m.count===minCount);
 const channels=new Map();
 for(const p of items.filter(x=>modalidadeApresentacao(x)==='online')){
  const name=String([p.plataformaOnline,p.centroId,p.localAgenda,p.endereco].filter(Boolean).join(' ')).toLowerCase();
  const channel=/instagram/.test(name)?'Instagram':/you\s*tube|youtube/.test(name)?'YouTube':/facebook/.test(name)?'Facebook':'Outras plataformas';
  channels.set(channel,(channels.get(channel)||0)+1);
 }
 return {months,maxCount,maxHours,top,bottom,channels,online:[...channels.values()].reduce((a,b)=>a+b,0)};
}
function renderAnnualInsights(items,media){
 const yearMode=range.kind==='year',retro=document.body.classList.contains('speaker-retrospective');
 $('speakerYearInsights').hidden=!yearMode||retro;
 $('speakerRetroSection').hidden=!retro;
 if(!yearMode)return;
 const data=annualOverview(items,media),host=clear('speakerInsightsContent'),retroHost=clear('speakerRetroContent');
 if(retro){
  const summary=el('div',null,'speaker-retro-summary');
  const metric=(label,value,detail,cls='')=>{const card=el('section',null,'speaker-retro-stat '+cls);card.append(el('span',label),el('strong',value),el('small',detail));return card;};
  const centerCount=$('kCentros')?.textContent||'—';
  const known=knownSeconds(media),avg=known.length?hm(seconds(media)/known.length):'—';
  const journeys=journeyTrips(),measured=journeys.trips.filter(t=>t.km!==null),km=measured.reduce((sum,t)=>sum+t.km,0);
  const kmText=measured.length?km.toLocaleString('pt-BR',{minimumFractionDigits:1,maximumFractionDigits:1})+' km':'— km';
  summary.append(metric('Atividades realizadas',nf(items.length),centerCount+' Centros Espíritas'),metric('Tempo de palestras',total(media),'Duração média de '+avg),metric('Quilometragem presencial',kmText,nf(measured.length)+' viagens · ida e volta','is-distance'));
  retroHost.append(summary);
  const retroTitle=$('speakerRetroSection').querySelector('.speaker-retro-widget h2 span');if(retroTitle)retroTitle.textContent=applied.year+', em perspectiva';
  const chartPanel=el('section',null,'speaker-retro-panel speaker-retro-activity');
  chartPanel.append(el('h3','O ritmo do ano'),el('p','Atividades realizadas em cada mês'));
  const chart=el('div',null,'speaker-retro-chart');
  const max=Math.max(1,...data.months.map(m=>m.count));
  for(const m of data.months){const col=el('div',null,'speaker-retro-month-bar'+(m.count===max&&m.count?' is-peak':''));const value=el('strong',nf(m.count));const track=el('div',null,'speaker-retro-track');const fill=el('span',null,'speaker-retro-fill');fill.style.height=(m.count?Math.max(5,100*m.count/max):0)+'%';track.append(fill);col.append(value,track,el('small',speakerMonths[m.month].slice(0,3)));chart.append(col);}
  chartPanel.append(chart);
  const middle=el('div',null,'speaker-retro-middle');
  const lower=el('div',null,'speaker-retro-bottom');
  const formatPanel=el('section',null,'speaker-retro-panel speaker-retro-formats');formatPanel.append(el('h3','Onde estivemos'));
  const physical=items.filter(p=>modalidadeApresentacao(p)==='presencial').length,online=data.online;
  const formatBody=el('div',null,'speaker-retro-format-body');
  const formatDonut=el('div',null,'speaker-retro-donut');formatDonut.setAttribute('aria-hidden','true');
  const totalFormat=physical+online,physicalPct=totalFormat?100*physical/totalFormat:0;
  formatDonut.style.background='conic-gradient(#3679d2 0 '+physicalPct+'%, #8b6ad5 '+physicalPct+'% 100%)';formatDonut.append(el('span'));
  const formatRows=el('div',null,'speaker-retro-format-rows');
  for(const [label,count] of [['Presenciais',physical],['On-line',online]]){const row=el('div',null,'speaker-retro-format-line');row.append(el('span',label),el('strong',nf(count)));formatRows.append(row);}
  formatBody.append(formatDonut,formatRows);formatPanel.append(formatBody);
  const topicPanel=el('section',null,'speaker-retro-panel speaker-retro-topics');topicPanel.append(el('h3','Temas que marcaram o ano'));
  const topicCounts=new Map();for(const p of items){const name=topicNames[p.serie]||p.serie||'Tema não informado';topicCounts.set(name,(topicCounts.get(name)||0)+1);}
  const topics=[...topicCounts].sort((a,b)=>b[1]-a[1]||a[0].localeCompare(b[0],'pt-BR')).slice(0,3),topicMax=Math.max(1,...topics.map(x=>x[1]));
  for(const [index,[name,count]] of topics.entries()){const row=el('div',null,'speaker-retro-topic');row.append(el('span',name));const track=el('div',null,'speaker-retro-topic-track'),fill=el('span');fill.style.width=(100*count/topicMax)+'%';fill.style.backgroundColor=['#2e9b72','#d49742','#4f91a5'][index%3];track.append(fill);row.append(track,el('strong',nf(count)));topicPanel.append(row);}
  const shortsList=Array.isArray(shorts)?shorts:[];
  const shortPanel=el('section',null,'speaker-retro-panel speaker-retro-shorts-panel');
  shortPanel.append(el('h3','Shorts'));
  if(applied.year===2026){const active=shortsList.filter(s=>s&&s.ativo!==false).length;shortPanel.append(el('strong',nf(active)),el('small','considerados em 2026'));}
  middle.append(chartPanel,formatPanel);lower.append(topicPanel,shortPanel);retroHost.append(middle,lower);
  return;
 }
 const record=data.months.filter(m=>m.seconds===data.maxHours&&m.seconds>0);
 const makeMetric=(label,value,detail,extra='')=>{const box=el('div',null,'speaker-insight-metric '+extra);box.append(el('span',label),el('strong',value),el('small',detail));return box;};
 const names=arr=>arr.map(m=>speakerMonths[m.month]).join(', ');
 const grid=el('div',null,'speaker-insights-grid');
 grid.append(makeMetric('Recorde de horas',data.maxHours?hm(data.maxHours):'—',record.length?names(record)+' de '+applied.year:'Sem durações registradas','is-record'));
 grid.append(makeMetric('Mês mais ativo',data.maxCount?nf(data.maxCount):'—',data.top.length?names(data.top)+' · apresentações':'Sem atividades'));
 grid.append(makeMetric('Mês menos ativo',data.bottom.length?nf(data.bottom[0].count):'—',data.bottom.length?names(data.bottom)+' · meses com atividades':'Sem atividades'));
 host.append(grid);
 const zero=data.months.filter(m=>m.count===0);if(zero.length)host.append(el('p','Sem atividades registradas: '+names(zero)+'.','speaker-insight-note'));
 const onlineBox=el('div',null,'speaker-online-summary');onlineBox.append(el('h3','Participações on-line · '+nf(data.online)+' no total'));
 const rows=el('div',null,'speaker-online-bars');
 for(const [name,count] of [...data.channels.entries()].sort((a,b)=>b[1]-a[1])){const row=el('div',null,'speaker-online-row');row.append(el('span',name),el('div',null,'speaker-online-track'),el('strong',nf(count)));const bar=el('span',null,'speaker-online-fill');bar.style.width=(data.online?100*count/data.online:0)+'%';row.children[1].append(bar);rows.append(row);}
 if(!data.online)rows.append(el('p','Nenhuma participação on-line no ano.'));onlineBox.append(rows);host.append(onlineBox);
 const headline=el('div',null,'speaker-retro-headline');
 headline.append(makeMetric('Atividades em '+applied.year,nf(items.length),'Total consolidado'),makeMetric('Horas registradas',total(media),nf(knownSeconds(media).length)+' durações'),makeMetric('Recorde de horas',data.maxHours?hm(data.maxHours):'—',record.length?names(record):'Sem dados'));
 retroHost.append(headline,el('h3','Os doze meses de '+applied.year));
 const months=el('div',null,'speaker-retro-months');
 for(const m of data.months){const card=el('div',null,'speaker-retro-month'+(m.count===data.maxCount&&m.count?' is-peak':''));card.append(el('span',speakerMonths[m.month].slice(0,3)),el('strong',nf(m.count)),el('small',m.seconds?hm(m.seconds):'Sem duração'));months.append(card);}
 retroHost.append(months);
 const summaryText=el('p','Maior atividade: '+(data.top.length?names(data.top)+' ('+nf(data.maxCount)+')':'sem registros')+' · Menor atividade com registros: '+(data.bottom.length?names(data.bottom)+' ('+nf(data.bottom[0].count)+')':'sem registros')+'.','speaker-insight-note');retroHost.append(summaryText);
 const retroOnline=onlineBox.cloneNode(true);retroHost.append(retroOnline);
}
function restaurarPainelAnual(){
 const host=$('speakerInsightsContent'),modal=$('modalidades'),centres=$('speakerCentresRow'),retro=$('speakerRetroSection'),main=$('dashMainContent');
 if(range.kind!=='year'&&retro&&centres)main.insertBefore(retro,centres);
 const donut=host?.querySelector('.speaker-donut-widget');
 if(donut&&centres)centres.append(donut);
 const online=modal?.querySelector('.speaker-online-summary');
 if(online&&host)host.append(online);
 const subtitle=centres?.querySelector('.speaker-donut-widget .widget-subtitle');
 if(subtitle)subtitle.textContent='Temas das atividades realizadas · Agenda e produções do Acervo sem Agenda';
}
function organizarPainelAnual(){
 if(range.kind!=='year')return;
 const host=$('speakerInsightsContent'),modal=$('modalidades'),centres=$('speakerCentresRow'),retro=$('speakerRetroSection'),main=$('dashMainContent');
 const online=host?.querySelector('.speaker-online-summary');
 if(online&&modal)modal.append(online);
 if(centres&&retro)main.insertBefore(centres,retro);
 const subtitle=centres?.querySelector('.speaker-donut-widget .widget-subtitle');
 if(subtitle)subtitle.textContent='Temas das atividades realizadas no período';
}
function reposicionarComparacao(){
 const row=$('speakerCompareRow'),main=$('dashMainContent'),anchor=$('speakerYearInsights');
 if(!row||!main)return;
 if(range.kind==='year')main.append(row);
 else if(anchor)main.insertBefore(row,anchor);
}
function render(){
 if(!dadosCarregados)return;
 restaurarPainelAnual();
 document.body.classList.toggle('speaker-year-view',range.kind==='year');
 const items=filtered(),media=filteredMaterials(),lectures=items.filter(x=>x.tipo==='palestra').length,programs=items.filter(x=>x.tipo==='programa').length,lives=items.filter(x=>x.tipo==='live').length;set('kPalestras',nf(items.length));set('kActivityDetail',nf(lectures)+' palestras · '+nf(programs)+' programas · '+nf(lives)+' lives');set('kTempo',total(media));set('kDurationDetail',nf(knownSeconds(media).length)+' registros com duração');set('kMedia',knownSeconds(media).length?hm(seconds(media)/knownSeconds(media).length):'—');set('kTemas',nf(unique(items,'serie')));const yearPrefix=String(applied.year)+'-';const peak=countBy(records.filter(p=>p.when&&p.data.startsWith(yearPrefix)),p=>p.data.slice(0,7))[0];set('kPeakMonth',peak?fmtMonthYear(new Date(peak[0]+'-01T12:00:00'),'short'):'—');set('kPeakCount',peak?nf(peak[1])+' atividade'+(peak[1]===1?'':'s')+' no mês · '+applied.year:'Sem atividades no ano');
 chart('chartMensal',items,'count');chart('chartHoras',media,'hours');comparison();
 centreRanking();donut(items);
 renderAnnualInsights(items,media);
 reposicionarComparacao();
 renderJourneys();renderModalidades(items);organizarPainelAnual();annual();highlights(items);calendar();history(modalidadeFiltro?items.filter(p=>modalidadeApresentacao(p)===modalidadeFiltro):items);
 set('siteStatus',error?'Dados da última atualização':'Dados atualizados');
}
async function load(){
 const button=$('atualizar');if(button.disabled)return;button.disabled=true;button.classList.add('is-loading');set('refreshLabel','Atualizando…');set('refreshFeedback','Atualizando dados do palestrante.');
 try{
  const [p,l,a]=await Promise.all(['/api/admin/palestras','/api/admin/locais','/api/admin/agenda'].map(async url=>{
   const r=await fetch(url,{credentials:'same-origin',cache:'no-store'});
   if(r.status===401||r.status===403||r.headers.get('content-type')?.includes('text/html'))throw Error('Sessão expirada ou acesso indisponível. Entre novamente.');
   if(!r.ok)throw Error('HTTP '+r.status);
   return r.json().catch(()=>{throw Error('Resposta inválida. Confira sua sessão.');});
  }));
  if(!Array.isArray(p?.dados?.palestras)||!Array.isArray(l?.locais)||!Array.isArray(a?.agenda))throw Error('Formato de dados inesperado');
  const ativos=p.dados.palestras.filter(p=>p.ativo!==false);
  const incompletas=ativos.some(p=>p.youtubeId&&!naoGravada(p)&&duration(p.duracao)===null);
  const publicados=incompletas ? await fetch('/data/palestras.json',{cache:'no-store'})
   .then(r=>r.ok?r.json():null).then(d=>Array.isArray(d?.palestras)?d.palestras:[]).catch(()=>[]) : [];
  const acervo=incompletas?integrarDuracoesAcervo(ativos,publicados):ativos;
  places=new Map(l.locais.map(x=>[x.id,x.nome]));
  placeDetails=new Map(l.locais.map(x=>[x.id,x]));
  agendaEvents=a.agenda.filter(x=>date(x.data)&&x.horario&&x.titulo&&x.local).sort((x,y)=>x.data.localeCompare(y.data)||x.horario.localeCompare(y.horario));
  shorts=await fetch('/data/shorts.json',{cache:'no-store'}).then(r=>r.ok?r.json():null).then(d=>Array.isArray(d?.shorts)?d.shorts:[]).catch(()=>[]);
  const merged=consolidarAtividades(acervo,agendaEvents,journeyBrazilNow());
  records=merged.records;materials=merged.materials;
  // Preservar os tiles já carregados; coordenadas antigas são revalidadas pelo cadastro.
  journeyMapGeneration++;journeyMapRenderVersion++;
  journeyRoutingError='';journeyRouteFailures.clear();journeyMapPoints.clear();journeyMapIssues.clear();journeyMapSignature='';journeyMapTilesUnavailable=false;
  journeyMapBusy=false;
  error=null;dadosCarregados=true;render();
  $('aviso').hidden=true;set('lastUpdate',shortDate(new Date())+' '+new Date().toLocaleTimeString('pt-BR',{hour:'2-digit',minute:'2-digit'}));set('refreshLabel','Atualizado');set('refreshFeedback','Dados atualizados.');
 }catch(e){error=e;
  setNotice('Falha ao atualizar. '+e.message+(dadosCarregados?' Indicadores calculados com os dados de '+$('lastUpdate').textContent+'.':''));
  set('siteStatus',dadosCarregados?'Dados da última atualização':'Falha na conexão');set('refreshLabel','Falha ao atualizar');set('refreshFeedback','Falha ao atualizar os dados.');}
 finally{button.disabled=false;button.classList.remove('is-loading');setTimeout(()=>{if(!button.disabled)set('refreshLabel','Atualizar');},1800);}
}
const reportConfig=window.PazRelatorio?.config()||null;
if(reportConfig){
 range.kind=reportConfig.mode;applied.year=reportConfig.year;applied.month=reportConfig.month-1;
 window.PazRelatorio.activate('palestrante',reportConfig);
}
initFilters();load().then(()=>window.PazRelatorio?.maybePrint(reportConfig));
