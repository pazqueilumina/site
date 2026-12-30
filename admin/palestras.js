'use strict';
const $ = id => document.getElementById(id);
const state={dados:{versao:1,palestras:[]},sha:null,baseDados:null,selecionado:null,aba:'nova',dirty:false,formDirty:false,ordemDesc:false,publicados:new Set(),r2Ativo:false,r2Erro:'Verificando integração com o R2…',r2Uploading:false,pdfUploading:false,tituloEditado:false,autoSaving:false,statusSaving:false,agenda:[],agendaDisponivel:false};
let monitorPublicacao=0,ultimoCommit='';

let sessaoBloqueada=false, importacaoPendente=false;
async function verificarSessaoAdmin(){
 try{
  const r=await fetch('/api/admin/session-check',{credentials:'same-origin',cache:'no-store',redirect:'manual'});
  if(r.type==='opaqueredirect'||r.status===401||r.status===403)return 'login';
  if(!r.ok)return 'indisponivel';
  const o=await r.json().catch(()=>null);
  return o?.sessaoAtiva===true?'ativa':'indisponivel';
 }catch{return 'indisponivel';}
}
function avisarSessaoAdmin(resultado){
 sessaoBloqueada=resultado==='login';
 $('avisoSessaoAdmin').hidden=false;
 $('textoSessaoAdmin').textContent=sessaoBloqueada
  ?'Sua sessão expirou ou não está autorizada. Renove a autenticação em outra aba. Mantenha esta página aberta para preservar os dados e arquivos selecionados.'
  :'Não foi possível confirmar sua sessão. Verifique a conexão ou renove a autenticação em outra aba. Mantenha esta página aberta.';
}
async function exigirSessaoAdmin(){
 const resultado=await verificarSessaoAdmin();
 if(resultado==='ativa'){sessaoBloqueada=false;$('avisoSessaoAdmin').hidden=true;return;}
 avisarSessaoAdmin(resultado);
 throw new Error(resultado==='login'?'Sessão expirada ou não autorizada. Use “Renovar sessão”.':'Não foi possível verificar a sessão. Confira a conexão e tente novamente.');
}
async function fetchAdminP(url,options={}){
 let r;
 try{r=await fetch(url,{...options,redirect:'manual'});}
 catch(e){
  const resultado=await verificarSessaoAdmin();
  if(resultado!=='ativa')avisarSessaoAdmin(resultado);
  throw new Error(resultado==='login'?'Sessão expirada ou não autorizada. Use “Renovar sessão”.':'Falha de comunicação. Confira se a operação foi concluída antes de reenviar.');
 }
 if(r.type==='opaqueredirect'||r.status===401){
  avisarSessaoAdmin('login');
  throw new Error('Sessão expirada ou não autorizada. Use “Renovar sessão”.');
 }
 if(r.status===403){
  const resultado=await verificarSessaoAdmin();
  if(resultado==='login'){avisarSessaoAdmin(resultado);throw new Error('Sessão expirada ou não autorizada. Use “Renovar sessão”.');}
 }
 return r;
}
async function confirmarRenovacaoAdmin(){
 const botao=$('confirmarSessaoAdmin');botao.disabled=true;
 try{
  await exigirSessaoAdmin();
  await consultarR2();
  msg('Sessão validada. Seus dados e arquivos selecionados foram mantidos. Confira o estado dos envios anteriores e tente novamente apenas o que estiver pendente.','sucesso');
 }catch(e){msg(e.message,'alerta');}
 finally{botao.disabled=false;}
}
$('confirmarSessaoAdmin').addEventListener('click',confirmarRenovacaoAdmin);

function statusPublicacao(texto,tipo=''){
 const painel=$('statusPublicacaoP');painel.hidden=false;painel.className='mensagem'+(tipo?' '+tipo:'');painel.textContent=texto;
}
async function acompanharPublicacao(commit){
 const monitor=++monitorPublicacao;
 if(!commit){statusPublicacao('Gravado no GitHub; status da publicação indisponível.','alerta');return;}
 statusPublicacao('Publicação no site em andamento — você pode continuar trabalhando.');
 for(let i=0;i<60;i++){
  if(monitor!==monitorPublicacao)return;
  try{
   const r=await fetch('/api/admin/palestras?deploy='+encodeURIComponent(commit),{credentials:'same-origin',cache:'no-store',redirect:'manual'});
   const o=await r.json();
   if(monitor!==monitorPublicacao)return;
   if(r.ok&&o.status==='success'){statusPublicacao('Publicação no site concluída.','sucesso');return;}
   if(r.ok&&o.status==='failure'){statusPublicacao('Cadastro gravado no GitHub; publicação no site falhou. Não reenvie os arquivos.','erro');return;}
  }catch{}
  await new Promise(resolve=>setTimeout(resolve,5000));
 }
 if(monitor===monitorPublicacao)statusPublicacao('Cadastro gravado; publicação ainda não confirmada.','alerta');
}
function msg(s,type=''){ $('mensagemTexto').textContent=s;$('mensagemP').className='mensagem'+(type?' '+type:'');$('mensagemP').hidden=false; }
// Remove pontuação terminal dos títulos, preservando abreviações como d.C.
function tituloSemPontoFinal(titulo){
 const texto=String(titulo||'').trim();
 return normalizarTituloCadastro(/\b(?:d\.\s*C\.|a\.\s*C\.)$/i.test(texto)?texto:texto.replace(/\.+$/,'').trimEnd());
}
function tituloFraseAdmin(titulo) {
  return formatarTituloSite(titulo);
}

