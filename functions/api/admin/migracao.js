import {branchDaRequisicao} from '../../../server_lib/branch.js';
import {lerArquivo,gravarArquivo,validarCadastro} from '../../../server_lib/palestras.js';
const MiB=1024*1024, REPO='https://api.github.com/repos/pazqueilumina/site/contents/';
const json=(o,status=200)=>new Response(JSON.stringify(o),{status,headers:{'Content-Type':'application/json; charset=utf-8','Cache-Control':'no-store','X-Content-Type-Options':'nosniff'}});
const hex=b=>Array.from(new Uint8Array(b),v=>v.toString(16).padStart(2,'0')).join('');
function origem(v){try{const u=new URL(v);const m=/^\/(?:details|download)\/([A-Za-z0-9_.-]{1,200})\/?$/.exec(u.pathname);return u.protocol==='https:'&&u.hostname==='archive.org'&&!u.port&&!u.username&&!u.password&&m?m[1]:null;}catch{return null;}}
function arquivo(meta,tipo){
 const ext=tipo==='audio'?/\.mp3$/i:/\.pdf$/i;
 const f=(Array.isArray(meta.files)?meta.files:[]).filter(x=>x.source==='original'&&ext.test(x.name||'')&&!x.private);
 if(f.length!==1)throw Error('Esperado exatamente um arquivo original '+(tipo==='audio'?'MP3':'PDF')+'; encontrados '+f.length+'. Revisão manual necessária.');
 const x=f[0],size=Number(x.size),sha=String(x.sha1||'').toLowerCase();
 if(!Number.isSafeInteger(size)||size<5||size>(tipo==='audio'?300:20)*MiB||!/^[a-f0-9]{40}$/.test(sha)||x.name.split('/').some(n=>!n||n==='.'||n==='..')||/[\\\x00-\x1f]/.test(x.name))throw Error('Tamanho, nome ou SHA-1 de origem inválido.');
 return {name:x.name,size,sha};
}
async function archiveFetch(url,range){
 for(let i=0;i<5;i++){
  const u=new URL(url);if(u.protocol!=='https:'||!/(^|\.)archive\.org$/.test(u.hostname)||u.port||u.username||u.password)throw Error('Redirecionamento externo não autorizado.');
  const r=await fetch(u.href,{redirect:'manual',signal:AbortSignal.timeout(45000),headers:{'Accept-Encoding':'identity',...(range?{Range:range}:{})}});
  if([301,302,303,307,308].includes(r.status)){const loc=r.headers.get('Location');await r.body?.cancel();if(!loc)throw Error('Redirecionamento inválido.');url=new URL(loc,u).href;continue;}
  if(!r.ok)throw Error('Internet Archive: HTTP '+r.status);return r;
 }throw Error('Excesso de redirecionamentos.');
}
function ghHeaders(token){return {Authorization:'Bearer '+token,Accept:'application/vnd.github+json','User-Agent':'pazqueilumina-migracao','X-GitHub-Api-Version':'2022-11-28','Content-Type':'application/json'};}
function b64(bytes){let out='';for(let i=0;i<bytes.length;i+=12288)out+=btoa(String.fromCharCode(...bytes.subarray(i,i+12288)));return out;}
async function blobSha(bytes){const pre=new TextEncoder().encode('blob '+bytes.length+'\0');const d=new crypto.DigestStream('SHA-1');const w=d.getWriter();await w.write(pre);await w.write(bytes);await w.close();return hex(await d.digest);}
async function bounded(r,size){
 if(!r.body)throw Error('Download vazio.');
 const data=new Uint8Array(size),reader=r.body.getReader();let n=0;
 try{while(true){const {done,value}=await reader.read();if(done)break;if(n+value.length>size)throw Error('Download excedeu tamanho declarado.');data.set(value,n);n+=value.length;}if(n!==size)throw Error('Download incompleto.');return data;}catch(e){await reader.cancel().catch(()=>{});throw e;}
}

