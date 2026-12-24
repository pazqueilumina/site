import { branchDaRequisicao } from '../../../server_lib/branch.js';
import { lerArquivo, gravarArquivo } from '../../../server_lib/palestras.js';

// Upload em partes de 8 MiB: cada requisição fica bem abaixo do limite de corpo
// de uma Cloudflare Pages Function, inclusive no plano gratuito.
const TAMANHO_PARTE = 8 * 1024 * 1024;
const MAX_ARQUIVO = 300 * 1024 * 1024;
const MAX_PARTES = Math.ceil(MAX_ARQUIVO / TAMANHO_PARTE);
const URL_PUBLICA = 'https://audio.pazqueilumina.com.br/';

function json(obj, status = 200) {
  return new Response(JSON.stringify(obj), {
    status,
    headers: {
      'Content-Type': 'application/json; charset=utf-8',
      'Cache-Control': 'no-store',
      'X-Content-Type-Options': 'nosniff',
    },
  });
}

function ambiente(request, env) {
  // Falha de forma fechada se o host/branch não estiver autorizado.
  return branchDaRequisicao(request, env);
}

function chave(pid, branch) {
  // A prévia NUNCA grava na raiz do bucket, usada para os áudios definitivos.
  return `${branch === 'teste-admin' ? 'teste-admin/' : ''}${pid.replace(/^PAL-/, "ARQ-")}.mp3`;
}

function validoPid(pid) {
  return typeof pid === 'string' && /^PAL-\d{4,}$/.test(pid) && pid.length <= 32;
}

function validoUploadId(id) {
  return typeof id === 'string' && id.length > 4 && id.length <= 1024 && !/[\x00-\x20\x7f]/.test(id);
}

function checarOrigem(request) {
  return request.headers.get('Origin') === new URL(request.url).origin;
}

function bucket(env) {
  const r2 = env.PALESTRAS_AUDIOS;
  if (!r2 || typeof r2.createMultipartUpload !== 'function' || typeof r2.resumeMultipartUpload !== 'function') {
    throw new Error('Binding PALESTRAS_AUDIOS não configurado no Cloudflare Pages.');
  }
  return r2;
}

async function lerJson(request) {
  if (!(request.headers.get('Content-Type') || '').toLowerCase().startsWith('application/json')) {
    throw new Error('Envie JSON.');
  }
  if (Number(request.headers.get('Content-Length') || 0) > 16384) {
    throw new Error('Requisição muito grande.');
  }
  const body = await request.text();
  if (body.length > 16384) throw new Error('Requisição muito grande.');
  try { return JSON.parse(body); } catch { throw new Error('JSON inválido.'); }
}

function validarPartes(partes, tamanho) {
  if (!Array.isArray(partes) || partes.length !== Math.ceil(tamanho / TAMANHO_PARTE) || partes.length > MAX_PARTES) {
    throw new Error('Quantidade de partes inválida.');
  }
  return partes.map((p, i) => {
    if (!p || p.partNumber !== i + 1 || typeof p.etag !== 'string' ||
        p.etag.length > 256 || /[\x00-\x20\x7f]/.test(p.etag)) {
      throw new Error('Lista de partes inválida.');
    }
    return { partNumber: p.partNumber, etag: p.etag };
  });
}