function atualizarLinkYoutube(){
 const link=$('abrirYoutube'),video=PqiVideo.parse($('youtube').value);
 link.hidden=!video?.url;
 if(video?.url){link.href=video.url;link.textContent='Abrir no '+video.name+' ↗';}
 else link.removeAttribute('href');
}
function definirVideo(p,video){
 if(PqiVideo.of(p)?.key!==video.key)delete p.duracao;
 p.youtubeId=video.id;
 if(video.url&&!video.id)p.videoUrl=video.url;
 else delete p.videoUrl;
}
function novoId(){const nums=state.dados.palestras.map(p=>Number((p.pid||'').replace(/^PAL-/,''))).filter(Number.isFinite);return 'PAL-'+String(Math.max(0,state.dados.maiorIdPalestra||0,...nums)+1).padStart(4,'0');}
function confirmarDescarte(){
 if(state.resolvendoEvento||state.r2Uploading||state.pdfUploading||state.autoSaving||state.statusSaving){msg('Aguarde a conclusão da operação antes de mudar de palestra.','alerta');return false;}
 const arquivos=$('arquivoMp3R2').files.length||$('arquivoPdfGithub').files.length;
 return (!state.formDirty&&!arquivos)||confirm('Há alterações ou arquivos selecionados que ainda não foram salvos. Deseja descartá-los?');
}
function limparSelecaoMp3(){
 $('arquivoMp3R2').value='';$('progressoAudioR2').hidden=true;$('progressoAudioR2').value=0;
 $('statusAudioR2').className='upload-r2-status';$('statusAudioR2').textContent='';$('avisoAudioR2').hidden=true;
}
function limparSelecaoPdf(){
 $('arquivoPdfGithub').value='';$('statusPdfGithub').className='upload-r2-status';
 $('statusPdfGithub').textContent='';$('avisoPdfGithub').hidden=true;
}
function listarPdfsCompartilhados(palestras,pid,termo=''){
 const normalizar=s=>String(s||'').normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase();
 const busca=normalizar(termo.trim());
 return palestras.filter(p=>p.pid!==pid&&p.ativo!==false&&p.pdf&&/^(https:\/\/|\/)/.test(p.pdf)&&normalizar(p.pid+' '+p.titulo).includes(busca)).sort((a,b)=>a.pid.localeCompare(b.pid,'pt-BR',{numeric:true}));
}
function atualizarListaPdfCompartilhado(){
 const lista=listarPdfsCompartilhados(state.dados.palestras,state.selecionado,$('buscaPdfCompartilhado').value);
 const host=$('resultadosPdfCompartilhado');host.replaceChildren();
 $('totalPdfCompartilhado').textContent=lista.length+' palestra'+(lista.length===1?'':'s');
 if(!lista.length){const p=document.createElement('p');p.className='ajuda';p.textContent='Nenhuma palestra com PDF encontrada.';host.append(p);}
 for(const p of lista){
  const button=document.createElement('button');button.type='button';button.className='pdf-share-result';
  const id=document.createElement('strong');id.textContent=p.pid;
  const title=document.createElement('span');title.textContent=p.titulo;
  button.append(id,title);button.addEventListener('click',()=>usarPdfCompartilhado(p.pid));host.append(button);
 }
}
function abrirPdfCompartilhado(){
 if(state.pdfUploading||state.r2Uploading||state.autoSaving||state.statusSaving)return;
 $('buscaPdfCompartilhado').value='';atualizarListaPdfCompartilhado();
 $('modalPdfCompartilhado').showModal();$('buscaPdfCompartilhado').focus();
}
function usarPdfCompartilhado(pid){
 const origem=listarPdfsCompartilhados(state.dados.palestras,state.selecionado).find(p=>p.pid===pid);
 if(!origem||state.pdfUploading||state.r2Uploading||state.autoSaving||state.statusSaving)return;
 if(($('pdf').value&&$('pdf').value!==origem.pdf)||$('arquivoPdfGithub').files.length){
  if(!confirm('Substituir o PDF selecionado pelo PDF de '+origem.pid+'? O arquivo anterior não será apagado.'))return;
 }
 limparSelecaoPdf();$('pdf').value=origem.pdf;$('materialApresentacao').value='possui';state.formDirty=true;
 $('modalPdfCompartilhado').close();atualizarUploadPdf();msg('PDF de '+origem.pid+' selecionado. Clique em Salvar para publicar o vínculo.','sucesso');
}
function nomeArquivoAcervo(nome){return nome;}
function abrirPalestraVinculada(pid){
 selecionar(pid);
 if(state.selecionado!==pid)return;
 $('buscaP').value=pid;$('filtroP').value='todos';
 somenteAtivas=false;somentePendencias=false;$('avisoFiltroPendencia').hidden=true;
 render();
}
function atualizarUploadPdf(){
 const existe=state.aba==='editar'&&!!state.selecionado;
 const ocupado=state.pdfUploading||state.r2Uploading||state.autoSaving||state.statusSaving;
 const semMaterial=$('materialApresentacao').value==='nao-utiliza';
 $('blocoPdf').hidden=semMaterial;
 const vinculo=$('pdf').value.trim();
 let url=null;try{if(vinculo){const u=new URL(vinculo,location.origin);if(u.protocol==='https:'||u.protocol==='http:')url=u;}}catch{}
 $('pdfVinculadoEstado').textContent=vinculo?'PDF vinculado':'Nenhum PDF vinculado.';
 $('pdfVinculadoEstado').classList.toggle('vinculado',!!vinculo);
 $('pdfVinculadoDetalhes').hidden=!vinculo;
 let nome=vinculo; if(url){nome=url.pathname.split('/').filter(Boolean).pop()||url.hostname;try{nome=decodeURIComponent(nome);}catch{}}
 if(url&&url.hostname==='drive.google.com'&&/^\/file\/d\/[^/]+\/view\/?$/i.test(url.pathname)&&/^PAL-\d+$/i.test(state.selecionado||''))nome=state.selecionado+'.pdf';
 $('pdfVinculadoNome').textContent=nomeArquivoAcervo(nome);$('pdfVinculadoNome').title=nome;
 const compartilhado=vinculo?state.dados.palestras.filter(p=>p.pid!==state.selecionado&&p.pdf===vinculo).map(p=>p.pid):[];
 const compartilhados=$('pdfCompartilhadoEstado');
 if(compartilhados){
  compartilhados.replaceChildren();
  if(compartilhado.length){
   compartilhados.append('PDF também vinculado a ');
   compartilhado.forEach((pid,i)=>{
    if(i)compartilhados.append(', ');
    const b=document.createElement('button');b.type='button';b.className='link-palestra-vinculada';b.textContent=pid;
    const palestra=state.dados.palestras.find(p=>p.pid===pid);if(palestra)b.textContent=pid+' — '+tituloFraseAdmin(palestra.titulo);b.title='Editar '+(palestra?.titulo||pid);
    b.disabled=ocupado;b.addEventListener('click',()=>abrirPalestraVinculada(pid));compartilhados.append(b);
   });
  }
 }
 if($('abrirPdfCompartilhado'))$('abrirPdfCompartilhado').disabled=ocupado||semMaterial;
 $('pdfVinculadoLink').hidden=!url;if(url)$('pdfVinculadoLink').href=url.href;else $('pdfVinculadoLink').removeAttribute('href');
 $('rotuloArquivoPdf').textContent=vinculo?'Substituir PDF (até 20 MiB)':'Arquivo PDF (até 20 MiB)';
 $('materialApresentacao').disabled=ocupado;
 const selecionado=$('arquivoPdfGithub').files.length>0;
 $('arquivoPdfGithub').disabled=semMaterial||!(state.aba==='nova'||existe)||ocupado;
 if(state.pdfUploading||state.autoSaving)return;
 const status=$('statusPdfGithub');
 if(status.className!=='upload-r2-status')return;
 $('avisoPdfGithub').hidden=!selecionado;
 status.textContent=selecionado?'PDF selecionado. Clique em “Salvar” para enviar e publicar automaticamente.':'';
}
const semGravacaoConfirmada=p=>p.situacaoGravacao==='nao-gravada';
function atualizarGravacao(){
 const campo=$('situacaoGravacao');
 const comMidia=!!($('youtube').value.trim()||$('audio').value.trim()||$('arquivoMp3R2').files.length);
 if(comMidia)campo.value='gravada';
 campo.disabled=comMidia;
 const sem=campo.value==='nao-gravada';
 $('youtube').disabled=sem;
 $('audio').disabled=sem;
 $('tituloUploadR2').parentElement.hidden=sem;
 return sem;
}
for(const id of ['situacaoGravacao','youtube','audio','arquivoMp3R2']){
 $(id).addEventListener('change',atualizarUploadR2);
 $(id).addEventListener('input',atualizarGravacao);
}
function urlAudioLimpa(valor){try{const u=new URL(valor);if(u.origin!=='https://audio.pazqueilumina.com.br'||!u.searchParams.has('v'))return valor;u.searchParams.delete('v');return u.href;}catch{return valor;}}
function definirAudio(valor){const campo=$('audio');campo.value=urlAudioLimpa(valor);campo.dataset.original=valor;campo.dataset.limpa=campo.value;}
function audioCompleto(){const campo=$('audio');return campo.value.trim()===campo.dataset.limpa?campo.dataset.original||campo.value.trim():campo.value.trim();}
function atualizarUploadR2(){
 const sem=atualizarGravacao();
 const audio=audioCompleto(),detalhe=$('audioVinculadoNome');
 const ouvir=$('ouvirMp3');
 if(ouvir){let url=null;try{if(audio){const u=new URL(audio,location.origin);if(u.protocol==='https:'||(u.origin===location.origin&&u.protocol==='http:'))url=u.href;}}catch{} ouvir.hidden=!url;if(url)ouvir.href=url;else ouvir.removeAttribute('href');}
 let nome='';try{nome=decodeURIComponent(new URL(audio,location.origin).pathname.split('/').pop()||'');}catch{}
 detalhe.hidden=!audio;detalhe.textContent=audio?'Arquivo MP3: '+nomeArquivoAcervo(nome):'';detalhe.title=nome;
 const existe=state.aba==='editar'&&!!state.selecionado;
 const ocupado=state.r2Uploading||state.pdfUploading||state.autoSaving||state.statusSaving;
 const selecionado=$('arquivoMp3R2').files.length>0;
 $('arquivoMp3R2').disabled=sem||!(state.aba==='nova'||existe)||ocupado;
 if(state.r2Uploading||state.autoSaving)return;
 const status=$('statusAudioR2');
 if(!state.r2Ativo){
  $('avisoAudioR2').hidden=false;status.className='upload-r2-status erro';status.textContent=state.r2Erro;return;
 }
 if(status.className!=='upload-r2-status')return;
 $('avisoAudioR2').hidden=!selecionado;
 status.textContent=selecionado?'MP3 selecionado. Clique em “Salvar” para enviar e publicar automaticamente.':'';
}
async function consultarR2(){
 try{
  const r=await fetchAdminP('/api/admin/audio-r2',{credentials:'same-origin',cache:'no-store'});
  const o=await r.json();if(!r.ok)throw new Error(o.erro||`HTTP ${r.status}`);
  state.r2Ativo=!!o.ativo;
  state.r2Erro=o.ativo?'':(o.aviso||'Vincule o bucket R2 ao ambiente de prévia do Cloudflare Pages.');
 }catch(e){state.r2Ativo=false;state.r2Erro='Upload indisponível: '+e.message;}
 if(state.r2Ativo)$('statusAudioR2').className='upload-r2-status';
 atualizarUploadR2();
}
async function enviarJsonR2(payload){
 const r=await fetchAdminP('/api/admin/audio-r2',{method:'POST',credentials:'same-origin',headers:{'Content-Type':'application/json'},body:JSON.stringify(payload)});
 const o=await r.json().catch(()=>({}));if(!r.ok)throw new Error(o.erro||`HTTP ${r.status}`);return o;
}
async function enviarMp3R2(){
 if(state.r2Uploading||state.pdfUploading||!state.r2Ativo||state.aba!=='editar'||!state.publicados.has(state.selecionado))return false;
 const arquivo=$('arquivoMp3R2').files[0],pid=state.selecionado;
 if(!arquivo)return;
 if(!/\.mp3$/i.test(arquivo.name)){msg('Selecione um arquivo com extensão .mp3.','erro');return;}
 if(!arquivo.size||arquivo.size>300*1024*1024){msg('O MP3 precisa ter entre 1 byte e 300 MB.','erro');return;}
 state.r2Uploading=true;let uploadId='',completando=false;
 const progresso=$('progressoAudioR2'),status=$('statusAudioR2');
 $('avisoAudioR2').hidden=false;progresso.hidden=true;progresso.value=0;status.className='upload-r2-status';
 status.textContent='Verificando cadastro e MP3 no R2…';render();
 let substituir=false,etagAnterior=null;
 try{
  const cadastro=state.dados.palestras.find(p=>p.pid===pid);
  if(!cadastro)throw new Error('O cadastro desta palestra não foi encontrado. O MP3 não foi enviado.');
  const verificacao=await enviarJsonR2({acao:'localizar',pid});
  if(!verificacao.ok)throw new Error('Não foi possível confirmar a palestra e o arquivo no R2.');
  const destino=String(verificacao.chaveDestino||pid+'.mp3');
  const nomeDestino=destino.split('/').pop();
  if(verificacao.destinoEncontrado){
   const vinculados=Array.isArray(verificacao.destinoVinculados)?verificacao.destinoVinculados:[];
   const ligadoAqui=vinculados.some(p=>p.pid===pid);
   const outros=vinculados.filter(p=>p.pid!==pid);
   if(!ligadoAqui||outros.length){
    const nomes=vinculados.length?vinculados.map(p=>p.pid+' — '+p.titulo).join(', '):'nenhuma palestra';
    throw new Error('O arquivo '+nomeDestino+' já existe no R2, mas não está vinculado exclusivamente a '+pid+'. Vínculos encontrados: '+nomes+'. Envio bloqueado para preservar o arquivo. Use “Localizar no R2” para revisar.');
   }
   if(verificacao.chaveDestino!==verificacao.chaveVinculoAtual){
    throw new Error('O R2 encontrou um MP3 vinculado por outro nome físico. O envio foi bloqueado para não criar uma substituição ambígua. Use “Localizar no R2” para revisar.');
   }
   if(!verificacao.destinoEtag)throw new Error('Não foi possível confirmar a versão do MP3 existente. O envio foi bloqueado.');
   substituir=true;etagAnterior=verificacao.destinoEtag;
   const tamanho=(Number(verificacao.destinoTamanho)||0)/1024/1024;
   const tamanhoTexto=tamanho?(' ('+tamanho.toFixed(1).replace('.',',')+' MiB)'):'';
   if(!confirm('Cadastro confirmado: '+pid+' — '+cadastro.titulo+'\nMP3 no R2: '+nomeDestino+tamanhoTexto+', vinculado a esta palestra.\nSe continuar, o arquivo físico existente será substituído.\n\nDeseja substituir?')){
    status.textContent='Envio cancelado. O MP3 existente foi preservado.';
    return false;
   }
  }else{
   const estadoVinculo=cadastro.audio
    ? '\nO cadastro tem um link de áudio; o vínculo será atualizado após o envio e o arquivo anterior não será apagado.'
    : '\nO cadastro ainda não tem MP3 vinculado.';
   if(!confirm('Cadastro confirmado: '+pid+' — '+cadastro.titulo+'\nMP3 no R2: nenhum arquivo encontrado em '+nomeDestino+'.\nO envio criará um arquivo novo, sem substituir outro.'+estadoVinculo+'\n\nContinuar?')){
    status.textContent='Envio cancelado. Nenhum arquivo foi alterado.';
    return false;
   }
  }
  progresso.hidden=false;progresso.value=0;status.textContent='Preparando envio seguro…';render();
  const inicio=await enviarJsonR2({acao:'iniciar',pid,nome:arquivo.name,tamanho:arquivo.size,substituir,etagAnterior});
  uploadId=inicio.uploadId;
  const tamanhoParte=inicio.tamanhoParte;
  if(!uploadId||!Number.isInteger(tamanhoParte)||tamanhoParte<=0)throw new Error('Resposta de inicialização inválida.');
  const partes=[];
  for(let inicioByte=0,numero=1;inicioByte<arquivo.size;inicioByte+=tamanhoParte,numero++){
   const fimByte=Math.min(inicioByte+tamanhoParte,arquivo.size);
   status.textContent=`Enviando parte ${numero} de ${Math.ceil(arquivo.size/tamanhoParte)}…`;
   const parametros=new URLSearchParams({pid,uploadId,parte:String(numero)});
   const r=await fetchAdminP('/api/admin/audio-r2?'+parametros.toString(),{method:'PUT',credentials:'same-origin',headers:{'Content-Type':'application/octet-stream'},body:arquivo.slice(inicioByte,fimByte)});
   const o=await r.json().catch(()=>({}));if(!r.ok)throw new Error(o.erro||`HTTP ${r.status}`);
   if(o.numero!==numero||!o.etag)throw new Error('Resposta inesperada ao enviar uma parte.');
   partes.push({partNumber:numero,etag:o.etag});
   progresso.value=Math.round(100*fimByte/arquivo.size);
  }
  completando=true;status.textContent='Finalizando o arquivo no R2…';
  const fim=await enviarJsonR2({acao:'concluir',pid,uploadId,tamanho:arquivo.size,partes,substituir,etagAnterior:inicio.etagAnterior});
  if(!fim.url)throw new Error('O R2 não devolveu o endereço do arquivo.');
  definirAudio(fim.url);state.formDirty=true;
  $('arquivoMp3R2').value='';
  status.textContent=`MP3 ${new URL(fim.url).pathname.split('/').pop()} enviado ao R2. Vinculando ao cadastro…`;
  status.className='upload-r2-status sucesso';
  if(!state.autoSaving)msg('MP3 no R2. O vínculo ainda precisa ser publicado no GitHub.','sucesso');
  return true;
 }catch(e){
  if(uploadId&&!completando){try{await enviarJsonR2({acao:'cancelar',pid,uploadId});}catch{ /* limpeza de melhor esforço */ }}
  status.textContent='Falha no envio: '+e.message+(completando?' Verifique o bucket antes de tentar novamente.':'');
  status.className='upload-r2-status erro';msg(status.textContent,'erro');return false;
 }finally{state.r2Uploading=false;render();}
}
async function enviarPdfGithub(){
 if(state.pdfUploading||state.r2Uploading||state.aba!=='editar'||!state.publicados.has(state.selecionado))return false;
 const arquivo=$('arquivoPdfGithub').files[0],pid=state.selecionado;
 if(!arquivo)return;
 if(!/\.pdf$/i.test(arquivo.name)){msg('Selecione um arquivo com extensão .pdf.','erro');return;}
 if(!arquivo.size||arquivo.size>20*1024*1024){msg('O PDF deve ter entre 1 byte e 20 MiB.','erro');return;}
 if($('pdf').value.trim()&&!confirm('Esta palestra já possui um link de PDF. O novo envio não apagará o PDF anterior, mas o link será substituído quando você publicar o cadastro. Continuar?'))return;
 state.pdfUploading=true;
 const status=$('statusPdfGithub');
 $('avisoPdfGithub').hidden=false;status.className='upload-r2-status';
 status.textContent='Enviando PDF ao GitHub. Aguarde a confirmação…';
 render();
 try{
  const params=new URLSearchParams({pid,nome:arquivo.name});
  const r=await fetchAdminP('/api/admin/pdf-github?'+params.toString(),{
   method:'POST',credentials:'same-origin',headers:{'Content-Type':'application/pdf'},body:arquivo
  });
  const o=await r.json().catch(()=>({}));
  if(!r.ok)throw new Error(o.erro||'Falha no envio (HTTP '+r.status+').');
  if(!o.ok||!o.url||!o.caminho)throw new Error('Resposta de confirmação do GitHub incompleta.');
  $('pdf').value=o.url;$('materialApresentacao').value='possui';state.formDirty=true;
  $('arquivoPdfGithub').value='';
  $('avisoPdfGithub').hidden=false;
  status.textContent='PDF enviado para '+o.caminho+'. Vinculando ao cadastro…';
  status.className='upload-r2-status sucesso';
  if(!state.autoSaving)msg('PDF enviado ao GitHub. O vínculo ainda precisa ser publicado no cadastro.','sucesso');
   return true;
 }catch(e){
  $('avisoPdfGithub').hidden=false;
  status.textContent='Falha no envio do PDF: '+e.message;
  status.className='upload-r2-status erro';
  msg(status.textContent,'erro');return false;
 }finally{
  state.pdfUploading=false;render();
 }
}