const PART=8*MiB;
const root=(pid,tipo,f)=>'_migration/'+pid+'/'+tipo+'/'+f.sha+'/';
const partKey=(prefix,i)=>prefix+'part-'+i;
const destination=(pid,tipo,f)=>tipo==='audio'?'https://audio.pazqueilumina.com.br/'+pid.replace(/^PAL-/, 'ARQ-')+'-archive-'+f.sha+'.mp3':'/pdf/'+pid.replace(/^PAL-/, 'ARQ-')+'-archive-'+f.sha.slice(0,12)+'.pdf';
async function metadata(ident,tipo){return arquivo(await (await archiveFetch('https://archive.org/metadata/'+encodeURIComponent(ident))).json(),tipo);}
async function readPart(bucket,prefix,i,size){const o=await bucket.get(partKey(prefix,i));if(!o||o.size!==size)throw Error('Parte '+(i+1)+' ausente ou incompleta.');return bounded(new Response(o.body),size);}
function partSize(f,i){return Math.min(PART,f.size-i*PART);}
async function status(bucket,prefix,f){const list=await bucket.list({prefix:prefix+'part-',limit:100});const parts=list.objects.filter(o=>{const i=Number(o.key.slice((prefix+'part-').length));return Number.isInteger(i)&&i>=0&&i<Math.ceil(f.size/PART)&&o.size===partSize(f,i);}).map(o=>Number(o.key.slice((prefix+'part-').length)));return parts;}
async function verifiedAudio(bucket,key,f,ident){const o=await bucket.head(key);if(!o)return false;if(o.size!==f.size||o.customMetadata?.archiveSha1!==f.sha||o.customMetadata?.archiveItem!==ident)throw Error('MP3 existente não corresponde à origem. Não substituído.');return true;}
async function verifiedPdf(env,branch,path,sha,size){const r=await fetch(REPO+path+'?ref='+encodeURIComponent(branch),{headers:ghHeaders(env.GITHUB_TOKEN),cache:'no-store'});if(r.status===404)return false;if(!r.ok)throw Error('GitHub: HTTP '+r.status);const x=await r.json();if(x.sha!==sha||x.size!==size)throw Error('PDF existente não corresponde à origem. Não substituído.');return true;}
async function finishAudio(bucket,prefix,pid,f,ident){
 const key=pid.replace(/^PAL-/, 'ARQ-')+'-archive-'+f.sha+'.mp3';if(await verifiedAudio(bucket,key,f,ident))return;
 const up=await bucket.createMultipartUpload(key,{httpMetadata:{contentType:'audio/mpeg'},customMetadata:{palestra:pid,ambiente:'main',archiveSha1:f.sha,archiveItem:ident}});
 const digest=new crypto.DigestStream('SHA-1'),writer=digest.getWriter(),parts=[];
 try{
  for(let i=0;i<Math.ceil(f.size/PART);i++){const b=await readPart(bucket,prefix,i,partSize(f,i));await writer.write(b);parts.push(await up.uploadPart(i+1,b));}
  await writer.close();if(hex(await digest.digest)!==f.sha){await bucket.delete(Array.from({length:Math.ceil(f.size/PART)},(_,i)=>partKey(prefix,i)));throw Error('SHA-1 divergente; partes temporárias descartadas para nova tentativa. Origem preservada.');}
  if(!await verifiedAudio(bucket,key,f,ident))await up.complete(parts);else await up.abort();
 }catch(e){await writer.abort().catch(()=>{});await up.abort().catch(()=>{});throw e;}
 if(!await verifiedAudio(bucket,key,f,ident))throw Error('R2 não confirmou arquivo.');
}
async function finishPdf(env,bucket,branch,prefix,pid,f){
 const data=new Uint8Array(f.size);
 for(let i=0;i<Math.ceil(f.size/PART);i++)data.set(await readPart(bucket,prefix,i,partSize(f,i)),i*PART);
 if(hex(await crypto.subtle.digest('SHA-1',data))!==f.sha||String.fromCharCode(...data.subarray(0,5))!=='%PDF-'){await bucket.delete(Array.from({length:Math.ceil(f.size/PART)},(_,i)=>partKey(prefix,i)));throw Error('PDF: SHA-1 ou assinatura inválida. Partes temporárias descartadas.');}
 const path=destination(pid,'pdf',f).slice(1),sha=await blobSha(data);
 if(!await verifiedPdf(env,branch,path,sha,f.size)){
  const w=await fetch(REPO+path,{method:'PUT',headers:ghHeaders(env.GITHUB_TOKEN),body:JSON.stringify({message:'Migrar PDF '+pid,content:b64(data),branch})});
  if(!w.ok&&![409,422].includes(w.status))throw Error('GitHub: envio HTTP '+w.status);
  if(!await verifiedPdf(env,branch,path,sha,f.size))throw Error('PDF não confirmado.');
 }
}
export async function onRequestPost({request,env}){
 if(request.headers.get('Origin')!==new URL(request.url).origin)return json({erro:'Origem não autorizada.'},403);
 try{
  const branch=branchDaRequisicao(request,env);if(branch!=='main'||!env.GITHUB_TOKEN||!env.PALESTRAS_AUDIOS)throw Error('Ambiente ou armazenamento indisponível.');
  if(!(request.headers.get('Content-Type')||'').startsWith('application/json')||Number(request.headers.get('Content-Length')||0)>4096)throw Error('Requisição inválida.');
  const body=await request.text();if(body.length>4096)throw Error('Requisição inválida.');
  const {pid,tipo,esperado,acao,indice}=JSON.parse(body);
  if(!/^PAL-\d{4,}$/.test(pid||'')||pid.length>32||!['audio','pdf'].includes(tipo)||!['tamanho','iniciar','parte','concluir'].includes(acao))throw Error('Seleção inválida.');
  const atual=await lerArquivo(env.GITHUB_TOKEN,branch),row=atual.dados.palestras.find(x=>x.pid===pid);
  if(!row)throw Error('Palestra não localizada.');
  const history=Array.isArray(row.migracoes)?row.migracoes:[],previous=history.find(x=>x.tipo===tipo&&x.origem===esperado&&x.destino===row[tipo]);
  if(previous)return json({ok:true,concluido:true,registro:previous});
  if(row[tipo]!==esperado)throw Error('Vínculo mudou; atualize a lista.');
  const ident=origem(esperado);if(!ident)throw Error('Origem não suportada.');
  if(acao==='tamanho'){const f=await metadata(ident,tipo);return json({ok:true,size:f.size});}
  const bucket=env.PALESTRAS_AUDIOS;
  // Metadados são obtidos no início e mantidos no R2; não confiamos em tamanho ou hash enviados pelo navegador.
  const manifestKey='_migration/'+pid+'/'+tipo+'/manifest.json';
  let f;
  if(acao==='iniciar'){
   f=await metadata(ident,tipo);validarCadastro(structuredClone(atual.dados));
   await bucket.put(manifestKey,JSON.stringify({origem:esperado,f}));
  }else{
   const m=await bucket.get(manifestKey);if(!m)throw Error('Inicie novamente a transferência.');
   const v=await m.json();if(v.origem!==esperado)throw Error('Origem modificada. Inicie novamente.');f=v.f;
  }
  const prefix=root(pid,tipo,f),total=Math.ceil(f.size/PART);
  const key=pid.replace(/^PAL-/, 'ARQ-')+'-archive-'+f.sha+'.mp3';
  const ready=tipo==='audio'&&await verifiedAudio(bucket,key,f,ident);
  if(acao==='iniciar')return json({ok:true,size:f.size,partSize:PART,total,parts:ready?Array.from({length:total},(_,i)=>i):await status(bucket,prefix,f),ready});
  if(acao==='parte'){
   if(!Number.isInteger(indice)||indice<0||indice>=total)throw Error('Parte inválida.');
   if(!ready){
    const size=partSize(f,indice),start=indice*PART,end=start+size-1,k=partKey(prefix,indice);
    const existing=await bucket.head(k);
    if(!existing||existing.size!==size){
     const url='https://archive.org/download/'+encodeURIComponent(ident)+'/'+f.name.split('/').map(encodeURIComponent).join('/');
     const response=await archiveFetch(url,'bytes='+start+'-'+end);
     if(response.status!==206||response.headers.get('Content-Range')!=='bytes '+start+'-'+end+'/'+f.size){await response.body?.cancel();throw Error('Origem não confirmou o intervalo solicitado.');}
     const bytes=await bounded(response,size);
     await bucket.put(k,bytes);
     const saved=await bucket.head(k);if(!saved||saved.size!==size)throw Error('Parte não confirmada no R2.');
    }
   }
   return json({ok:true,bytes:partSize(f,indice)});
  }
  if(!ready&&(await status(bucket,prefix,f)).length!==total)throw Error('Ainda há partes pendentes.');
  if(tipo==='audio')await finishAudio(bucket,prefix,pid,f,ident);else await finishPdf(env,bucket,branch,prefix,pid,f);
  const latest=await lerArquivo(env.GITHUB_TOKEN,branch),target=latest.dados.palestras.find(x=>x.pid===pid);
  if(!target||target[tipo]!==esperado)throw Error('Destino confirmado, mas vínculo mudou; atualize a lista.');
  const destino=destination(pid,tipo,f),registro={tipo,origem:esperado,destino,size:f.size,sha1:f.sha,data:new Date().toISOString()};
  target[tipo]=destino;if(tipo==='audio'){target.audioPlataforma='Cloudflare R2';target.statusAudio='existente';}else target.statusPdf='existente';
  target.migracoes=[...(Array.isArray(target.migracoes)?target.migracoes:[]),registro];
  validarCadastro(structuredClone(latest.dados));await gravarArquivo(env.GITHUB_TOKEN,latest.dados,latest.sha,branch);
  // Cleanup only after durable catalog update; never delete source or final destination.
  await bucket.delete([...Array.from({length:total},(_,i)=>partKey(prefix,i)),manifestKey]).catch(()=>{});
  return json({ok:true,concluido:true,registro});
 }catch(e){return json({erro:e.message},409);}
}