function chaveVinculo(p) {
  try { const u=new URL(p.audio); return u.origin===new URL(URL_PUBLICA).origin?decodeURIComponent(u.pathname.slice(1)):''; } catch { return ''; }
}
async function verificarCopia(r2, origem, destino, a, b) {
  if(!a||!b||a.size!==b.size||!a.size)throw new Error('Tamanho da cópia não confere.');
  // Compare the actual bytes in bounded chunks, including multipart objects.
  for(let offset=0;offset<a.size;offset+=TAMANHO_PARTE){
    const length=Math.min(TAMANHO_PARTE,a.size-offset);
    const [x,y]=await Promise.all([r2.get(origem,{range:{offset,length},onlyIf:{etagMatches:a.etag}}),r2.get(destino,{range:{offset,length},onlyIf:{etagMatches:b.etag}})]);
    if(!x?.body||!y?.body)throw new Error('Objeto mudou durante a verificação.');
    const [u,v]=await Promise.all([x.arrayBuffer(),y.arrayBuffer()]);
    const [hu,hv]=await Promise.all([crypto.subtle.digest('SHA-256',u),crypto.subtle.digest('SHA-256',v)]);
    if(u.byteLength!==length||v.byteLength!==length||new Uint8Array(hu).some((n,i)=>n!==new Uint8Array(hv)[i]))throw new Error('Conteúdo da cópia diverge.');
  }
}
async function migrarVinculo(r2,env,branch,pid) {
  const prefix=branch==='teste-admin'?'teste-admin/':'';
  const atual=await lerArquivo(env.GITHUB_TOKEN,branch);
  const p=atual.dados.palestras.find(x=>x.pid===pid);
  if(!p)throw new Error('Palestra não encontrada.');
  const origem=chaveVinculo(p);
  if(origem.startsWith(prefix)&&/^ARQ-\d{4,}(?:-archive-[a-f0-9]{40})?\.mp3$/.test(origem.slice(prefix.length)))return {ok:true,ignorado:true};
  const id=origem.startsWith(prefix)&&/^PAL-(\d{4,})(?:-archive-[a-f0-9]{40})?\.mp3$/.exec(origem.slice(prefix.length));
  if(!id)throw new Error('Vínculo legado não elegível.');
  if(['PAL-0097','PAL-0098'].includes(pid)){
    const par=atual.dados.palestras.find(x=>x.pid===(pid==='PAL-0097'?'PAL-0098':'PAL-0097'));
    const [a,b]=await Promise.all([r2.head(origem),par&&chaveVinculo(par)?r2.head(chaveVinculo(par)):null]);
    throw new Error('Áudios 0097 e 0098 requerem verificação da procedência antes da migração. '+(!a||!b?'Um objeto está ausente.':a.etag===b.etag?'ETags físicos iguais; provável duplicidade.':'ETags físicos distintos; conteúdo ainda não confirmado.'));
  }
  const destino=prefix+'ARQ-'+id[1]+'.mp3';
  if(atual.dados.palestras.some(x=>x!==p&&[origem,destino].includes(chaveVinculo(x))))throw new Error('Vínculo compartilhado ou destino ocupado.');
  const lock='migracao-arq/'+branch+'/'+destino.replaceAll('/','_')+'.lock';
  const l=await r2.put(lock,pid,{onlyIf:{etagDoesNotMatch:'*'}});
  if(!l)throw new Error('Migração concorrente.');
  try {
    const a=await r2.head(origem);
    if(!a||!a.size)throw new Error('Original não encontrado.');
    let b=await r2.head(destino);
    if(!b){
      const o=await r2.get(origem,{onlyIf:{etagMatches:a.etag}});
      if(!o?.body)throw new Error('Original alterado.');
      const fluxo=new FixedLengthStream(o.size);
      const envio=o.body.pipeTo(fluxo.writable);
      [b]=await Promise.all([r2.put(destino,fluxo.readable,{onlyIf:{etagDoesNotMatch:'*'},httpMetadata:o.httpMetadata,customMetadata:{...o.customMetadata,origemLegada:origem,palestra:pid}}),envio]);
      if(!b)throw new Error('Destino criado simultaneamente.');
    }
    await verificarCopia(r2,origem,destino,a,b);
    const recente=await lerArquivo(env.GITHUB_TOKEN,branch);
    const q=recente.dados.palestras.find(x=>x.pid===pid);
    if(!q||chaveVinculo(q)!==origem||recente.dados.palestras.some(x=>x!==q&&[origem,destino].includes(chaveVinculo(x))))throw new Error('Cadastro mudou; original e cópia preservados.');
    q.audioLegado=origem;
    q.audio=URL_PUBLICA+destino+'?v='+encodeURIComponent(b.etag);
    const resultado=await gravarArquivo(env.GITHUB_TOKEN,recente.dados,recente.sha,branch);
    return {ok:true,commit:resultado.commit,url:q.audio};
  } finally {await r2.delete(lock).catch(()=>{});}
}