async function carregarCentros(){
 try{
  const r=await fetch('/data/locais.json',{cache:'no-store'});
  if(!r.ok)throw new Error('HTTP '+r.status);
  const d=await r.json();
  const select=$('centroId');
  const selected=select.value;
  for(const local of (Array.isArray(d.locais)?d.locais:[])){
   const opt=document.createElement('option');opt.value=local.id;opt.textContent=local.nome;select.append(opt);
  }
  const opcoes=Array.from(select.options);
  const vazio=opcoes.find(o=>o.value==='');
  const preenchidas=opcoes.filter(o=>o.value!=='').sort((a,b)=>a.textContent.localeCompare(b.textContent,'pt-BR',{sensitivity:'base'}));
  select.replaceChildren(...(vazio?[vazio]:[]),...preenchidas);
  select.value=selected||'';
 }catch(e){console.warn('Cadastro de Centros indisponível:',e);}
}

/* Vínculo explícito pelo ID estável da Agenda; nunca inferir só pelo título. */
function eventoDaAgenda(eventoId) { return state.agenda.find(e=>e.id===eventoId) || null; }
function dataEfetivaPalestra(p) { return eventoDaAgenda(p.eventoId)?.data || p.data || ''; }
function fmtDataAgenda(iso) {
 if(!/^\d{4}-\d{2}-\d{2}$/.test(iso||''))return 'Data não informada';
 const [a,m,d]=iso.split('-');return d+'/'+m+'/'+a;
}
function preencherOpcoesAgenda(){
 const select=$('eventoId'), atual=select.value;select.replaceChildren();
 const sem=document.createElement('option');sem.value='';sem.textContent='Sem vínculo com a Agenda';select.append(sem);
 for(const e of [...state.agenda].sort((a,b)=>b.data.localeCompare(a.data)||b.horario.localeCompare(a.horario))){
  if(!e.id)continue;
  const opt=document.createElement('option');opt.value=e.id;
  opt.textContent=fmtDataAgenda(e.data)+' · '+e.horario+' · '+formatarTituloSite(e.titulo)+' — '+e.local;
  select.append(opt);
 }
 if(atual&&eventoDaAgenda(atual))select.value=atual;
}
function renderSugestoesAgenda(){
 const host=$('sugestoesAgenda'),lista=$('listaSugestoesAgenda');lista.replaceChildren();host.hidden=true;
 const p=state.dados.palestras.find(x=>x.pid===state.selecionado);
 if(!p||!state.agendaDisponivel||$('eventoId').value||$('situacaoAgenda').value==='online')return;
 const sugestoes=sugerirVinculosAgenda(p,state.agenda,state.dados.palestras);
 if(!sugestoes.length)return;
 host.hidden=false;
 for(const s of sugestoes){
  const e=s.evento,row=document.createElement('div');row.className='sugestao-agenda-row';
  const info=document.createElement('div'),title=document.createElement('strong'),detail=document.createElement('small'),reason=document.createElement('small');
  title.textContent=formatarTituloSite(e.titulo);const h=/^(\d{2}):(\d{2})$/.exec(e.horario||'');detail.textContent=fmtDataAgenda(e.data)+' · '+(h?Number(h[1])+'h'+(h[2]==='00'?'':h[2]+'min'):e.horario||'')+' · '+e.local;
  reason.textContent=[s.forte?'Alta confiança — confirme':s.exato?'Título coincidente':'Título semelhante',s.dia?'Mesma data':p.data?'Data diferente':'Data do Acervo ausente',s.centro?'Mesmo local':s.conflito?'Local diferente':'Local não confirmado',p.dataAproximada?'Data do Acervo aproximada':''].filter(Boolean).join(' · ');
  info.append(title,detail,reason);const b=document.createElement('button');b.type='button';b.className='botao secundario';b.textContent='Selecionar vínculo';b.addEventListener('click',()=>{if(!confirm('Vincular esta palestra ao evento de '+fmtDataAgenda(e.data)+' em '+e.local+'? A data do Acervo será atualizada ao salvar.'))return;$('eventoId').value=e.id;$('eventoId').dispatchEvent(new Event('change',{bubbles:true}));state.formDirty=true;renderSugestoesAgenda();});row.append(info,b);lista.append(row);
 }
}

