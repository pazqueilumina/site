'use strict';
const $=id=>document.getElementById(id);
let rows=[],history=[],running=false,active=null,paused=false,loadingSizes=false;
const supported=v=>{try{const u=new URL(v);return u.protocol==='https:'&&u.hostname==='archive.org'&&/^\/(?:details|download)\/[A-Za-z0-9_.-]{1,200}\/?$/.test(u.pathname);}catch{return false;}};
async function api(url,opts={}){const r=await fetch(url,{credentials:'same-origin',cache:'no-store',redirect:'manual',...opts});if(r.type==='opaqueredirect'||r.status===401||r.status===403)throw Error('Sessão expirada. Renove em outra aba.');const o=await r.json().catch(()=>({}));if(!r.ok)throw Error(o.erro||'HTTP '+r.status);return o;}
const send=(r,acao,extra={})=>api('/api/admin/migracao',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({pid:r.pid,tipo:r.tipo,esperado:r.esperado,acao,...extra})});
const fmt=n=>(n/1048576).toLocaleString('pt-BR',{minimumFractionDigits:1,maximumFractionDigits:1})+' MiB';
const CACHE='pazqueilumina-migracao-tamanhos-v1';
let cache={};try{cache=JSON.parse(localStorage.getItem(CACHE)||'{}')||{};}catch{}
const cacheKey=r=>r.tipo+'|'+r.esperado;
function remember(r,size){if(!Number.isSafeInteger(size)||size<=0)return;r.size=size;cache[cacheKey(r)]={size,at:Date.now()};try{localStorage.setItem(CACHE,JSON.stringify(cache));}catch{}}
async function carregarTamanhos(){if(loadingSizes)return;loadingSizes=true;try{for(const r of rows){if(r.done||r.size)continue;if(running)break;try{const o=await send(r,'tamanho');remember(r,o.size);}catch(e){r.sizeError=e.message;}if(!running)render();}}finally{loadingSizes=false;}}
const dest=t=>t==='audio'?'MP3 → R2':'PDF → GitHub';
function msg(s){$('migMensagem').textContent=s;}
function cell(tr,v){const td=document.createElement('td');td.textContent=v;tr.append(td);return td;}
function render(){
 const pending=rows.filter(r=>!r.done&&!r.error),errors=rows.filter(r=>!r.done&&r.error);
 for(const [id,list] of [['migLista',pending],['migErros',errors]]){
  const host=$(id);host.replaceChildren();
  for(const r of list){const tr=document.createElement('tr'),check=document.createElement('input');check.type='checkbox';check.checked=r.selected;check.disabled=running;check.setAttribute('aria-label',r.pid+' '+r.tipo);check.onchange=()=>{r.selected=check.checked;render();};const td=document.createElement('td');td.append(check);tr.append(td);cell(tr,r.ordem);cell(tr,r.titulo);const tamanho=cell(tr,r.size?fmt(r.size):r.sizeError?'Indisponível':'Consultando…');if(r.sizeError)tamanho.title=r.sizeError;cell(tr,dest(r.tipo));cell(tr,r.status);host.append(tr);}
 }
 $('migFalhas').hidden=!errors.length;$('migPendentes').textContent=pending.length;$('migConcluidos').textContent=history.length;$('migFalhasTotal').textContent=errors.length;
 const total=pending.length+errors.length+history.length,pct=total?100*history.length/total:0;$('migGeral').value=pct;$('migGeralTexto').textContent=pct.toFixed(1)+'% · '+history.length+' de '+total;
 $('migAudio').textContent=history.filter(r=>r.tipo==='audio').length+' / '+(history.filter(r=>r.tipo==='audio').length+rows.filter(r=>r.tipo==='audio'&&!r.done).length);
 $('migPdf').textContent=history.filter(r=>r.tipo==='pdf').length+' / '+(history.filter(r=>r.tipo==='pdf').length+rows.filter(r=>r.tipo==='pdf'&&!r.done).length);
 $('migAtivo').hidden=!active;
 if(active){$('migAtivoTitulo').textContent=active.titulo;$('migEtapa').textContent=active.status;const percent=active.size?Math.min(100,100*active.bytes/active.size):0;$('migBarra').value=percent;$('migPercentual').textContent=percent.toFixed(1)+'% dos bytes';$('migBytes').textContent=active.size?fmt(active.bytes)+' de '+fmt(active.size):'—';$('migVelocidade').textContent=active.speed?fmt(active.speed)+'/s':'—';}
 $('migHistoricoTitulo').textContent='Histórico de Migrações ('+history.length+')';
 const host=$('migHistorico');host.replaceChildren();for(const r of history){const tr=document.createElement('tr');cell(tr,r.ordem);cell(tr,r.titulo);cell(tr,dest(r.tipo));cell(tr,fmt(r.size));cell(tr,new Date(r.data).toLocaleString('pt-BR'));cell(tr,'100% · SHA-1 verificado');const td=document.createElement('td');for(const [label,url] of [['Origem',r.origem],['Destino',r.destino]]){const a=document.createElement('a');a.textContent=label;a.href=url;a.target='_blank';a.rel='noopener';td.append(a,document.createTextNode(' '));}tr.append(td);host.append(tr);}
 for(const id of ['migTodos','migNenhum','migSimular','migExecutar','migAtualizar'])$(id).disabled=running;
 $('migExecutar').disabled=running||!rows.some(r=>r.selected&&!r.done);$('migSimular').disabled=$('migExecutar').disabled;$('migPausar').disabled=!running||paused;
}
async function carregar(){if(running)return;running=true;render();try{const [p,a]=await Promise.all([api('/api/admin/palestras'),api('/api/admin/agenda')]);const d=x=>a.agenda.find(e=>e.id===x.eventoId)?.data||x.data||'9999';const list=[...p.dados.palestras].sort((x,y)=>d(x).localeCompare(d(y))||x.pid.localeCompare(y.pid));rows=[];history=[];list.forEach((x,i)=>{const ordem=String(i+1).padStart(3,'0');for(const tipo of ['audio','pdf'])if(supported(x[tipo]))rows.push({pid:x.pid,ordem,titulo:x.titulo,tipo,esperado:x[tipo],selected:false,done:false,status:'Aguardando',bytes:0});for(const m of x.migracoes||[])history.push({...m,ordem,titulo:x.titulo,pid:x.pid});});history.sort((a,b)=>b.data.localeCompare(a.data));for(const r of rows){const c=cache[cacheKey(r)];if(c&&Date.now()-c.at<86400000&&Number.isSafeInteger(c.size)&&c.size>0)r.size=c.size;}msg(rows.length+' materiais pendentes.');}catch(e){msg(e.message);}finally{running=false;render();carregarTamanhos();}}
function complete(r,registro){r.done=true;r.selected=false;r.error=false;if(!history.some(h=>h.pid===r.pid&&h.tipo===registro.tipo&&h.origem===registro.origem))history.unshift({...registro,pid:r.pid,ordem:r.ordem,titulo:r.titulo});}
async function executar(simular){if(running)return;const todo=rows.filter(r=>r.selected&&!r.done);if(!todo.length)return;if(!simular&&!confirm('Migrar '+todo.length+' material(is)? Os originais serão mantidos.'))return;running=true;paused=false;render();try{
 for(const r of todo){if(paused)break;active=r;r.error=false;r.status='Consultando origem e partes salvas…';render();try{
 const o=await send(r,'iniciar');if(o.concluido){complete(r,o.registro);continue;}
 remember(r,o.size);const done=new Set(o.parts),size=i=>Math.min(o.partSize,o.size-i*o.partSize);r.bytes=[...done].reduce((n,i)=>n+size(i),0);r.speed=0;
 if(simular){r.status='Pronto · '+fmt(o.size);continue;}
 for(let i=0;i<o.total;i++){if(paused)break;if(done.has(i))continue;r.status='Transferindo parte '+(i+1)+' de '+o.total;render();const t=performance.now();const x=await send(r,'parte',{indice:i});r.bytes+=x.bytes;r.speed=x.bytes/Math.max(.1,(performance.now()-t)/1000);render();}
 if(paused){r.status='Pausado · partes preservadas';break;}
 r.status='Verificando integridade e salvando vínculo…';render();const result=await send(r,'concluir');complete(r,result.registro);
 }catch(e){r.error=true;r.status='Falha: '+e.message;}finally{active=null;render();}}
 msg(paused?'Pausado. Selecione novamente para retomar.':'Operação encerrada. Confira as falhas e o histórico. PDFs dependem do deploy do Pages.');
 }finally{active=null;running=false;render();carregarTamanhos();}}
$('migTodos').onclick=()=>{rows.forEach(r=>{if(!r.done)r.selected=true;});render();};$('migNenhum').onclick=()=>{rows.forEach(r=>r.selected=false);render();};$('migSimular').onclick=()=>executar(true);$('migExecutar').onclick=()=>executar(false);$('migAtualizar').onclick=carregar;$('migPausar').onclick=()=>{paused=true;msg('Pausando após a requisição atual…');render();};
$('migExportar').onclick=()=>{const esc=v=>'"'+String(v??'').replace(/"/g,'""')+'"';const data=[['Ordem','ID','Título','Tipo','Origem','Destino','Bytes','Data','SHA-1'],...history.map(r=>[r.ordem,r.pid,r.titulo,r.tipo,r.origem,r.destino,r.size,r.data,r.sha1])].map(x=>x.map(esc).join(';')).join('\r\n');const url=URL.createObjectURL(new Blob(['\ufeff'+data],{type:'text/csv;charset=utf-8'}));const a=document.createElement('a');a.href=url;a.download='historico-migracoes.csv';a.click();setTimeout(()=>URL.revokeObjectURL(url),1000);};
window.addEventListener('beforeunload',e=>{if(running){e.preventDefault();e.returnValue='';}});carregar();