export async function onRequestGet({ request, env }) {
  try {
    const branch = ambiente(request, env);
    bucket(env);
    return json({ ativo: true, ambiente: branch, tamanhoParte: TAMANHO_PARTE, tamanhoMaximo: MAX_ARQUIVO });
  } catch (e) {
    return json({ ativo: false, aviso: e.message });
  }
}

export async function onRequestPost({ request, env }) {
  if (!checarOrigem(request)) return json({ erro: 'Origem não autorizada.' }, 403);
  let branch, r2, payload;
  try { branch = ambiente(request, env); r2 = bucket(env); payload = await lerJson(request); }
  catch (e) { return json({ erro: e.message }, 400); }
  const { acao, pid, uploadId } = payload || {};
  if (acao === 'migrar-arq') {
    if(!validoPid(pid)||payload.confirmar!==true||!env.GITHUB_TOKEN)return json({erro:'ID ou confirmação inválida.'},400);
    try{return json(await migrarVinculo(r2,env,branch,pid));}catch(e){return json({erro:e.message},409);}
  }
  if (acao === 'listar-orfaos' || acao === 'excluir-orfaos') {
    if (!env.GITHUB_TOKEN) return json({ erro: 'Token do GitHub não configurado.' }, 503);
    try {
      const atual = await lerArquivo(env.GITHUB_TOKEN, branch);
      const vinculados = new Set(atual.dados.palestras.map(p => {
        try { const u = new URL(p.audio); return u.origin === new URL(URL_PUBLICA).origin ? decodeURIComponent(u.pathname.slice(1)) : ''; } catch { return ''; }
      }));
      const prefix = branch === 'teste-admin' ? 'teste-admin/' : '';
      const elegivel = o => o && /^ARQ-\d{4,}(?:-archive-[a-f0-9]{40})?\.mp3$/.test(o.key.slice(prefix.length)) && o.key.startsWith(prefix) && !vinculados.has(o.key) && Date.now() - new Date(o.uploaded).getTime() > 86400000;
      if (acao === 'listar-orfaos') {
        const arquivos = []; let cursor;
        do {
          const pagina = await r2.list({ prefix: prefix + 'ARQ-', cursor });
          for (const o of pagina.objects) if (elegivel(o)) arquivos.push({key:o.key, tamanho:o.size, etag:o.etag});
          cursor = pagina.truncated ? pagina.cursor : undefined;
        } while (cursor);
        const protegidos=[];cursor=undefined;
        do {const pagina=await r2.list({prefix:prefix+'PAL-',cursor});for(const o of pagina.objects)if(/^PAL-\d{4,}(?:-archive-[a-f0-9]{40})?\.mp3$/.test(o.key.slice(prefix.length))&&!vinculados.has(o.key))protegidos.push({key:o.key,tamanho:o.size});cursor=pagina.truncated?pagina.cursor:undefined;}while(cursor);
        return json({ok:true, arquivos, protegidos});
      }
      if (!Array.isArray(payload.arquivos) || payload.arquivos.length > 100) return json({erro:'Seleção inválida (máximo 100 arquivos).'},400);
      const excluidos = [], ignorados = [];
      for (const item of payload.arquivos) {
        if (!item || typeof item.key !== 'string' || !item.key.startsWith(prefix+'ARQ-') || !/^ARQ-\d{4,}(?:-archive-[a-f0-9]{40})?\.mp3$/.test(item.key.slice(prefix.length))) continue;
        const o = await r2.head(item.key);
        const recente = await lerArquivo(env.GITHUB_TOKEN, branch);
        if (!elegivel(o) || o.etag !== item.etag || recente.dados.palestras.some(p => {try {const u=new URL(p.audio);return u.origin===new URL(URL_PUBLICA).origin && decodeURIComponent(u.pathname.slice(1))===item.key;}catch{return false;}})) { ignorados.push(item.key); continue; }
        await r2.delete(item.key); excluidos.push(item.key);
      }
      return json({ok:true, excluidos, ignorados});
    } catch(e) { return json({erro:e.message},502); }
  }
  if (!validoPid(pid)) return json({ erro: 'ID da palestra inválido.' }, 400);
  const key = chave(pid, branch);

  if (acao === 'corrigir-troca') {
    const outro = payload.outro;
    if (!validoPid(outro) || outro === pid || payload.confirmar !== true || !env.GITHUB_TOKEN) return json({erro:'Confirmação ou IDs inválidos.'},400);
    let k1 = key, k2 = chave(outro,branch);
    const chaveAudio = p => {try {const u=new URL(p.audio);return u.origin===new URL(URL_PUBLICA).origin?decodeURIComponent(u.pathname.slice(1)):'';}catch{return '';}};
    const lock = 'trocas-mp3/'+branch+'/'+[pid,outro].sort().join('-')+'/lock';
    let bloqueado=false, alterou=false, gravou=false;
    const pasta=lock.slice(0,-4)+crypto.randomUUID()+'/';
    const b1=pasta+pid+'.mp3', b2=pasta+outro+'.mp3';
    async function copiar(origem,destino,etag,condicao,novoPid){
      const o=await r2.get(origem,{onlyIf:{etagMatches:etag}});
      if(!o?.body)throw new Error('Arquivo de origem alterado: '+origem);
      const meta={...o.customMetadata};if(novoPid)meta.palestra=novoPid;
      const fluxo=new FixedLengthStream(o.size);
      const envio=o.body.pipeTo(fluxo.writable);
      const [salvo]=await Promise.all([r2.put(destino,fluxo.readable,{httpMetadata:o.httpMetadata,customMetadata:meta,...(condicao?{onlyIf:condicao}:{})}),envio]);
      if(!salvo||salvo.size!==o.size)throw new Error('Cópia não confirmada: '+destino);
      return salvo;
    }
    let original1,original2,backup1,backup2,novo1,novo2;
    try{
      const l=await r2.put(lock,pasta,{onlyIf:{etagDoesNotMatch:'*'}});
      if(!l)return json({erro:'Já existe uma troca em andamento ou pendente de recuperação.'},409);
      bloqueado=true;
      const atual=await lerArquivo(env.GITHUB_TOKEN,branch);
      const p=atual.dados.palestras.find(p=>p.pid===pid),q=atual.dados.palestras.find(p=>p.pid===outro);
      const legacyPrefix=branch==='teste-admin'?'teste-admin/':'';
      if(p&&q&&chaveAudio(p)===legacyPrefix+outro+'.mp3'&&chaveAudio(q)===legacyPrefix+pid+'.mp3'){k1=legacyPrefix+pid+'.mp3';k2=legacyPrefix+outro+'.mp3';}
      if(!p||!q||chaveAudio(p)!==k2||chaveAudio(q)!==k1||atual.dados.palestras.some(x=>x!==p&&x!==q&&[k1,k2].includes(chaveAudio(x))))throw new Error('A troca exige dois vínculos invertidos e exclusivos.');
      original1=await r2.head(k1);original2=await r2.head(k2);
      if(!original1||!original2)throw new Error('Um dos MP3 não existe.');
      backup1=await copiar(k1,b1,original1.etag);backup2=await copiar(k2,b2,original2.etag);
      await verificarCopia(r2,k1,b1,original1,backup1);await verificarCopia(r2,k2,b2,original2,backup2);
      novo1=await copiar(b2,k1,backup2.etag,{etagMatches:original1.etag},pid);alterou=true;
      novo2=await copiar(b1,k2,backup1.etag,{etagMatches:original2.etag},outro);
      await verificarCopia(r2,b2,k1,backup2,novo1);await verificarCopia(r2,b1,k2,backup1,novo2);
      p.audio=URL_PUBLICA+k1+'?v='+encodeURIComponent(novo1.etag);
      q.audio=URL_PUBLICA+k2+'?v='+encodeURIComponent(novo2.etag);
      const resultado=await gravarArquivo(env.GITHUB_TOKEN,atual.dados,atual.sha,branch);gravou=true;
      await r2.delete(lock);bloqueado=false;
      return json({ok:true,commit:resultado.commit,backup:pasta});
    }catch(e){
      if(alterou&&!gravou){
        // Não restaurar automaticamente: um commit pode ter sido aceito mesmo se a resposta falhou.
        return json({erro:'Troca interrompida. Não repita a operação. Cópias preservadas em '+pasta+'. '+e.message},502);
      }
      if(bloqueado&&!alterou)await r2.delete(lock).catch(()=>{});
      return json({erro:e.message},502);
    }
  }

  if (acao === 'localizar') {
    if (!env.GITHUB_TOKEN) return json({erro:'Token do GitHub não configurado.'},503);
    try {
      const atual = await lerArquivo(env.GITHUB_TOKEN, branch);
      if (!atual.dados.palestras.some(p => p.pid === pid)) return json({erro:'Salve primeiro a palestra.'},409);
      const p=atual.dados.palestras.find(p=>p.pid===pid);
      const atualKey=chaveVinculo(p);const prefix=branch==='teste-admin'?'teste-admin/':'';
      let localizado=atualKey.startsWith(prefix)&&/^(PAL|ARQ)-\d{4,}(?:-archive-[a-f0-9]{40})?\.mp3$/.test(atualKey.slice(prefix.length))?atualKey:key;
      let objeto=await r2.head(localizado);
      if(!objeto&&localizado===key){localizado=prefix+pid+'.mp3';objeto=await r2.head(localizado);}
      if (!objeto) return json({ok:true,encontrado:false});
      const vinculados = atual.dados.palestras.filter(p => {
        try { const u = new URL(p.audio); return u.origin === new URL(URL_PUBLICA).origin && decodeURIComponent(u.pathname.slice(1)) === localizado; } catch { return false; }
      }).map(p => ({pid:p.pid,titulo:p.titulo}));
      return json({ok:true,encontrado:true,url:URL_PUBLICA+localizado+'?v='+encodeURIComponent(objeto.etag),tamanho:objeto.size,vinculados});
    } catch(e) { return json({erro:e.message},502); }
  }

  if (acao === 'iniciar') {
    const { nome, tamanho } = payload;
    if (typeof nome !== 'string' || nome.length > 255 || !/\.mp3$/i.test(nome) ||
        !Number.isSafeInteger(tamanho) || tamanho < 1 || tamanho > MAX_ARQUIVO) {
      return json({ erro: 'Arquivo inválido. Aceitamos MP3 de até 300 MB.' }, 400);
    }
    if (!env.GITHUB_TOKEN) return json({ erro: 'Token do GitHub não configurado.' }, 503);
    try {
      // Impede uploads para IDs ainda não publicados ou inventados.
      const atual = await lerArquivo(env.GITHUB_TOKEN, branch);
      if (!atual.dados.palestras.some(p => p.pid === pid)) {
        return json({ erro: 'Publique primeiro o cadastro desta palestra na branch de testes.' }, 409);
      }
      const anterior = await r2.head(key);
      if (anterior && payload.substituir !== true) return json({ erro: `O arquivo ${key} já existe. Confirme a substituição.` }, 409);
      if (atual.dados.palestras.some(p => p.pid !== pid && chaveVinculo(p) === key)) return json({ erro: 'MP3 compartilhado com outra palestra. Substituição bloqueada.' }, 409);
      const up = await r2.createMultipartUpload(key, {
        httpMetadata: { contentType: 'audio/mpeg' },
        customMetadata: { palestra: pid, ambiente: branch },
      });
      return json({ ok: true, uploadId: up.uploadId, tamanhoParte: TAMANHO_PARTE, partes: Math.ceil(tamanho / TAMANHO_PARTE), etagAnterior: anterior?.etag || null });
    } catch (e) {
      return json({ erro: 'Não foi possível iniciar o envio: ' + e.message }, 502);
    }
  }

  if (!validoUploadId(uploadId)) return json({ erro: 'Identificador de envio inválido.' }, 400);
  const up = r2.resumeMultipartUpload(key, uploadId);
  if (acao === 'cancelar') {
    try { await up.abort(); return json({ ok: true }); }
    catch (e) { return json({ erro: 'Falha ao cancelar envio: ' + e.message }, 502); }
  }
  if (acao === 'concluir') {
    const tamanho = payload.tamanho;
    if (!Number.isSafeInteger(tamanho) || tamanho < 1 || tamanho > MAX_ARQUIVO) {
      return json({ erro: 'Tamanho total inválido.' }, 400);
    }
    let partes;
    try { partes = validarPartes(payload.partes, tamanho); }
    catch (e) { return json({ erro: e.message }, 400); }
    try {
      // Não substituir um arquivo preexistente, inclusive após o início do upload.
      const anterior = await r2.head(key);
      if (anterior && (payload.substituir !== true || anterior.etag !== payload.etagAnterior)) return json({ erro: 'O MP3 existente mudou durante o envio. Tente novamente.' }, 409);
      {
        const atual = await lerArquivo(env.GITHUB_TOKEN, branch);
        if (atual.dados.palestras.some(p => p.pid !== pid && chaveVinculo(p) === key)) return json({ erro: 'MP3 compartilhado. Substituição bloqueada.' }, 409);
      }
      await up.complete(partes);
      const objeto = await r2.head(key);
      if (!objeto || objeto.size !== tamanho) {
        // Não excluir automaticamente: uma falha de verificação requer inspeção manual.
        return json({ erro: 'Envio finalizado, mas tamanho não confirmado. Confira o arquivo no R2.' }, 502);
      }
      return json({ ok: true, pid, url: URL_PUBLICA + key + '?v=' + encodeURIComponent(objeto.etag), tamanho: objeto.size });
    } catch (e) { return json({ erro: 'Não foi possível concluir o MP3: ' + e.message }, 502); }
  }
  return json({ erro: 'Ação desconhecida.' }, 400);
}