function atualizarVinculoAgenda(){
 const situacao=$('situacaoAgenda').value,online=situacao==='online';
 const id=$('eventoId').value,evento=eventoDaAgenda(id);
 $('campoEventoAgenda').hidden=online;$('ajudaVinculoAgenda').hidden=online;$('campoPlataforma').hidden=!online;$('campoCentroP').hidden=online;
 $('data').required=!id;$('eventoId').required=situacao==='vinculada';
 $('dadosSemAgenda').hidden=!!id;
 $('resumoEvento').hidden=!id;
 renderSugestoesAgenda();
 if(!id)return;
 const texto=$('dadosEvento'),aviso=$('avisoEvento');
 if(!evento){
  texto.textContent='Este evento não está mais disponível na Agenda.';
  aviso.textContent='Desvincule a palestra ou recarregue a Agenda antes de salvar.';
  aviso.classList.add('vinculo-invalido');
  return;
 }
 texto.textContent=fmtDataAgenda(evento.data)+' às '+evento.horario+' · '+evento.local+' · '+formatarTituloSite(evento.titulo);
 aviso.textContent='Para alterar data, horário ou local, edite o evento na Agenda.';
 aviso.classList.remove('vinculo-invalido');
}
async function carregarAgenda(){
 try{
  const r=await fetchAdminP('/api/admin/agenda',{credentials:'same-origin',cache:'no-store'});
  const o=await r.json().catch(()=>({}));
  if(!r.ok||!Array.isArray(o.agenda))throw new Error(o.erro||'Não foi possível consultar a Agenda.');
  state.agenda=o.agenda;state.agendaDisponivel=true;preencherOpcoesAgenda();return true;
 }catch(e){
  state.agenda=[];state.agendaDisponivel=false;preencherOpcoesAgenda();
  msg('O acervo foi carregado, mas a Agenda não está disponível para vincular eventos: '+e.message,'alerta');
  return false;
 }
}
function preencher(p){
 limparSelecaoMp3();limparSelecaoPdf();$('pid').value=p.pid;$('titulo').value=tituloFraseAdmin(p.titulo);state.tituloEditado=false;$('data').value=p.data||'';$('aproximada').value=p.dataAproximada?'sim':'nao';
  if(p.eventoId&&!eventoDaAgenda(p.eventoId)&&!Array.from($('eventoId').options).some(o=>o.value===p.eventoId)){
   const opt=document.createElement('option');opt.value=p.eventoId;opt.textContent='Evento não encontrado: '+p.eventoId;$('eventoId').append(opt);
  }
  $('situacaoAgenda').value=p.eventoId?'vinculada':p.situacaoAgenda==='online'?'online':'pendente';$('plataformaOnline').value=p.plataformaOnline||'';$('eventoId').value=p.eventoId||'';atualizarVinculoAgenda();
 $('youtube').value=PqiVideo.link(p);atualizarLinkYoutube();
 definirAudio(p.audio||'');$('situacaoGravacao').value=p.situacaoGravacao||'nao-informado';$('pdf').value=p.pdf||'';$('materialApresentacao').value=p.materialApresentacao||'nao-informado';$('serie').value=p.serie||'temas';
 const centro=$('centroId');if(p.centroId&&!Array.from(centro.options).some(o=>o.value===p.centroId)){
  const opt=document.createElement('option');opt.value=p.centroId;opt.textContent='Centro não encontrado: '+p.centroId;centro.append(opt);
 }centro.value=p.centroId||'';
 $('tituloP').textContent='Editar palestra';renderSugestoesAgenda();
}
function atualizarAbas(){
 for(const [nome,id] of [['editar','abaEditar'],['nova','abaNova'],['importar','abaImportar']]){
  const ativo=state.aba===nome;$(id).classList.toggle('ativa',ativo);$(id).setAttribute('aria-selected',String(ativo));$(id).tabIndex=ativo?0:-1;
 }
 const temFormulario=state.aba==='nova'||(state.aba==='editar'&&!!state.selecionado);
 $('painelFormulario').hidden=!temFormulario;
 $('avisoSelecionar').hidden=state.aba!=='editar'||!!state.selecionado;
 $('painelImportar').hidden=state.aba!=='importar';
}
function trocarAba(aba){
 if(state.aba===aba)return true;
 if(!confirmarDescarte())return false;
 state.formDirty=false;state.tituloEditado=false;
 if(aba==='nova'){
  state.selecionado=null;$('formP').reset();atualizarLinkYoutube();$('centroId').value='';limparSelecaoMp3();limparSelecaoPdf();$('pid').value=novoId();$('tituloP').textContent='Nova palestra';$('eventoId').value='';atualizarVinculoAgenda();
 }else if(aba==='editar'&&state.selecionado){
  const p=state.dados.palestras.find(x=>x.pid===state.selecionado);
  if(p)preencher(p);
 }
 state.aba=aba;atualizarAbas();render();return true;
}
function selecionar(pid){
 const p=state.dados.palestras.find(x=>x.pid===pid);if(!p)return;
 if(state.selecionado===pid&&state.aba==='editar'&&!state.eventoParaVincular)return;
 if(!confirmarDescarte())return;
 state.selecionado=pid;state.formDirty=false;preencher(p);state.aba='editar';atualizarAbas();if(state.eventoParaVincular){const id=state.eventoParaVincular;state.eventoParaVincular=null;if(p.eventoId||p.ativo===false){msg('Esta palestra é inativa ou já possui vínculo. Selecione outra palestra sem vínculo.','alerta');state.eventoParaVincular=id;}else{$('eventoId').value=id;$('eventoId').dispatchEvent(new Event('change',{bubbles:true}));state.formDirty=true;}}render();
}
function limpar(force=false){
 if(!force&&!confirmarDescarte())return;
 state.eventoParaVincular=null;state.selecionado=null;state.formDirty=false;state.tituloEditado=false;$('formP').reset();atualizarLinkYoutube();$('centroId').value='';limparSelecaoMp3();limparSelecaoPdf();$('pid').value=novoId();$('tituloP').textContent='Nova palestra';$('eventoId').value='';atualizarVinculoAgenda();
 state.aba='nova';atualizarAbas();render();
}
function descartarFormulario(){
 if(!confirmarDescarte())return;
 state.formDirty=false;state.tituloEditado=false;
 if(state.aba==='editar'&&state.selecionado){
  const p=state.dados.palestras.find(x=>x.pid===state.selecionado);if(p)preencher(p);
 }else{$('formP').reset();atualizarLinkYoutube();$('centroId').value='';$('pid').value=novoId();$('eventoId').value='';atualizarVinculoAgenda();}
 atualizarUploadPdf();
 msg('Alterações não salvas do formulário descartadas.','alerta');
}
function salvar(preservarArquivos=false,interno=false){if(state.r2Uploading||state.pdfUploading||state.statusSaving||(state.autoSaving&&!interno)){msg('Aguarde o envio do arquivo terminar.','alerta');return false;}if(!$('formP').reportValidity())return false;
 const video=PqiVideo.parse($('youtube').value);if(!video){msg('Informe um link de vídeo do YouTube, Instagram ou Facebook.','erro');return false;}
 const duplicate=video.key&&state.dados.palestras.find(p=>PqiVideo.of(p)?.key===video.key&&p.pid!==state.selecionado);
 if(duplicate){msg('Este vídeo já pertence a ','erro');const link=document.createElement('button');link.type='button';link.textContent=duplicate.pid;link.style.cssText='font:inherit;color:inherit;text-decoration:underline;background:none;border:0;padding:0;cursor:pointer';link.addEventListener('click',()=>{abrirPalestraVinculada(duplicate.pid);if(state.selecionado===duplicate.pid)$('mensagemP').hidden=true;});$('mensagemTexto').append(link,document.createTextNode('. Abra o registro existente.'));return false;}
 let audio=audioCompleto();const pdf=$('pdf').value.trim();
 if([audio,pdf].some(v=>v&&!/^(https:\/\/|\/)/.test(v))){msg('Links de áudio e PDF devem começar com https:// ou /.','erro');return false;}
 const eventoId=$('eventoId').value,evento=eventoDaAgenda(eventoId),online=$('situacaoAgenda').value==='online';
 if(!(evento?.data||$('data').value)){msg('Informe a data da apresentação.','erro');return false;}
  if(eventoId&&!evento){msg('O evento vinculado não foi encontrado na Agenda. Selecione outro ou remova o vínculo.','erro');return false;}
  if(eventoId&&state.dados.palestras.some(p=>p.ativo!==false&&p.eventoId===eventoId&&p.pid!==state.selecionado)){msg('Este evento já está vinculado a outra palestra ativa.','erro');return false;}
  const pid=state.selecionado||novoId();const old=state.dados.palestras.find(p=>p.pid===pid)||{};
  if(old.audio&&audio===old.audio&&PqiVideo.of(old)?.key!==video.key){if(!confirm('O vídeo foi alterado. Remover o vínculo do MP3 anterior? O arquivo será preservado até ser substituído.'))return false;audio='';definirAudio('');}
  const arquivo=old.apresentacaoOriginal||'';
 if(arquivo&&(/[\\/]/.test(arquivo)||!/\.(ppt|pptx|pdf)$/i.test(arquivo))){msg('Nome do arquivo importado inválido em '+pid+'. Corrija-o pelo CSV.','erro');return false;}
 const titulo=state.selecionado&&!state.tituloEditado&&old.titulo?old.titulo:tituloSemPontoFinal($('titulo').value);
 const p={...old,pid,titulo,ativo:old.ativo!==false,eventoId:eventoId||'',situacaoAgenda:eventoId?'vinculada':online?'online':'pendente',plataformaOnline:online?$('plataformaOnline').value:'',data:evento?evento.data:$('data').value,dataAproximada:evento?false:$('aproximada').value==='sim',situacaoGravacao:video.url||audio?'gravada':$('situacaoGravacao').value,serie:$('serie').value,centroId:evento?(evento.localId||(/^you\s*tube/i.test(evento.local)?'youtube':'')):online?($('plataformaOnline').value==='youtube'?'youtube':''):$('centroId').value,audio,audioPlataforma:audio.startsWith('https://audio.pazqueilumina.com.br/')?'Cloudflare R2':audio===(old.audio||'')?(old.audioPlataforma||''):'',pdf,materialApresentacao:$('materialApresentacao').value,apresentacaoOriginal:arquivo,
  statusAudio:audio?'existente':video.id?'pendente':'sem-fonte',statusPdf:pdf?'existente':arquivo?'pendente':'sem-arquivo'};
 definirVideo(p,video);
 if(semGravacaoConfirmada(p)||(old.audio||'')!==p.audio)delete p.duracao;
 delete p.horario;
  if(!p.titulo){msg('Título obrigatório.','erro');return false;}
 if(p.eventoId&&state.dados.eventosSemGravacao)state.dados.eventosSemGravacao=state.dados.eventosSemGravacao.filter(id=>id!==p.eventoId);
 const i=state.dados.palestras.findIndex(x=>x.pid===pid);if(i>=0)state.dados.palestras[i]=p;else state.dados.palestras.push(p);
 state.selecionado=pid;state.dirty=true;state.formDirty=false;state.aba='editar';if(preservarArquivos)$('pid').value=pid;else preencher(p);atualizarAbas();render();if(!state.autoSaving)msg('Alteração preparada.','alerta');return true;
}
function statusVinculo(p){return situacaoVinculoAgenda(p,state.agendaDisponivel?state.agenda:null,state.dados.palestras);}
function palestrasVisiveis(){
 const term=$('buscaP').value.trim().toLocaleLowerCase('pt-BR'),filtro=$('filtroP').value;
 return state.dados.palestras.filter(p=>(!state.eventoParaVincular||(!p.eventoId&&p.ativo!==false))&&(!somenteAtivas||p.ativo!==false)&&(!somentePendencias||filtro==='semDuracao'||materialPodeSerPendente(p,state.agendaDisponivel?state.agenda:null))&&(!inicioInicial||dataEfetivaPalestra(p)>=inicioInicial)&&(!fimInicial||dataEfetivaPalestra(p)<=fimInicial)&&(!term||(p.pid+' '+p.titulo).toLocaleLowerCase('pt-BR').includes(term))&&(filtro==='todos'||(filtro==='dataAproximada'&&p.dataAproximada===true)||(filtro==='vinculoProblema'&&['vinculoInvalido','divergenciaData'].includes(statusVinculo(p)))||(['comAgenda','semAgenda','online','possivelAgenda','divergenciaData','vinculoInvalido'].includes(filtro)&&statusVinculo(p)===filtro)||(filtro==='comVideo'&&!!PqiVideo.link(p))||(filtro==='comAudio'&&!!p.audio)||(filtro==='comPdf'&&!!p.pdf)||(filtro==='naoGravadas'&&semGravacaoConfirmada(p))||(filtro==='semVideo'&&!semGravacaoConfirmada(p)&&!PqiVideo.link(p))||(filtro==='semAudio'&&!semGravacaoConfirmada(p)&&!p.audio)||(filtro==='semDuracao'&&!/^\d{2}:\d{2}:\d{2}$/.test(String(p.duracao||'')))||(filtro==='semPdf'&&!p.pdf)||(filtro==='pdfPendente'&&pdfPendente(p))||(filtro==='naoUtiliza'&&!p.pdf&&p.materialApresentacao==='nao-utiliza')||(filtro==='materialNaoInformado'&&!p.pdf&&(!p.materialApresentacao||p.materialApresentacao==='nao-informado'))||(filtro==='ativas'&&p.ativo!==false)||(filtro==='inativas'&&p.ativo===false)))
 .sort((a,b)=>{const comparacao=(dataEfetivaPalestra(a)||'9999').localeCompare(dataEfetivaPalestra(b)||'9999')||a.pid.localeCompare(b.pid);return state.ordemDesc?-comparacao:comparacao;});
}
function mesclarMudancas(local,base,remoto){
 if(!base||base.versao!==remoto.versao)throw new Error('Versão do cadastro mudou. Recarregue antes de publicar.');
 const mesclado=structuredClone(remoto),antigos=new Map(base.palestras.map(p=>[p.pid,p]));
 const atuais=new Map(mesclado.palestras.map(p=>[p.pid,p])),locais=new Map(local.palestras.map(p=>[p.pid,p]));
 for(const id of antigos.keys())if(!locais.has(id))throw new Error('Remoção concorrente de registro. Recarregue o cadastro.');
 for(const p of local.palestras){
  const antes=antigos.get(p.pid),destino=atuais.get(p.pid);
  if(!antes){
   if(destino)throw new Error('O ID '+p.pid+' foi criado por outra operação. Recarregue.');
   mesclado.palestras.push(structuredClone(p));continue;
  }
  if(!destino)throw new Error('O registro '+p.pid+' foi removido por outra operação. Recarregue.');
  for(const campo of new Set([...Object.keys(antes),...Object.keys(p)])){
   const a=JSON.stringify(antes[campo]),b=JSON.stringify(p[campo]),c=JSON.stringify(destino[campo]);
   if(a===b)continue;
   if(c!==a&&c!==b)throw new Error('Conflito no registro '+p.pid+', campo '+campo+'. Recarregue antes de publicar.');
   if(Object.prototype.hasOwnProperty.call(p,campo))destino[campo]=structuredClone(p[campo]);
   else delete destino[campo];
  }
 }
 const a=JSON.stringify(base.eventosSemGravacao||[]),b=JSON.stringify(local.eventosSemGravacao||[]),c=JSON.stringify(remoto.eventosSemGravacao||[]);
 if(a!==b){if(c!==a&&c!==b)throw new Error('Conflito nas pendências da Agenda. Recarregue.');mesclado.eventosSemGravacao=structuredClone(local.eventosSemGravacao||[]);}
 return mesclado;
}
function pdfPendente(p){return !p.pdf&&p.materialApresentacao==='possui';}
function abrirEventoPendente(e, focar=false){
 if(!confirmarDescarte())return;
 limpar(true);
 $('eventoId').value=e.id;
 $('eventoId').dispatchEvent(new Event('change',{bubbles:true}));
 state.formDirty=true;
 render();
 if(focar)$('titulo').focus();
}
function eventosPendentesVisiveis(filtro){
 const dispensados=state.dados.eventosSemGravacao||[];
 const term=normalizarTituloVinculo($('buscaP').value);
 return (filtro==='semGravacao'?state.agenda.filter(e=>dispensados.includes(e.id)&&e.data<hojeBrasilia()):eventosSemAcervo(state.agenda,state.dados.palestras,hojeBrasilia(),dispensados)).filter(e=>!term||normalizarTituloVinculo(e.titulo+' '+e.local+' '+e.data).includes(term)).sort((a,b)=>(state.ordemDesc?-1:1)*a.data.localeCompare(b.data));
}
function avancarPendencia(eventoId){
 if(!eventoId||$('filtroP').value!=='semAcervo'||!state.agendaDisponivel||state.dirty||state.formDirty)return;
 const restantes=eventosPendentesVisiveis('semAcervo');
 if(restantes.some(e=>e.id===eventoId))return;
 limpar(true);
 if(restantes.length){$('eventoId').value=restantes[0].id;$('eventoId').dispatchEvent(new Event('change',{bubbles:true}));state.formDirty=false;}
 render();
 msg(restantes.length?'Cadastro gravado. Próximo evento selecionado.':'Cadastro gravado. Nenhuma pendência neste filtro.','sucesso');
}
function renderEventosPendentes(filtro){
 const list=$('listaP');list.replaceChildren();
 $('exportarFiltradoP').disabled=true;$('exportarPdfP').disabled=true;
 if(!state.agendaDisponivel){list.textContent='Agenda indisponível. Recarregue a página.';return;}
 const rows=eventosPendentesVisiveis(filtro);
 if(!rows.length){list.textContent='Nenhum evento encontrado.';return;}
 for(const e of rows){
  const row=document.createElement('div');row.className='evento evento-pendencia'+(state.aba==='nova'&&$('eventoId').value===e.id?' ativo':'');
  const body=document.createElement(filtro==='semAcervo'?'button':'div');body.className='evento-corpo';
  if(filtro==='semAcervo'){
   body.type='button';body.classList.add('evento-pendencia-selecionar');
   body.setAttribute('aria-pressed',String(state.aba==='nova'&&$('eventoId').value===e.id));
   body.disabled=state.autoSaving||state.statusSaving||state.r2Uploading||state.pdfUploading||state.resolvendoEvento;
   body.addEventListener('click',()=>{if(state.aba==='nova'&&$('eventoId').value===e.id)return;abrirEventoPendente(e);});
  }
  const title=document.createElement('strong');title.textContent=formatarTituloSite(e.titulo);
  const meta=document.createElement('small');meta.textContent=fmtDataAgenda(e.data)+' · '+e.local;
  body.append(title,meta);row.append(body);
  const acoes=document.createElement('div');acoes.className='evento-pendencia-acoes';row.append(acoes);
  const button=(label,fn)=>{const b=document.createElement('button');b.type='button';b.className='botao secundario';b.textContent=label;b.disabled=state.autoSaving||state.statusSaving||state.r2Uploading||state.pdfUploading||state.resolvendoEvento;b.addEventListener('click',fn);acoes.append(b);};
  if(filtro==='semAcervo'){
   button('Nova palestra',()=>{if(state.aba==='nova'&&$('eventoId').value===e.id){$('titulo').focus();return;}abrirEventoPendente(e,true);});
   button('Vincular existente',()=>{if(!confirmarDescarte())return;limpar(true);$('filtroP').value='todos';$('buscaP').value='';state.eventoParaVincular=e.id;somenteAtivas=true;somentePendencias=false;render();msg('Selecione no Acervo a palestra correspondente ao evento de '+fmtDataAgenda(e.data)+' e salve o vínculo.','alerta');});
   button('Realizada sem gravação',()=>alterarSemGravacao(e,true));
  }else button('Reabrir pendência',()=>alterarSemGravacao(e,false));
  list.append(row);
 }
}
async function alterarSemGravacao(e,marcar){
 if(!state.sha||state.dirty||state.formDirty||state.autoSaving||state.statusSaving||state.r2Uploading||state.pdfUploading||state.resolvendoEvento||$('arquivoMp3R2').files.length||$('arquivoPdfGithub').files.length){msg('Salve ou descarte as alterações da palestra antes de continuar.','alerta');return;}
 if(!confirm((marcar?'Marcar como realizada sem gravação?':'Reabrir a pendência?')+' '+e.titulo+' — '+fmtDataAgenda(e.data)))return;
 let salvo=false;
 const anterior=state.dados.eventosSemGravacao;
 const ids=new Set(anterior||[]);if(marcar)ids.add(e.id);else ids.delete(e.id);
 state.dados.eventosSemGravacao=[...ids];state.dirty=true;state.resolvendoEvento=true;render();
 try{await exigirSessaoAdmin();salvo=await publicar(true);if(!salvo){if(anterior===undefined)delete state.dados.eventosSemGravacao;else state.dados.eventosSemGravacao=anterior;state.dirty=false;}}
 catch(err){if(anterior===undefined)delete state.dados.eventosSemGravacao;else state.dados.eventosSemGravacao=anterior;state.dirty=false;msg('Não foi possível salvar: '+err.message,'erro');}
 finally{state.resolvendoEvento=false;render();if(salvo&&marcar)avancarPendencia(e.id);}
}
function render(){$('excluirP').hidden=state.aba!=='editar'||!state.selecionado||!state.publicados.has(state.selecionado);$('formP').inert=!!(state.resolvendoEvento||state.autoSaving||state.statusSaving||state.r2Uploading||state.pdfUploading);atualizarUploadR2();atualizarUploadPdf();$('salvarP').disabled=state.resolvendoEvento||state.autoSaving||state.statusSaving||state.r2Uploading||state.pdfUploading;$('salvarP').textContent=importacaoPendente?'Salvar revisão':'Salvar';const rows=state.dados.palestras; $('totalP').textContent=rows.length;$('videosP').textContent=rows.filter(PqiVideo.link).length;$('audiosP').textContent=rows.filter(p=>p.audio).length;$('pdfsP').textContent=rows.filter(p=>p.pdf).length;$('pdfsPendentesP').textContent=rows.filter(pdfPendente).length;$('pdfsNaoUtilizaP').textContent=rows.filter(p=>!p.pdf&&p.materialApresentacao==='nao-utiliza').length;$('pdfsNaoInformadoP').textContent=rows.filter(p=>!p.pdf&&(!p.materialApresentacao||p.materialApresentacao==='nao-informado')).length;
 $('confirmarImportacaoP').disabled=!state.sha||!importacaoPendente||!state.dirty||state.r2Uploading||state.pdfUploading||state.autoSaving||state.statusSaving;$('avisoImportacaoP').hidden=!importacaoPendente;
 if(['semAcervo','semGravacao'].includes($('filtroP').value)){renderEventosPendentes($('filtroP').value);return;}
 const filtered=palestrasVisiveis();
 $('exportarFiltradoP').disabled=!filtered.length;$('exportarPdfP').disabled=!filtered.length;
 const list=$('listaP');list.replaceChildren();if(!filtered.length){const e=document.createElement('p');e.className='vazio';e.textContent='Nenhuma palestra encontrada.';list.append(e);return;}
 filtered.forEach(p=>{
  const row=document.createElement('div');row.className='evento evento-registro'+(state.selecionado===p.pid?' ativo':'')+(p.ativo===false?' evento-registro--inativa':'');
  const b=document.createElement('button');b.type='button';b.className='evento-selecionar';b.setAttribute('aria-label','Editar '+p.titulo);
  const body=document.createElement('span');body.className='evento-corpo';const t=document.createElement('strong');t.textContent=tituloFraseAdmin(p.titulo);const meta=document.createElement('span');meta.textContent=fmtDataAgenda(dataEfetivaPalestra(p))+(p.dataAproximada?' · Data aproximada':'');const vinculo=document.createElement('span');const st=statusVinculo(p);vinculo.className='vinculo-agenda-status '+st;vinculo.textContent='● '+({comAgenda:'Vinculada à Agenda',online:'Produção exclusiva on-line',semAgenda:'Sem correspondência na Agenda',possivelAgenda:'Possível correspondência na Agenda',divergenciaData:'Divergência de data',vinculoInvalido:'Vínculo inválido',indisponivel:'Agenda indisponível'}[st]);
  const flags=document.createElement('small');flags.textContent=semGravacaoConfirmada(p)?'Não foi gravada · ':`Vídeo ${PqiVideo.link(p)?'✓':'—'}   MP3 ${p.audio?'✓':'—'}   `;const indicador=document.createElement('span');const [simbolo,descricao,classe]=p.pdf?['✓','PDF disponível','disponivel']:p.materialApresentacao==='possui'?['!','Possui apresentação, PDF pendente','pendente']:p.materialApresentacao==='nao-utiliza'?['—','Não utiliza apresentação','sem']:['?','Material não informado','desconhecido'];indicador.textContent='PDF '+simbolo;indicador.title=descricao;indicador.setAttribute('aria-label',descricao);indicador.className='pdf-indicador pdf-'+classe;const codigo=document.createElement('span');codigo.className='codigo-palestra-discreto';codigo.textContent=' · '+p.pid;flags.append(indicador,codigo);body.append(t,meta,vinculo,flags);b.append(body);b.addEventListener('click',()=>selecionar(p.pid));
  const status=document.createElement('button');status.type='button';status.className='status-palestra '+(p.ativo===false?'status-palestra--inativa':'status-palestra--ativa');
  status.textContent=p.ativo===false?'● Inativa':'● Ativa';status.title=p.ativo===false?'Clique para reativar a palestra':'Clique para desativar a palestra e seus materiais';
  status.setAttribute('aria-label',status.title+': '+p.titulo);status.disabled=state.resolvendoEvento||state.autoSaving||state.statusSaving||state.r2Uploading||state.pdfUploading;
  status.addEventListener('click',()=>alternarStatus(p.pid));row.append(b,status);list.append(row);
 });
}
async function carregar(){$('mensagemP').hidden=true;try{const r=await fetchAdminP('/api/admin/palestras',{credentials:'same-origin',cache:'no-store'});const o=await r.json();if(!r.ok)throw new Error(o.erro||`HTTP ${r.status}`);
 if(!o.sha||!Array.isArray(o.dados?.palestras))throw new Error('Resposta incompleta.');state.dados=o.dados;state.sha=o.sha;state.baseDados=structuredClone(o.dados);state.publicados=new Set(o.dados.palestras.map(p=>p.pid));state.dirty=false;const agendaOk=await carregarAgenda();limpar(true);const eventoInicial=new URLSearchParams(location.search).get('evento');if(agendaOk&&eventoInicial&&eventoDaAgenda(eventoInicial)){const existing=state.dados.palestras.find(p=>p.eventoId===eventoInicial);if(existing)selecionar(existing.pid);else{$('eventoId').value=eventoInicial;$('eventoId').dispatchEvent(new Event('change'));}}if(agendaOk)$('mensagemP').hidden=true;void sincronizarDuracoes();
 }catch(e){msg('Não foi possível carregar: '+e.message,'erro');}}
