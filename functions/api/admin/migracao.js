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
async function archiveFetch(url){
 for(let i=0;i<5;i++){
  const u=new URL(url);if(u.protocol!=='https:'||!/(^|\.)archive\.org$/.test(u.hostname)||u.port||u.username||u.password)throw Error('Redirecionamento externo não autorizado.');
  const r=await fetch(u.href,{redirect:'manual',headers:{'Accept-Encoding':'identity'}});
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
async function pdf(env,branch,pid,f,download){
 const data=await bounded(await download(),f.size);
 if(hex(await crypto.subtle.digest('SHA-1',data))!==f.sha||String.fromCharCode(...data.subarray(0,5))!=='%PDF-')throw Error('PDF não corresponde ao SHA-1 ou assinatura esperados.');
 const path='pdf/'+pid+'-archive-'+f.sha.slice(0,12)+'.pdf',sha=await blobSha(data),url=REPO+path,headers=ghHeaders(env.GITHUB_TOKEN);
 const check=async()=>{const r=await fetch(url+'?ref='+encodeURIComponent(branch),{headers,cache:'no-store'});if(r.status===404)return false;if(!r.ok)throw Error('GitHub: consulta HTTP '+r.status);const x=await r.json();if(x.sha!==sha||x.size!==f.size)throw Error('PDF de destino já existe com conteúdo diferente; não substituído.');return true;};
 if(!await check()){
  const w=await fetch(url,{method:'PUT',headers,body:JSON.stringify({message:'Migrar PDF '+pid+' do Internet Archive',content:b64(data),branch})});
  if(!w.ok&&![409,422].includes(w.status))throw Error('GitHub: envio HTTP '+w.status);
  if(!await check())throw Error('PDF não confirmado no GitHub.');
 }
 return '/'+path;
}
async function audio(env,branch,pid,f,ident,download){
 const bucket=env.PALESTRAS_AUDIOS;if(!bucket)throw Error('Binding R2 indisponível.');
 const key=pid+'-archive-'+f.sha+'.mp3';
 const existente=await bucket.head(key);
 if(existente){if(existente.size!==f.size||existente.customMetadata?.archiveSha1!==f.sha||existente.customMetadata?.archiveItem!==ident)throw Error('MP3 de destino já existe sem comprovação da mesma origem; não substituído.');}
 else{
  const r=await download();if(!r.body)throw Error('Download vazio.');
  const up=await bucket.createMultipartUpload(key,{httpMetadata:{contentType:'audio/mpeg'},customMetadata:{palestra:pid,ambiente:branch,archiveSha1:f.sha,archiveItem:ident}});
  const reader=r.body.getReader(),digest=new crypto.DigestStream('SHA-1'),writer=digest.getWriter();let total=0,used=0,buf=new Uint8Array(16*MiB),parts=[];
  try{
   while(true){const {done,value}=await reader.read();if(done)break;total+=value.length;if(total>f.size)throw Error('Download excedeu tamanho declarado.');await writer.write(value);
    for(let offset=0;offset<value.length;){const n=Math.min(buf.length-used,value.length-offset);buf.set(value.subarray(offset,offset+n),used);used+=n;offset+=n;if(used===buf.length){parts.push(await up.uploadPart(parts.length+1,buf));used=0;}}
   }
   if(used)parts.push(await up.uploadPart(parts.length+1,buf.subarray(0,used)));
   await writer.close();if(total!==f.size||hex(await digest.digest)!==f.sha)throw Error('MP3 não corresponde ao tamanho ou SHA-1 de origem.');
   if(await bucket.head(key))throw Error('Destino criado por outra operação; tente novamente.');
   await up.complete(parts);
  }catch(e){await reader.cancel().catch(()=>{});await writer.abort().catch(()=>{});await up.abort().catch(()=>{});throw e;}
 }
 const obj=await bucket.head(key);if(!obj||obj.size!==f.size||obj.customMetadata?.archiveSha1!==f.sha)throw Error('MP3 não confirmado no R2.');
 return 'https://audio.pazqueilumina.com.br/'+key;
}
export async function onRequestPost({request,env}){
 if(request.headers.get('Origin')!==new URL(request.url).origin)return json({erro:'Origem não autorizada.'},403);
 if(!env.GITHUB_TOKEN)return json({erro:'Token indisponível.'},503);
 try{
  const branch=branchDaRequisicao(request,env);if(branch!=='main')throw Error('Migração disponível somente no ambiente principal.');
  if(!(request.headers.get('Content-Type')||'').startsWith('application/json')||Number(request.headers.get('Content-Length')||0)>2048)throw Error('Requisição inválida.');
  const body=await request.text();if(body.length>2048)throw Error('Requisição inválida.');
  const {pid,tipo,simular,esperado}=JSON.parse(body);if(!/^PAL-\d{4,}$/.test(pid||'')||pid.length>32||!['audio','pdf'].includes(tipo)||typeof simular!=='boolean')throw Error('Seleção inválida.');
  const atual=await lerArquivo(env.GITHUB_TOKEN,branch),p=atual.dados.palestras.find(x=>x.pid===pid);
  if(!p||p[tipo]!==esperado)throw Error('O vínculo mudou. Atualize a lista antes de continuar.');
  const ident=origem(p[tipo]);if(!ident)throw Error('Origem não suportada; somente itens do Internet Archive.');
  const meta=await (await archiveFetch('https://archive.org/metadata/'+encodeURIComponent(ident))).json(),f=arquivo(meta,tipo);
  validarCadastro(structuredClone(atual.dados));
  if(tipo==='audio'&&!env.PALESTRAS_AUDIOS)throw Error('Binding R2 indisponível.');
  if(simular)return json({ok:true,...f});
  const download=()=>archiveFetch('https://archive.org/download/'+encodeURIComponent(ident)+'/'+f.name.split('/').map(encodeURIComponent).join('/'));
  const destino=tipo==='audio'?await audio(env,branch,pid,f,ident,download):await pdf(env,branch,pid,f,download);
  const latest=await lerArquivo(env.GITHUB_TOKEN,branch),row=latest.dados.palestras.find(x=>x.pid===pid);
  if(!row||row[tipo]!==esperado)throw Error('Arquivo transferido, mas vínculo mudou durante a operação. Confira antes de tentar novamente.');
  row[tipo]=destino;if(tipo==='audio'){row.audioPlataforma='Cloudflare R2';row.statusAudio='existente';}else{row.statusPdf='existente';}
  validarCadastro(structuredClone(latest.dados));
  const result=await gravarArquivo(env.GITHUB_TOKEN,latest.dados,latest.sha,branch);
  return json({ok:true,destino,size:f.size,commit:result.commit});
 }catch(e){return json({erro:e.message},409);}
}
