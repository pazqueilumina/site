import { branchDaRequisicao } from '../../../server_lib/branch.js';
import { lerArquivo, gravarArquivo, validarCadastro } from '../../../server_lib/palestras.js';
import { registrarPublicacoesPalestras } from '../../../server_lib/publicacoes.js';
async function duracoesYoutube(ids,key){
 const result={};if(!ids.length)return result;if(!key)throw new Error('YOUTUBE_API_KEY não está disponível no ambiente de produção.');
 for(let i=0;i<ids.length;i+=50){
  const url=new URL('https://www.googleapis.com/youtube/v3/videos');
  url.search=new URLSearchParams({part:'contentDetails',id:ids.slice(i,i+50).join(','),key});
  try{const r=await fetch(url,{signal:AbortSignal.timeout(5000)});if(!r.ok)throw new Error('YouTube Data API respondeu HTTP '+r.status+'. Verifique a ativação e as restrições da chave.');
   const data=await r.json();for(const item of data.items||[]){
    const m=/^P(?:(\d+)D)?(?:T(?:(\d+)H)?(?:(\d+)M)?(?:(\d+)S)?)?$/.exec(item.contentDetails?.duration||'');
    if(!m)continue;const s=(Number(m[1]||0)*24+Number(m[2]||0))*3600+Number(m[3]||0)*60+Number(m[4]||0);
    if(s>0)result[item.id]=[Math.floor(s/3600),Math.floor(s%3600/60),s%60].map(n=>String(n).padStart(2,'0')).join(':');
   }
  }catch(e){throw new Error(e.message==='The operation was aborted.'?'Tempo limite da consulta YouTube excedido.':e.message);}
 }
 return result;
}
function resp(obj,status=200){return new Response(JSON.stringify(obj),{status,headers:{'Content-Type':'application/json; charset=utf-8','Cache-Control':'no-store','X-Content-Type-Options':'nosniff'}});}
export async function onRequestGet({request,env}){
 if(!env.GITHUB_TOKEN)return resp({erro:'Token do GitHub não configurado.'},503);
 const commit=new URL(request.url).searchParams.get('deploy');
 if(commit!==null){
  if(!/^[a-f0-9]{40}$/.test(commit))return resp({erro:'Commit inválido.'},400);
  try{const r=await fetch('https://api.github.com/repos/pazqueilumina/site/commits/'+commit+'/check-runs',{headers:{Authorization:'Bearer '+env.GITHUB_TOKEN,Accept:'application/vnd.github+json','User-Agent':'palestras-admin'},cache:'no-store'});if(!r.ok)return resp({erro:'Consulta de deploy indisponível.'},502);const o=await r.json();const check=o.check_runs?.find(c=>c.name==='Cloudflare Pages');return resp({status:!check||check.status!=='completed'?'pending':check.conclusion==='success'?'success':'failure'});}catch{return resp({erro:'Consulta de deploy indisponível.'},502);}
 }
 try{return resp(await lerArquivo(env.GITHUB_TOKEN,branchDaRequisicao(request,env)));}catch(e){return resp({erro:e.message},502);}
}
export async function onRequestPut({request,env}){
 if(!env.GITHUB_TOKEN)return resp({erro:'Token do GitHub não configurado.'},503);
 if(request.headers.get('Origin')!==new URL(request.url).origin)return resp({erro:'Origem não autorizada.'},403);
 if(!(request.headers.get('Content-Type')||'').toLowerCase().startsWith('application/json'))return resp({erro:'Envie JSON.'},415);
 if(Number(request.headers.get('Content-Length')||0)>1500000)return resp({erro:'Cadastro muito grande.'},413);
 let payload;try{const body=await request.text();if(body.length>1500000)throw new Error('Cadastro muito grande.');payload=JSON.parse(body);}catch(e){return resp({erro:e.message||'JSON inválido.'},400);}
 if(!/^[a-f0-9]{40}$/.test(payload?.sha||''))return resp({erro:'Versão inválida.'},400);
 try{validarCadastro(payload.dados);}catch(e){return resp({erro:e.message},400);}
 try{const atual=await lerArquivo(env.GITHUB_TOKEN,branchDaRequisicao(request,env));if(atual.sha!==payload.sha)return resp({erro:'Cadastro alterado por outra operação. Recarregue.'},409);
 const anteriores=new Map(atual.dados.palestras.map(p=>[p.pid,p]));
 const maior=Math.max(0,Number(atual.dados.maiorIdPalestra)||0,...atual.dados.palestras.map(p=>Number(p.pid.slice(4))));
 for(const p of payload.dados.palestras)if(!anteriores.has(p.pid)&&Number(p.pid.slice(4))<=maior)return resp({erro:'ID anteriormente utilizado: '+p.pid+'. Recarregue o cadastro.'},409);
 payload.dados.maiorIdPalestra=Math.max(maior,...payload.dados.palestras.map(p=>Number(p.pid.slice(4))));
 for(const p of payload.dados.palestras){const anterior=anteriores.get(p.pid);if(!p.data&&(!anterior||anterior.data))return resp({erro:'Data da apresentação obrigatória em '+p.pid},400);}
 const consultar=payload.dados.palestras.filter(p=>p.youtubeId&&(!p.duracao||anteriores.get(p.pid)?.youtubeId!==p.youtubeId));
 let duracoes={};let avisoDuracoes='';try{duracoes=await duracoesYoutube([...new Set(consultar.map(p=>p.youtubeId))],env.YOUTUBE_API_KEY);}catch(e){avisoDuracoes=e.message;if(payload.sincronizarDuracoes===true)return resp({erro:avisoDuracoes},502);}
 for(const p of consultar)if(duracoes[p.youtubeId])p.duracao=duracoes[p.youtubeId];
 if(payload.sincronizarDuracoes===true&&JSON.stringify(payload.dados.palestras)===JSON.stringify(atual.dados.palestras))return resp({ok:true,sha:atual.sha,dados:atual.dados,avisoDuracoes:'Nenhuma duração retornada pela API para os vídeos pendentes.'});
 registrarPublicacoesPalestras(payload.dados,atual.dados);
 validarCadastro(payload.dados);
 const resultado=await gravarArquivo(env.GITHUB_TOKEN,payload.dados,atual.sha,branchDaRequisicao(request,env));return resp({ok:true,...resultado,dados:payload.dados,avisoDuracoes,aviso:'Cadastro enviado ao GitHub. Aguarde o deploy do Cloudflare.'});
 }catch(e){return resp({erro:e.message},e.message.startsWith('CONFLITO:')?409:502);}
}