function duracaoMidia(url){
 return new Promise(resolve=>{
  const audio=new Audio();let done=false;const finish=value=>{if(done)return;done=true;clearTimeout(timer);audio.removeAttribute('src');audio.load();resolve(value);};
  const timer=setTimeout(()=>finish(''),8000);
  audio.preload='metadata';audio.onloadedmetadata=()=>{const n=Math.round(audio.duration);finish(Number.isFinite(n)&&n>0?[Math.floor(n/3600),Math.floor(n%3600/60),n%60].map(v=>String(v).padStart(2,'0')).join(':'):'');};
  audio.onerror=()=>finish('');audio.src=url;
 });
}
async function completarDuracoes(dados){
 const candidatos=dados.palestras.filter(p=>p.ativo!==false&&!p.duracao&&p.audio&&(/^https:\/\/audio\.pazqueilumina\.com\.br\//.test(p.audio)||/^\/audio\//.test(p.audio)));
 for(let i=0;i<candidatos.length;i+=6)await Promise.all(candidatos.slice(i,i+6).map(async p=>{const d=await duracaoMidia(p.audio);if(d)p.duracao=d;}));
}
async function sincronizarDuracoes(){
 if(state.dirty||state.formDirty||state.autoSaving||state.statusSaving)return;
 const sha=state.sha, dados=structuredClone(state.dados);
 if(state.sha!==sha||state.dirty||state.formDirty||state.autoSaving||state.statusSaving)return;
 if(!dados.palestras.some((p,i)=>p.duracao!==state.dados.palestras[i]?.duracao||(!p.duracao&&p.youtubeId)))return;
 state.statusSaving=true;render();
 try{const r=await fetchAdminP('/api/admin/palestras',{method:'PUT',credentials:'same-origin',headers:{'Content-Type':'application/json'},body:JSON.stringify({sha,dados,sincronizarDuracoes:true})});const o=await r.json();if(!r.ok||!o.sha)throw new Error(o.erro||'HTTP '+r.status);if(o.sha===sha){if(o.avisoDuracoes)msg(o.avisoDuracoes,'alerta');return;}
 state.dados=o.dados;state.sha=o.sha;state.baseDados=structuredClone(o.dados);state.publicados=new Set(o.dados.palestras.map(p=>p.pid));msg('Durações das gravações atualizadas.','sucesso');acompanharPublicacao(o.commit);
 }catch(e){msg('Sincronização de durações: '+e.message,'erro');}finally{state.statusSaving=false;render();}
}
async function publicar(semConfirmacao=false,interno=false){
 if(!interno&&(state.aba==='nova'||(state.aba==='editar'&&state.selecionado))&&($('arquivoMp3R2').files.length||$('arquivoPdfGithub').files.length))return salvarEEnviar();
 if(state.statusSaving||(state.autoSaving&&!interno)||state.r2Uploading||state.pdfUploading){if(!interno)msg('Aguarde o envio do arquivo terminar.','alerta');return false;}
 if(!state.sha){msg('Cadastro ainda não carregado.','erro');return false;}
 if(state.dados.palestras.some(p=>p.titulo.startsWith('Palestra a revisar — '))){msg('Revise os títulos provisórios das URLs importadas antes de publicar.','erro');return false;}
 if(state.formDirty&&!salvar(false,interno))return false;
 if(!state.dirty)return true;
 if(!semConfirmacao&&!confirm('Enviar as alterações do cadastro ao GitHub?'))return false;
 msg('Enviando cadastro ao GitHub…');
 try{
  let dados=state.dados,sha=state.sha;
  await completarDuracoes(dados);
  for(let tentativa=0;tentativa<2;tentativa++){
   const r=await fetchAdminP('/api/admin/palestras',{method:'PUT',credentials:'same-origin',headers:{'Content-Type':'application/json'},body:JSON.stringify({sha,dados})});
   const o=await r.json().catch(()=>({}));
   if(r.status===409&&interno&&state.autoSaving&&tentativa===0){
    const leitura=await fetchAdminP('/api/admin/palestras',{credentials:'same-origin',cache:'no-store'});
    const atual=await leitura.json().catch(()=>({}));
    if(!leitura.ok||!atual.sha||!Array.isArray(atual.dados?.palestras))throw new Error('Não foi possível recarregar o cadastro para resolver o conflito.');
    dados=mesclarMudancas(dados,state.baseDados,atual.dados);
    sha=atual.sha;
    msg('O cadastro mudou durante o envio. Conciliando alterações sem sobrescrever outros registros…','alerta');
    continue;
   }
   if(!r.ok||!o.sha)throw new Error(o.erro||`HTTP ${r.status}`);
   state.dados=Array.isArray(o.dados?.palestras)?o.dados:dados;state.sha=o.sha;state.baseDados=structuredClone(state.dados);
   state.dirty=false;state.publicados=new Set(state.dados.palestras.map(p=>p.pid));render();
   ultimoCommit=o.commit||'';msg('Cadastro gravado no GitHub.','sucesso');if(!state.autoSaving)acompanharPublicacao(ultimoCommit);
   return true;
  }
  throw new Error('Não foi possível concluir a publicação.');
 }catch(e){render();msg('Publicação não concluída: '+e.message,'erro');return false;}
}
async function excluirPalestra(){
 if(state.resolvendoEvento||state.statusSaving||state.autoSaving||state.r2Uploading||state.pdfUploading)return;
 const pid=state.selecionado,original=state.dados.palestras.find(p=>p.pid===pid);
 if(!original||!state.sha||!state.publicados.has(pid))return;
 if(state.dirty){msg('Salve as alterações pendentes do cadastro antes de excluir.','alerta');return;}
 if(!confirm('Excluir “'+original.titulo+'” ('+pid+') do Acervo? Os arquivos MP3 e PDF serão preservados. Alterações não salvas desta palestra serão descartadas.'))return;
 const novo=structuredClone(state.dados);
 novo.palestras=novo.palestras.filter(p=>p.pid!==pid);
 state.statusSaving=true;render();msg('Excluindo palestra…');
 try{
  await exigirSessaoAdmin();
  const r=await fetchAdminP('/api/admin/palestras',{method:'PUT',credentials:'same-origin',headers:{'Content-Type':'application/json'},body:JSON.stringify({sha:state.sha,dados:novo})});
  const o=await r.json().catch(()=>({}));if(!r.ok||!o.sha)throw new Error(o.erro||`HTTP ${r.status}`);
  state.dados=Array.isArray(o.dados?.palestras)?o.dados:novo;state.sha=o.sha;state.baseDados=structuredClone(state.dados);state.publicados=new Set(state.dados.palestras.map(p=>p.pid));
  limpar(true);msg('Palestra excluída. Arquivos preservados.','sucesso');acompanharPublicacao(o.commit);
 }catch(e){msg('Não foi possível excluir a palestra: '+e.message,'erro');}
 finally{state.statusSaving=false;render();}
}
async function alternarStatus(pid){
 if(state.statusSaving||state.autoSaving||state.r2Uploading||state.pdfUploading)return;
 if(state.dirty||state.formDirty){msg('Há alterações pendentes. Salve e publique essas alterações antes de mudar o status de uma palestra.','alerta');return;}
 if(!state.sha||!state.publicados.has(pid)){msg('Publique primeiro o cadastro desta palestra.','alerta');return;}
 const original=state.dados.palestras.find(p=>p.pid===pid);if(!original)return;
 const desativar=original.ativo!==false;
 if(desativar&&!confirm('Desativar “'+original.titulo+'”? A palestra, seu vídeo, MP3 e PDF deixarão de aparecer no site público. Os arquivos não serão apagados.'))return;
 const novo=structuredClone(state.dados),registro=novo.palestras.find(p=>p.pid===pid);
 registro.ativo=!desativar;
 state.statusSaving=true;render();msg((desativar?'Desativando':'Reativando')+' palestra no GitHub…');
 try{
  const r=await fetchAdminP('/api/admin/palestras',{method:'PUT',credentials:'same-origin',headers:{'Content-Type':'application/json'},body:JSON.stringify({sha:state.sha,dados:novo})});
  const o=await r.json().catch(()=>({}));if(!r.ok||!o.sha)throw new Error(o.erro||`HTTP ${r.status}`);
  state.dados=Array.isArray(o.dados?.palestras)?o.dados:novo;state.sha=o.sha;state.baseDados=structuredClone(state.dados);
  acompanharPublicacao(o.commit);
 }catch(e){msg('Não foi possível alterar o status: '+e.message,'erro');}
 finally{state.statusSaving=false;render();}
}
async function salvarEEnviar(){
 if(state.resolvendoEvento||state.autoSaving||state.statusSaving||state.r2Uploading||state.pdfUploading)return;
 const mp3=$('arquivoMp3R2').files[0],pdf=$('arquivoPdfGithub').files[0];
 if(pdf&&$('materialApresentacao').value==='nao-utiliza'){msg('Altere a classificação antes de enviar um PDF.','erro');return;}
 if(importacaoPendente){
  if(mp3||pdf){msg('Conclua primeiro a importação em lote na aba Importar em lote. Os arquivos selecionados não serão enviados agora.','alerta');return;}
  if(salvar(true,true))msg('Revisão salva na lista. Conclua a importação na aba Importar em lote.','alerta');
  return;
 }
 if(!mp3&&!pdf){
  if(!state.sha){msg('Aguarde o carregamento do cadastro antes de salvar.','erro');return;}
  if(state.dirty&&!confirm('Há alterações ainda não publicadas. Salvar também as alterações pendentes?'))return;
  const eventoSalvo=$('eventoId').value;let salvo=false;
  state.autoSaving=true;render();
  try{
   await exigirSessaoAdmin();
   if(!salvar(true,true))return;
   salvo=await publicar(true,true);
   if(salvo)acompanharPublicacao(ultimoCommit);
  }catch(e){msg('Salvamento não concluído: '+e.message,'erro');}
  finally{state.autoSaving=false;render();if(salvo)avancarPendencia(eventoSalvo);}
  return;
 }
 const eventoSalvo=$('eventoId').value;let salvoCompleto=false;
 const novoNaoPublicado=state.aba==='nova'||(state.aba==='editar'&&state.selecionado&&!state.publicados.has(state.selecionado));
 if(!state.sha){msg('Aguarde o carregamento do cadastro antes de salvar.','erro');return;}
 if(mp3&&!state.r2Ativo){msg('Envio de MP3 indisponível: '+state.r2Erro,'erro');return;}
 if(mp3&&(!/\.mp3$/i.test(mp3.name)||!mp3.size||mp3.size>300*1024*1024)){msg('Selecione um MP3 válido de até 300 MB.','erro');return;}
 if(pdf&&(!/\.pdf$/i.test(pdf.name)||pdf.size<5||pdf.size>20*1024*1024)){msg('Selecione um PDF válido de até 20 MiB.','erro');return;}
 if(state.dirty&&!confirm('Há outras alterações preparadas no Acervo. Para enviar os arquivos, será necessário publicá-las junto com esta palestra. Continuar?'))return;
 state.autoSaving=true;render();
 try{
  await exigirSessaoAdmin();
  if(!salvar(true,true))return;
  if(novoNaoPublicado){
   const registro=state.dados.palestras.find(p=>p.pid===state.selecionado);
   // Apenas palestras novas ficam temporariamente inativas; não ocultar registros já publicados.
   registro.ativo=false;state.dirty=true;
   msg('Etapa 1/3: reservando o ID e publicando o cadastro inicial…');
   if(!await publicar(true,true))return;
  }
  let mp3Ok=!mp3,pdfOk=!pdf;
  if(mp3){msg('Enviando MP3 ao R2…');mp3Ok=await enviarMp3R2();}
  if(pdf&&!sessaoBloqueada){msg('Enviando PDF ao GitHub…');pdfOk=await enviarPdfGithub();}
  const algumEnviado=(mp3&&mp3Ok)||(pdf&&pdfOk),completo=mp3Ok&&pdfOk;
  if(!algumEnviado){
   msg(novoNaoPublicado?'Nenhum arquivo foi enviado. A palestra nova permanece inativa; corrija o erro e tente novamente.':'Nenhum arquivo foi enviado. O cadastro não foi publicado; corrija o erro e tente novamente.','erro');
   return;
  }
  if(!salvar(true,true))throw new Error('Arquivos enviados, mas não foi possível preparar os vínculos. Não reenvie os arquivos já concluídos.');
  if(novoNaoPublicado&&completo){
   state.dados.palestras.find(p=>p.pid===state.selecionado).ativo=true;
   state.dirty=true;
  }
  msg('Vinculando arquivos ao cadastro e publicando no GitHub…');
  if(!await publicar(true,true))throw new Error('Os arquivos enviados permanecem armazenados. Não os reenvie; clique em “Salvar” novamente para concluir os vínculos.');
  const registroFinal=state.dados.palestras.find(p=>p.pid===state.selecionado);
  if(!completo){
   msg('Publicação parcial: os arquivos enviados foram vinculados, mas houve falha em outro envio. Confira os avisos e tente novamente apenas o arquivo pendente.'+(registroFinal?.ativo===false?' A palestra permanece inativa.':''),'alerta');
  }else if(registroFinal?.ativo===false){
   msg('Arquivos enviados e vinculados. A palestra continua inativa; ative-a no Acervo quando estiver pronta.','alerta');
  }else{
   salvoCompleto=true;acompanharPublicacao(ultimoCommit);
  }
 }catch(e){msg('Cadastro ou envio não concluído: '+e.message,'erro');}
 finally{state.autoSaving=false;render();if(salvoCompleto)avancarPendencia(eventoSalvo);}
}
function csvRows(text){const out=[];let row=[],val='',q=false;for(let i=0;i<text.length;i++){const c=text[i];if(q){if(c==='"'&&text[i+1]==='"'){val+='"';i++;}else if(c==='"')q=false;else val+=c;}else if(c==='"')q=true;else if(c===', '){val+=c;}else if(c===','||c===';' ){row.push(val);val='';}else if(c==='\n'){row.push(val.replace(/\r$/,''));out.push(row);row=[];val='';}else val+=c;}if(q)throw Error('Aspas não fechadas no CSV.');if(val||row.length){row.push(val);out.push(row);}return out;}
function parseCSV(text){const lines=csvRows(text.replace(/^\uFEFF/,''));if(lines.length<2)throw Error('CSV sem registros.');const normalize=s=>s.trim().normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase();const cols=lines.shift().map(normalize);const aliases={id:['id'],titulo:['titulo','title'],data:['data','date'],youtube:['video','url do video','urlvideo','youtube','url','url do youtube'],apresentacao:['apresentacao','arquivo','pdf','pptx'],material:['materialapresentacao','material de apresentacao'],serie:['serie'],linkpdf:['linkpdf','link do pdf','urlpdf']};
 const idx=Object.fromEntries(Object.entries(aliases).map(([k,a])=>[k,cols.findIndex(c=>a.includes(c))]));if(idx.titulo<0||idx.youtube<0&&idx.apresentacao<0)throw Error('Cabeçalho precisa de Titulo e Video ou Apresentacao.');
 return lines.filter(x=>x.some(v=>v.trim())).map((x,i)=>{const get=k=>idx[k]<0?'':(x[idx[k]]||'').trim();return {linha:i+2,id:get('id'),titulo:get('titulo'),data:get('data'),youtube:get('youtube'),arquivo:get('apresentacao'),material:get('material'),serie:get('serie'),linkpdf:get('linkpdf')};});}
function importar(items){if(!confirmarDescarte())return;const working=structuredClone(state.dados.palestras);const problems=[],changes=[];let next=Math.max(0,...working.map(p=>Number((p.pid||'').slice(4))||0));
 for(const item of items){const video=PqiVideo.parse(item.youtube||'');if(!video){problems.push(`Linha ${item.linha}: URL inválida`);continue;}
 if(item.data&&!/^\d{4}-\d{2}-\d{2}$/.test(item.data)){problems.push(`Linha ${item.linha}: data inválida`);continue;}
 if(item.arquivo&&(/[\\/]/.test(item.arquivo)||!/\.(ppt|pptx|pdf)$/i.test(item.arquivo))){problems.push(`Linha ${item.linha}: arquivo inválido`);continue;}
 const material=item.material||'',serie=item.serie||'',linkpdf=item.linkpdf||'';
 if(material&&!['possui','nao-utiliza','nao-informado'].includes(material)){problems.push(`Linha ${item.linha}: material de apresentação inválido`);continue;}
 if(serie&&!['temas','doutrina','evangelho','ministerio','parabolas','ultimos-dias'].includes(serie)){problems.push(`Linha ${item.linha}: série inválida`);continue;}
 if(linkpdf&&(linkpdf.length>1500||! /^(https:\/\/|\/)/.test(linkpdf))){problems.push(`Linha ${item.linha}: link PDF inválido`);continue;}
 let p=item.id?working.find(x=>x.pid===item.id):video.key?working.find(x=>PqiVideo.of(x)?.key===video.key):null;
 if(item.id&&!p){problems.push(`Linha ${item.linha}: ID ${item.id} não existe`);continue;}
 if(p&&video.key&&PqiVideo.link(p)&&PqiVideo.of(p).key!==video.key){problems.push(`Linha ${item.linha}: ID e vídeo diferentes`);continue;}
 if(video.key&&working.some(x=>PqiVideo.of(x)?.key===video.key&&x!==p)){problems.push(`Linha ${item.linha}: Vídeo duplicado`);continue;}
 if(!p&&!item.data){problems.push(`Linha ${item.linha}: data obrigatória para novo registro`);continue;}
 if(!p&&!item.titulo){problems.push(`Linha ${item.linha}: título obrigatório para novo registro`);continue;}
 const isNew=!p;if(isNew){p={pid:'PAL-'+String(++next).padStart(4,'0'),titulo:tituloSemPontoFinal(item.titulo),serie:'temas',data:'',dataAproximada:true,youtubeId:'',audio:'',pdf:'',apresentacaoOriginal:'',statusAudio:'sem-fonte',statusPdf:'sem-arquivo',ativo:true};working.push(p);}
 if(item.titulo)p.titulo=tituloSemPontoFinal(item.titulo);if(item.data)p.data=item.data;if(video.url){p.situacaoGravacao='gravada';definirVideo(p,video);if(!p.audio)p.statusAudio=video.id?'pendente':'sem-fonte';}
 if(material)p.materialApresentacao=material;if(serie)p.serie=serie;
 if(linkpdf){p.pdf=linkpdf;p.statusPdf='existente';}
 if(item.arquivo){p.apresentacaoOriginal=item.arquivo;if(!p.pdf)p.statusPdf='pendente';}
 changes.push(`${isNew?'NOVA':'ATUALIZAR'} ${p.pid}: ${p.titulo}`);
 }
 if(problems.length){alert('Importação não aplicada. Corrija os problemas:\n'+problems.slice(0,25).join('\n'));return;}
 if(!changes.length){msg('Nenhuma linha válida encontrada.','alerta');return;}
 if(!confirm(`Prévia da importação (${changes.length} linhas):\n\n${changes.slice(0,18).join('\n')}${changes.length>18?'\n…':''}\n\nAplicar à lista para revisão? A publicação ocorrerá ao confirmar a importação.`))return;
 state.dados.palestras=working;importacaoPendente=true;state.dirty=true;state.formDirty=false;state.selecionado=null;state.aba='importar';$('formP').reset();atualizarLinkYoutube();$('centroId').value='';$('pid').value=novoId();$('eventoId').value='';atualizarVinculoAgenda();atualizarAbas();render();msg(`${changes.length} linhas preparadas. Confira os registros e clique em Confirmar importação quando estiver pronto.`, 'alerta');
}
function valoresExportacao(p){return [p.pid,p.titulo,p.data,PqiVideo.link(p),p.materialApresentacao||'nao-informado',p.serie,p.pdf];}
function baixarCSV(rows,nome){
 if(!rows.length){msg('Nenhuma palestra corresponde aos filtros atuais.','alerta');return;}
 const escape=v=>'"'+String(v??'').replace(/"/g,'""')+'"';
 const lines=[['ID','Titulo','Data','URL do vídeo','MaterialApresentacao','Serie','LinkPDF'].join(',')];
 for(const p of rows)lines.push(valoresExportacao(p).map(escape).join(','));
 const url=URL.createObjectURL(new Blob(['\uFEFF'+lines.join('\r\n')],{type:'text/csv;charset=utf-8'}));
 const a=document.createElement('a');a.href=url;a.download=nome;a.click();setTimeout(()=>URL.revokeObjectURL(url),5000);
}
function exportar(){baixarCSV(state.dados.palestras,'palestras-com-ids.csv');}

function exportarPdf(){
 const rows=palestrasVisiveis();if(!rows.length)return;
 const w=window.open('','_blank');if(!w){msg('Permita a abertura da janela de impressão.','alerta');return;}
 const doc=w.document;const emissao=new Date();const filtroNome=$('filtroP').selectedOptions[0].textContent.trim();const dataNome=emissao.toLocaleDateString('pt-BR').replace(/\//g,'-');const nomeRelatorio=['Paz que Ilumina','Acervo de Palestras',...(filtroNome==='Todas'?[]:[filtroNome]),dataNome].join(' - ');doc.title=nomeRelatorio;doc.documentElement.lang='pt-BR';
 const style=doc.createElement('style');style.textContent="@page{size:A4 portrait;margin:12mm;@bottom-right{content:\"Página \" counter(page) \" de \" counter(pages);font:9pt Arial;color:#526779}}*{box-sizing:border-box}body{font:10pt Arial,sans-serif;color:#17354d;margin:24px auto;padding:0 24px;max-width:794px;background:#fff}h1{font:bold 23pt Georgia;margin:0 0 5px;color:white}h2{font-size:13pt;margin:0 0 8px;color:#e6c58b}p{margin:5px 0;color:#fff}header{background:#17354d;border-bottom:4px solid #b18a48;padding:18px 22px;margin-bottom:18px;border-radius:8px}table{width:100%;border-collapse:collapse;table-layout:fixed;font-size:9pt}thead{display:table-header-group}th{text-align:left;background:#17354d;color:#fff}td,th{border-bottom:1px solid #d5dfe6;padding:7px 5px;vertical-align:top;overflow-wrap:anywhere}td:first-child{white-space:nowrap;font-size:8pt}td:nth-child(6){white-space:nowrap;overflow-wrap:normal}tbody tr:nth-child(even){background:#edf2f7}tr{break-inside:avoid}a{color:inherit}.toolbar{display:flex;justify-content:flex-end;margin-bottom:14px}button{background:#17354d;color:white;border:0;border-radius:6px;padding:10px 16px;font-weight:bold;cursor:pointer}@media print{*{-webkit-print-color-adjust:exact;print-color-adjust:exact}body{margin:0;padding:0;max-width:none}.toolbar{display:none}header{padding:12px 16px}td,th{padding:5px 4px}table{font-size:8pt}}";doc.head.append(style);
 const add=(parent,tag,value)=>{const el=doc.createElement(tag);if(value!==undefined)el.textContent=value;parent.append(el);return el;};
 const toolbar=add(doc.body,'div');toolbar.className='toolbar';const button=add(toolbar,'button','Imprimir / Salvar PDF');button.onclick=()=>{doc.title=nomeRelatorio;w.focus();w.print();};
 const header=add(doc.body,'header');add(header,'h1','Paz que Ilumina');add(header,'h2','Acervo de palestras');
 add(header,'p','Emitido em '+emissao.toLocaleString('pt-BR')+' · '+rows.length+' palestra(s)');
 add(header,'p','Filtro: '+$('filtroP').selectedOptions[0].textContent+' · Pesquisa: '+($('buscaP').value||'Todas')+' · Ordem: '+(state.ordemDesc?'Decrescente':'Crescente'));
 const table=add(doc.body,'table'),cg=add(table,'colgroup');[10,27,10,16,13,11,13].forEach(n=>add(cg,'col').style.width=n+'%');
 const tr=add(add(table,'thead'),'tr');['ID','Título','Data','URL do vídeo','Material de apresentação','Série','Link PDF'].forEach(v=>add(tr,'th',v));
 const body=add(table,'tbody');for(const p of rows){const tr=add(body,'tr');valoresExportacao(p).forEach(v=>add(tr,'td',String(v??'')));}
 w.focus();
}

function exportarFiltrado(){baixarCSV(palestrasVisiveis(),'palestras-'+$('filtroP').value+'.csv');}
$('fecharMensagemP').addEventListener('click',()=>{ $('mensagemP').hidden=true; });
$('situacaoAgenda').addEventListener('change',()=>{if($('situacaoAgenda').value!=='vinculada')$('eventoId').value='';atualizarVinculoAgenda();});
$('eventoId').addEventListener('change',()=>{$('situacaoAgenda').value=$('eventoId').value?'vinculada':'pendente';atualizarVinculoAgenda();const e=eventoDaAgenda($('eventoId').value);if(e&&!state.selecionado){$('titulo').value=formatarTituloSite(e.titulo);state.tituloEditado=true;if(!$('youtube').value.trim()){const video=PqiVideo.parse(e.link||'');if(video?.url){$('youtube').value=video.url;atualizarLinkYoutube();}}}});
let eventoRetroId='',eventoRetroOcupado=false;
function abrirEventoRetro(){
 const d=$('modalEventoRetro');if(d.open)return;
 if(state.autoSaving||state.statusSaving||state.r2Uploading||state.pdfUploading){msg('Aguarde a conclusão da operação atual.','alerta');return;}
 const p=eventoDaAgenda($('eventoId').value);
 $('retroTitulo').value=$('titulo').value;
 $('retroData').value=p?.data||$('data').value;
 $('retroHora').value='';
 const c=$('retroCentro');c.replaceChildren(...Array.from($('centroId').options,o=>o.cloneNode(true)));
 if(!Array.from(c.options).some(o=>o.value==='instagram'))c.add(new Option('Instagram','instagram'));
 c.value=p?.localId||$('centroId').value;
 $('retroAproximada').hidden=$('aproximada').value!=='sim'||!!p;
 $('retroErro').hidden=true;eventoRetroId='evt-'+crypto.randomUUID();d.showModal();
}
function erroRetro(s){$('retroErro').textContent=s;$('retroErro').hidden=false;}
async function criarEventoRetro(e){
 e.preventDefault();if(eventoRetroOcupado)return;
 const form=$('formEventoRetro');if(!form.reportValidity())return;
 const c=$('retroCentro'),id=c.value,titulo=$('retroTitulo').value.trim(),data=$('retroData').value,horario=$('retroHora').value;
 if(!titulo){erroRetro('Informe o título.');return;}
 const hoje=new Date();const hojeLocal=hoje.getFullYear()+'-'+String(hoje.getMonth()+1).padStart(2,'0')+'-'+String(hoje.getDate()).padStart(2,'0');
 if(data>hojeLocal){erroRetro('Informe uma data de hoje ou anterior.');return;}
 const virtual=['youtube','instagram'].includes(id);
 const evento={id:eventoRetroId,titulo:normalizarTituloCadastro(titulo),data,horario,local:virtual?(id==='youtube'?'YouTube':'Instagram'):c.selectedOptions[0].textContent,...(virtual?{}:{localId:id})};
 eventoRetroOcupado=true;$('retroCriar').disabled=true;$('retroCancelar').disabled=true;$('retroFechar').disabled=true;$('retroErro').hidden=true;$('retroCriar').textContent='Criando evento…';
 try{
  await exigirSessaoAdmin();
  const r=await fetchAdminP('/api/admin/agenda',{credentials:'same-origin',cache:'no-store'});const o=await r.json().catch(()=>({}));
  if(!r.ok||!o.sha||!Array.isArray(o.agenda))throw Error(o.erro||'Agenda indisponível.');
  const anterior=o.agenda.find(x=>x.id===evento.id);
  if(anterior&&['titulo','data','horario','local'].some(k=>anterior[k]!==evento[k]))throw Error('O evento já foi criado com outros dados. Feche a janela e selecione o evento existente.');
  if(!anterior){
   const w=await fetchAdminP('/api/admin/agenda',{method:'PUT',credentials:'same-origin',headers:{'Content-Type':'application/json'},body:JSON.stringify({sha:o.sha,agenda:[...o.agenda,evento]})});
   const z=await w.json().catch(()=>({}));if(!w.ok||!z.ok)throw Error(z.erro||'Não foi possível confirmar a criação. Tente novamente para conferir o registro.');
  }
  state.agenda=anterior?o.agenda:[...o.agenda,evento];state.agendaDisponivel=true;preencherOpcoesAgenda();
  $('eventoId').value=evento.id;$('situacaoAgenda').value='vinculada';atualizarVinculoAgenda();state.formDirty=true;
  $('modalEventoRetro').close();msg('Evento publicado na Agenda e selecionado na palestra. Clique em Salvar para gravar o vínculo e as demais alterações.','sucesso');
 }catch(err){erroRetro(err.message+' Os dados da palestra foram mantidos.');}
 finally{eventoRetroOcupado=false;$('retroCriar').disabled=false;$('retroCancelar').disabled=false;$('retroFechar').disabled=false;$('retroCriar').textContent='Criar e Vincular Evento';}
}
$('criarEventoHistorico').addEventListener('click',abrirEventoRetro);
$('formEventoRetro').addEventListener('submit',criarEventoRetro);
for(const id of ['retroCancelar','retroFechar'])$(id).addEventListener('click',()=>{if(!eventoRetroOcupado)$('modalEventoRetro').close();});
$('modalEventoRetro').addEventListener('cancel',e=>{if(eventoRetroOcupado)e.preventDefault();});
$('youtube').addEventListener('input',atualizarLinkYoutube);$('youtube').addEventListener('change',atualizarLinkYoutube);
function iniciarPdfCompartilhado(){
 const ids=['buscaPdfCompartilhado','abrirPdfCompartilhado','fecharPdfCompartilhado','cancelarPdfCompartilhado','modalPdfCompartilhado','resultadosPdfCompartilhado','totalPdfCompartilhado'];
 if(ids.some(id=>!$(id))){if($('abrirPdfCompartilhado'))$('abrirPdfCompartilhado').disabled=true;return;}
 $('buscaPdfCompartilhado').addEventListener('input',atualizarListaPdfCompartilhado);
 $('abrirPdfCompartilhado').addEventListener('click',abrirPdfCompartilhado);
 for(const id of ['fecharPdfCompartilhado','cancelarPdfCompartilhado'])$(id).addEventListener('click',()=>$('modalPdfCompartilhado').close());
}
$('formP').addEventListener('submit',e=>{e.preventDefault();salvarEEnviar();});$('formP').addEventListener('input',e=>{if(e.target.id==='titulo')state.tituloEditado=true;if(!['arquivoMp3R2','arquivoPdfGithub','buscaPdfCompartilhado','origemPdfCompartilhado'].includes(e.target.id))state.formDirty=true;});$('formP').addEventListener('change',e=>{if(!['arquivoMp3R2','arquivoPdfGithub','buscaPdfCompartilhado','origemPdfCompartilhado'].includes(e.target.id))state.formDirty=true;});
 $('fecharStatusAudioR2').addEventListener('click',()=>{$('avisoAudioR2').hidden=true;});
 $('fecharStatusPdfGithub').addEventListener('click',()=>{$('avisoPdfGithub').hidden=true;});
 $('arquivoMp3R2').addEventListener('change',()=>{$('statusAudioR2').className='upload-r2-status';atualizarUploadR2();});
 $('materialApresentacao').addEventListener('change',()=>{if($('materialApresentacao').value==='nao-utiliza'&&$('arquivoPdfGithub').files.length){if(!confirm('Descartar a seleção do PDF ainda não enviado?')){$('materialApresentacao').value='nao-informado';atualizarUploadPdf();return;}limparSelecaoPdf();}atualizarUploadPdf();});
 $('arquivoPdfGithub').addEventListener('change',()=>{$('statusPdfGithub').className='upload-r2-status';atualizarUploadPdf();});$('cancelarP').addEventListener('click',descartarFormulario);$('excluirP').addEventListener('click',excluirPalestra);$('abaEditar').addEventListener('click',()=>trocarAba('editar'));$('abaNova').addEventListener('click',()=>trocarAba('nova'));$('abaImportar').addEventListener('click',()=>trocarAba('importar'));$('confirmarImportacaoP').addEventListener('click',async()=>{
 if(!importacaoPendente||!state.dirty||state.autoSaving||state.statusSaving||state.r2Uploading||state.pdfUploading)return;
 if(!confirm('Confirmar a importação e publicar os registros revisados no site?'))return;
 state.autoSaving=true;render();
 try{
  await exigirSessaoAdmin();
  if(await publicar(true,true)){importacaoPendente=false;acompanharPublicacao(ultimoCommit);}
 }catch(e){msg('Importação não concluída: '+e.message,'erro');}
 finally{state.autoSaving=false;render();}
});$('buscaP').addEventListener('input',render);$('filtroP').addEventListener('change',()=>{state.eventoParaVincular=null;somenteAtivas=false;somentePendencias=false;$('avisoFiltroPendencia').hidden=true;render();});
$('ordenarP').addEventListener('click',()=>{
 state.ordemDesc=!state.ordemDesc;
 const botao=$('ordenarP');
 const descricao=state.ordemDesc?'Mais recentes primeiro. Clique para mostrar as mais antigas primeiro.':'Mais antigas primeiro. Clique para mostrar as mais recentes primeiro.';
 botao.setAttribute('aria-pressed',String(state.ordemDesc));
 botao.setAttribute('aria-label',descricao);
 botao.title=descricao;
 render();
});
$('exportarFiltradoP').addEventListener('click',exportarFiltrado);$('exportarPdfP').addEventListener('click',exportarPdf);
 $('csvP').addEventListener('change',async e=>{const f=e.target.files[0];if(!f)return;try{importar(parseCSV(await f.text()));}catch(err){msg('CSV inválido: '+err.message,'erro');}e.target.value='';});$('exportarP').addEventListener('click',exportar);
$('colarP').addEventListener('click',()=>{$('urlsP').hidden=!$('urlsP').hidden;$('aplicarUrlsP').hidden=$('urlsP').hidden;$('rotuloUrlsP').hidden=$('urlsP').hidden;});
$('aplicarUrlsP').addEventListener('click',()=>{const urls=$('urlsP').value.split(/\r?\n/).map(x=>x.trim()).filter(Boolean);const items=urls.map((url,i)=>({linha:i+1,id:'',titulo:'',data:'',youtube:url,arquivo:''}));
 // URLs novas precisam de título; gerar rascunho a partir do identificador, para revisão manual obrigatória.
 for(const it of items){const id=PqiVideo.parse(it.youtube)?.key;it.titulo=id?'Palestra a revisar — '+id:'';}
 importar(items);});
window.addEventListener('beforeunload',e=>{if(state.resolvendoEvento||state.dirty||state.formDirty||state.r2Uploading||state.pdfUploading||state.autoSaving||state.statusSaving||$('arquivoMp3R2').files.length||$('arquivoPdfGithub').files.length){e.preventDefault();e.returnValue='';}});const paramsP=new URLSearchParams(location.search);const inicioInicial=paramsP.get('inicio')||'';const fimInicial=paramsP.get('fim')||'';let somenteAtivas=paramsP.get('ativas')==='1'||['pdfPendente','materialNaoInformado'].includes(paramsP.get('filtro'));let somentePendencias=paramsP.get('pendencia')==='1';document.querySelectorAll('[data-filtro]').forEach(b=>b.addEventListener('click',()=>{$('buscaP').value='';$('filtroP').value=b.dataset.filtro;$('filtroP').dispatchEvent(new Event('change'));$('tituloAcervo').scrollIntoView({block:'nearest',behavior:'smooth'});}));const filtroInicial=paramsP.get('filtro');if(somentePendencias)$('avisoFiltroPendencia').hidden=false;if(['semAcervo','semGravacao','naoGravadas','semAudio','semDuracao','semVideo','semPdf','pdfPendente','materialNaoInformado','comAgenda','semAgenda','online','possivelAgenda','dataAproximada','vinculoProblema','divergenciaData','vinculoInvalido'].includes(filtroInicial))$('filtroP').value=filtroInicial;carregarCentros().catch(()=>{}).then(carregar);consultarR2();
iniciarPdfCompartilhado();


document.getElementById('limparMp3Orfaos')?.addEventListener('click',async()=>{
 const botao=$('limparMp3Orfaos');
 if(state.dirty||state.formDirty||state.autoSaving||state.r2Uploading||state.pdfUploading){msg('Salve ou descarte as alterações antes de verificar os MP3.','alerta');return;}
 botao.disabled=true;
 try{
  await exigirSessaoAdmin();
  const {arquivos,protegidos=[]}=await enviarJsonR2({acao:'listar-orfaos'});
  if(protegidos.length)alert('MP3 PAL legados sem vínculo (preservados): '+protegidos.length+'\n'+protegidos.map(o=>o.key).join('\n'));
  if(!arquivos.length){alert('Nenhum MP3 órfão elegível para limpeza. Arquivos enviados nas últimas 24 horas são preservados.');return;}
  const lote=arquivos.slice(0,100);
  if(!confirm('MP3 sem vínculo encontrados: '+arquivos.length+'\n\n'+lote.map(o=>o.key+' — '+(o.tamanho/1048576).toFixed(1)+' MB').join('\n')+'\n\nExcluir definitivamente estes '+lote.length+' arquivos?'))return;
  const resultado=await enviarJsonR2({acao:'excluir-orfaos',arquivos:lote});
  msg('MP3 órfãos excluídos: '+resultado.excluidos.length+'. Preservados após nova verificação: '+resultado.ignorados.length+'.','sucesso');
  alert('Excluídos: '+resultado.excluidos.length+'; preservados: '+resultado.ignorados.length+'.');
 }catch(e){msg('Falha na limpeza: '+e.message,'erro');alert('Falha na limpeza: '+e.message);}
 finally{botao.disabled=false;}
});

document.getElementById('localizarMp3R2')?.addEventListener('click',async()=>{
 const pid=state.selecionado, botao=$('localizarMp3R2');
 if(!pid||!state.publicados.has(pid)){msg('Salve primeiro a palestra.','alerta');return;}
 if(state.autoSaving||state.r2Uploading||state.pdfUploading)return;
 botao.disabled=true;
 try{
  const r=await enviarJsonR2({acao:'localizar',pid});
  if(state.selecionado!==pid)return;
  if(!r.encontrado){msg('Nenhum MP3 encontrado no R2 para '+pid+'.','alerta');return;}
  const outros=r.vinculados.filter(p=>p.pid!==pid);
  if(!confirm('MP3 encontrado: '+new URL(r.url).pathname.split('/').pop()+' ('+(r.tamanho/1048576).toFixed(1)+' MB).'+(outros.length?' Já vinculado a: '+outros.map(p=>p.pid+' — '+p.titulo).join('; ')+'.':'')+' Confirme que o áudio corresponde ao vídeo atual antes de vincular. Continuar?'))return;
  definirAudio(r.url);$('audio').dispatchEvent(new Event('input',{bubbles:true}));state.formDirty=true;
  msg('MP3 localizado. Clique em Salvar para confirmar o vínculo.','alerta');
 }catch(e){msg(e.message,'erro');}finally{botao.disabled=false;}
});

$('audio').addEventListener('input',atualizarUploadR2);

$('corrigirTrocaMp3')?.addEventListener('click',async()=>{
 const pid=state.selecionado,botao=$('corrigirTrocaMp3');
 if(!pid||state.dirty||state.formDirty||state.autoSaving||state.r2Uploading||state.pdfUploading||$('arquivoMp3R2').files.length||$('arquivoPdfGithub').files.length){msg('Salve ou descarte as alterações primeiro.','alerta');return;}
 const desejado=prompt('Código do MP3 desejado para '+pid+':',pid.replace('PAL-','ARQ-'));
 if(!desejado)return;
 const entrada=desejado.trim().toUpperCase();
 const codigo=/^(?:(?:PAL|PAU|ARQ)-?\s*)?\d+(?:\.MP3)?$/.test(entrada)?'PAL-'+entrada.replace(/^(PAL|PAU|ARQ)-?\s*/,'').replace(/\.MP3$/,'').padStart(4,'0'):'';
 if(codigo!==pid){alert('Para corrigir os nomes físicos, informe o código do MP3 correspondente à palestra atual: '+pid+'.');return;}
 const chaveAudio=p=>{try{const u=new URL(p.audio);return u.origin==='https://audio.pazqueilumina.com.br'?decodeURIComponent(u.pathname):'';}catch{return '';}};
 const atual=state.dados.palestras.find(p=>p.pid===pid);
 const caminho=chaveAudio(atual||{});
 const prefixo=caminho.startsWith('/teste-admin/')?'/teste-admin/':'/';
 if([prefixo+pid+'.mp3',prefixo+pid.replace('PAL-','ARQ-')+'.mp3'].includes(caminho)){alert('O MP3 já possui o código correto.');return;}
 const id=caminho.match(/\/((?:PAL|ARQ)-\d{4,})\.mp3$/)?.[1]?.replace('ARQ-','PAL-');
 const outra=state.dados.palestras.find(p=>p.pid===id);
 if(!id||!outra||![prefixo+pid+'.mp3',prefixo+pid.replace('PAL-','ARQ-')+'.mp3'].includes(chaveAudio(outra))){alert('Não foi encontrada uma inversão recíproca. Nenhum arquivo foi alterado.');return;}
 if(!confirm('Corrigir os arquivos de '+pid+' e '+id+'? Cada palestra manterá seu áudio atual, com o nome físico correto. Serão mantidas cópias de recuperação.'))return;
 botao.disabled=true;state.r2Uploading=true;const rotulo=botao.textContent;botao.textContent='Trocando MP3…';
 try{const r=await enviarJsonR2({acao:'corrigir-troca',pid,outro:id,confirmar:true});if(!r.ok||!r.commit)throw new Error('A API não confirmou a troca.');state.r2Uploading=false;alert('Troca concluída. Commit: '+r.commit+'. Aguarde o deploy antes de atualizar.');msg('Troca concluída. Aguarde o deploy.','alerta');}
 catch(e){alert('Não foi possível confirmar a troca: '+e.message);msg(e.message,'erro');}finally{state.r2Uploading=false;botao.disabled=false;botao.textContent=rotulo;}
});