export async function onRequestPut({ request, env }) {
  if (!checarOrigem(request)) return json({ erro: 'Origem não autorizada.' }, 403);
  let branch, r2;
  try { branch = ambiente(request, env); r2 = bucket(env); }
  catch (e) { return json({ erro: e.message }, 503); }
  const params = new URL(request.url).searchParams;
  const pid = params.get('pid'), uploadId = params.get('uploadId');
  const numero = Number(params.get('parte'));
  if (!validoPid(pid) || !validoUploadId(uploadId) || !Number.isInteger(numero) || numero < 1 || numero > MAX_PARTES) {
    return json({ erro: 'Parâmetros do envio inválidos.' }, 400);
  }
  if (!(request.headers.get('Content-Type') || '').toLowerCase().startsWith('application/octet-stream')) {
    return json({ erro: 'Formato da parte inválido.' }, 415);
  }
  const declarado = Number(request.headers.get('Content-Length') || 0);
  if (declarado > TAMANHO_PARTE) return json({ erro: 'Parte excede 8 MiB.' }, 413);
  try {
    const bytes = await request.arrayBuffer();
    if (bytes.byteLength < 1 || bytes.byteLength > TAMANHO_PARTE) return json({ erro: 'Tamanho da parte inválido.' }, 413);
    const up = r2.resumeMultipartUpload(chave(pid, branch), uploadId);
    const part = await up.uploadPart(numero, bytes);
    return json({ ok: true, numero: part.partNumber, etag: part.etag });
  } catch (e) { return json({ erro: 'Falha ao enviar parte: ' + e.message }, 502); }
}
