'use strict';
const $ = id => document.getElementById(id);
const API = '/api/admin/locais';
let publicando=false;
function bloquearEnvio(ativo){$('formLocal').inert=ativo;$('listaLocais').inert=ativo;for(const id of ["novoLocal","guardarCoordenadas","verificarLocais"])$(id).disabled=ativo;}

const estado = { locais: [], sha: null, selecionado: null, alterado: false, formularioAlterado: false, verificacao: new Map(), verificando: false, verificadosNaRodada: 0, pendentesNovos: new Set(), filtroErros: false, filtroSemCoordenadas:false, sugestaoCoordenadas: null };
const CHAVE_VERIFICACAO='pazqueilumina-locais-verificacao-v1';
const campos = { nome:'nomeLocal', endereco:'enderecoLocal', bairro:'bairroLocal', cidade:'cidadeLocal', uf:'ufLocal', maps:'mapsLocal', latitude:'latitudeLocal', longitude:'longitudeLocal', kmIdaVolta:'kmIdaVoltaLocal' };
const normalizar = s => String(s || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLocaleLowerCase('pt-BR').trim().replace(/\s+/g, ' ');
const slug = s => normalizar(s).replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '').slice(0, 60) || 'local';
/* Municípios por UF: dados oficiais do IBGE, consultados somente ao selecionar a UF.
 * A digitação manual preserva cadastros legados e permite trabalhar se a API estiver indisponível. */
const cidadesPorUF=new Map();
let consultaCidades=0;
const CIDADE_MANUAL='__manual__';
function cidadeDoFormulario(){
 return $('cidadeLocalManual').disabled ? $('cidadeLocal').value : $('cidadeLocalManual').value.trim();
}
function modoCidadeManual(ativar,valor=''){
 const input=$('cidadeLocalManual');
 input.hidden=!ativar;
 input.disabled=!ativar;
 input.required=ativar;
 input.value=ativar?valor:'';
}
function reiniciarCidades(){
 ++consultaCidades;
 $('cidadeLocal').replaceChildren(new Option('Selecione o estado primeiro',''));
 $('cidadeLocal').disabled=true;
 modoCidadeManual(false);
 $('ajudaCidadeLocal').textContent='Selecione o estado para carregar as cidades.';
}
async function carregarCidadesUF(uf,cidadeAnterior=''){
 const consulta=++consultaCidades,select=$('cidadeLocal');
 select.replaceChildren(new Option(uf?'Carregando cidades…':'Selecione o estado primeiro',''));
 select.disabled=true;
 modoCidadeManual(false);
 $('ajudaCidadeLocal').textContent=uf?'Consultando municípios do IBGE…':'Selecione o estado para carregar as cidades.';
 if(!uf)return;
 try{
  let cidades=cidadesPorUF.get(uf);
  if(!cidades){
   const resposta=await fetch('https://servicodados.ibge.gov.br/api/v1/localidades/estados/'+encodeURIComponent(uf)+'/municipios?orderBy=nome',{mode:'cors'});
   if(!resposta.ok)throw new Error('IBGE indisponível');
   const dados=await resposta.json();
   if(!Array.isArray(dados)||!dados.length)throw new Error('Lista de municípios vazia');
   cidades=[...new Set(dados.map(x=>x?.nome).filter(x=>typeof x==='string'&&x.length>0&&x.length<=180))].sort((a,b)=>a.localeCompare(b,'pt-BR'));
   if(!cidades.length)throw new Error('Nenhum município válido');
   cidadesPorUF.set(uf,cidades);
  }
  if(consulta!==consultaCidades)return;
  select.replaceChildren(new Option('Selecione a cidade',''));
  for(const nome of cidades)select.add(new Option(nome,nome));
  select.add(new Option('Outra cidade (digitar)',CIDADE_MANUAL));
  select.disabled=false;
  if(cidadeAnterior){
   const encontrada=cidades.find(nome=>normalizar(nome)===normalizar(cidadeAnterior));
   if(encontrada)select.value=encontrada;
   else{select.value=CIDADE_MANUAL;modoCidadeManual(true,cidadeAnterior);}
  }
  $('ajudaCidadeLocal').textContent='Municípios do IBGE. Se necessário, escolha “Outra cidade (digitar)”.';
 }catch{
  if(consulta!==consultaCidades)return;
  select.replaceChildren(new Option('Digitar cidade manualmente',CIDADE_MANUAL));
  select.disabled=false;
  select.value=CIDADE_MANUAL;
  modoCidadeManual(true,cidadeAnterior);
  $('ajudaCidadeLocal').textContent='Não foi possível consultar o IBGE. Digite a cidade para continuar.';
 }
}
function mensagem(t, classe='') { $('mensagemTexto').textContent=t; $('mensagemLocais').className='mensagem' + (classe?' '+classe:''); $('mensagemLocais').hidden=false; }
function atualizarResumo() {
  $('totalLocais').textContent=estado.locais.length;
  $('situacaoLocais').textContent=estado.alterado?'Não publicado':'Atualizado';
  $('situacaoLocais').style.color=estado.alterado?'#94691f':'#3a795e';
  $('tentarLocais').hidden=!estado.alterado;$('tentarLocais').disabled=publicando||!estado.sha;$('salvarLocal').disabled=publicando||!estado.sha;
  $('cartaoSituacaoLocais').classList.toggle('pendente',estado.alterado);
  atualizarResumoVerificacao();
}

const assinaturaLocal=l=>[l.nome,l.endereco,l.bairro,l.cidade,l.uf,l.maps,l.latitude,l.longitude].map(normalizar).join('|');
function resultadoLocal(l){
 // A confirmação do endereço é distinta da origem das coordenadas.
 if(l.latitude&&l.longitude&&l.verificacaoEndereco==='responsavel')
  return {assinatura:assinaturaLocal(l),status:'endereco-conferido',fonte:'Responsável',
   motivo:'Correspondência entre endereço e coordenadas conferida no mapa pelo responsável.',
   latitude:Number(l.latitude),longitude:Number(l.longitude),verificadoEm:0};
 // A origem publicada prevalece sobre o histórico local anterior.
 if(l.latitude&&l.longitude&&l.verificacaoCoordenadas){
  const osm=l.verificacaoCoordenadas==='osm';
  return {assinatura:assinaturaLocal(l),status:osm?'ok':'conferido',
   fonte:osm?'OpenStreetMap':'Responsável',
   motivo:osm?'Coordenadas obtidas por verificação exata do OpenStreetMap.':'Coordenadas conferidas no mapa pelo responsável.',
   latitude:Number(l.latitude),longitude:Number(l.longitude),verificadoEm:0};
 }
 const r=estado.verificacao.get(l.id);
 return r&&r.assinatura===assinaturaLocal(l)?r:null;
}

/* Histórico local: sem consultar serviços de mapas ao abrir a página.
 * Não persistir coordenadas de serviços com restrições de armazenamento (ArcGIS). */
function salvarHistoricoVerificacao(){
 try{
  const itens=estado.locais.map(l=>{
   const r=resultadoLocal(l);
   if(l.verificacaoCoordenadas||l.verificacaoEndereco||!r||r.status==='pendente')return null;
   const item={id:l.id,assinatura:r.assinatura,status:r.status,motivo:r.motivo||'',
    fonte:r.fonte||'',verificadoEm:r.verificadoEm||Date.now(),nomeLocalizado:!!r.nomeLocalizado};
   if(['OpenStreetMap','Google Maps','Cadastro'].includes(r.fonte)&&
      Number.isFinite(r.latitude)&&Number.isFinite(r.longitude)){
    item.latitude=r.latitude;item.longitude=r.longitude;
   }
   return item;
  }).filter(Boolean);
  localStorage.setItem(CHAVE_VERIFICACAO,JSON.stringify({itens}));
 }catch{/* Navegador pode bloquear armazenamento; verificação manual continua funcionando. */}
}
function restaurarHistoricoVerificacao(){
 estado.verificacao.clear();
 try{
  const salvo=JSON.parse(localStorage.getItem(CHAVE_VERIFICACAO)||'null');
  if(!Array.isArray(salvo?.itens))return;
  const permitidos=new Set(['ok','aproximado','manual','link','erro','conferido','divergente']);
  for(const r of salvo.itens.slice(0,500)){
   if(!r||typeof r.id!=='string'||!permitidos.has(r.status))continue;
   const l=estado.locais.find(x=>x.id===r.id);
   if(!l||l.verificacaoCoordenadas||l.verificacaoEndereco||r.assinatura!==assinaturaLocal(l))continue;
   const item={assinatura:r.assinatura,status:r.status,
    motivo:typeof r.motivo==='string'?r.motivo.slice(0,180):'',
    fonte:typeof r.fonte==='string'?r.fonte.slice(0,60):'',
    nomeLocalizado:!!r.nomeLocalizado,
    verificadoEm:Number.isFinite(r.verificadoEm)?r.verificadoEm:0};
   if(['OpenStreetMap','Google Maps','Cadastro'].includes(item.fonte)&&
      Number.isFinite(r.latitude)&&Number.isFinite(r.longitude)){
    item.latitude=r.latitude;item.longitude=r.longitude;
   }
   estado.verificacao.set(r.id,item);
  }
 }catch{/* Histórico corrompido não impede acesso ao cadastro. */}
}

/* Só coordenadas OSM exatas, conferidas pelo verificador, podem ser preparadas.
   ArcGIS não permite armazenamento nesta modalidade de consulta. */
function locaisComCoordenadasConfirmadas(){
 return estado.locais.filter(l=>{
  const r=resultadoLocal(l);
  return !l.verificacaoCoordenadas&&r?.status==='ok'&&r.fonte==='OpenStreetMap'&&
   Number.isFinite(r.latitude)&&Number.isFinite(r.longitude)&&
   r.latitude>=-34&&r.latitude<=6&&r.longitude>=-75&&r.longitude<=-33&&
   ((!l.latitude&&!l.longitude)||
    (Number(l.latitude)===r.latitude&&Number(l.longitude)===r.longitude));
 });
}
function prepararCoordenadasConfirmadas(){
 if(publicando||estado.verificando||estado.formularioAlterado){
  mensagem('Conclua a verificação e salve ou descarte as alterações do formulário antes de preparar coordenadas.','alerta');
  return;
 }
 const candidatos=locaisComCoordenadasConfirmadas();
 if(!candidatos.length)return;
 if(!confirm('Preparar as coordenadas ou confirmação de '+candidatos.length+' local(is) verificado(s) no OpenStreetMap? Confirme para salvar as coordenadas verificadas no cadastro.'))return;
 const fmt=n=>Number(n).toFixed(7).replace(/0+$/,'').replace(/\.$/,'');
 for(const l of candidatos){
  const r=resultadoLocal(l);
  if(!l.latitude&&!l.longitude){l.latitude=fmt(r.latitude);l.longitude=fmt(r.longitude);}
  l.verificacaoCoordenadas='osm';
  estado.verificacao.delete(l.id);
  estado.pendentesNovos.delete(l.id);
  if(estado.selecionado===l.id){
   $('latitudeLocal').value=l.latitude;$('longitudeLocal').value=l.longitude;
  }
 }
 estado.alterado=true;
 salvarHistoricoVerificacao();
 renderizar();
 publicar();
}
function atualizarResumoVerificacao(){
 const resultados=estado.locais.map(resultadoLocal);
 // Conferência humana de coordenadas não comprova, por si só, o endereço.
 const avaliados=resultados.filter(r=>r&&r.status!=='pendente'&&r.status!=='conferido').length;
 const erros=resultados.filter(r=>['erro','divergente'].includes(r?.status)).length;
 const aproximados=resultados.filter(r=>r?.status==='aproximado').length;
 const pendencias=estado.locais.filter((l,i)=>!resultados[i]||['pendente','conferido'].includes(resultados[i].status));
 const pendentes=pendencias.length;
 $('errosLocais').textContent=avaliados?String(erros):(estado.locais.length===0?'0':'—');
 const ultima=Math.max(0,...resultados.map(r=>r?.verificadoEm||0));
 const quando=ultima?' · Última: '+new Date(ultima).toLocaleDateString('pt-BR',{day:'2-digit',month:'2-digit',year:'numeric'}):'';
 const listaPendencias=$('pendenciasEnderecosLocais');
 listaPendencias.replaceChildren();
 listaPendencias.hidden=!pendencias.length;
 if(pendencias.length){
  const titulo=document.createElement('strong');titulo.textContent=pendentes===1?'1 endereço pendente de verificação':pendentes+' endereços pendentes de verificação';
  const lista=document.createElement('ul');
  for(const l of pendencias){
   const r=resultadoLocal(l),item=document.createElement('li');
   const motivo=r?.status==='conferido'?'Endereço sem confirmação; coordenadas já conferidas.'
    :r?.status==='pendente'?(r.motivo||'Consulta não concluída.')
    :'Endereço ainda não verificado.';
   item.textContent=l.nome+' — '+motivo;
   lista.append(item);
  }
  listaPendencias.append(titulo,lista);
 }
 $('statusVerificacaoLocais').textContent=estado.verificando
  ?'Verificando… '+estado.verificadosNaRodada+' de '+estado.locais.length+' · '+avaliados+' resultado(s) de endereço'
  :!estado.locais.length?'Nenhum local cadastrado'
  :!avaliados?'Sem verificação de endereço registrada'
  :pendentes?avaliados+' de '+estado.locais.length+' endereços avaliados'+quando
  :avaliados+' de '+estado.locais.length+' endereços avaliados'+(aproximados?' · '+aproximados+' aproximado(s)':'')+quando;
 const comCoordenadas=estado.locais.filter(l=>l.latitude&&l.longitude);
 const semCoordenadas=estado.locais.length-comCoordenadas.length;
 const confirmadas=comCoordenadas.filter(l=>l.verificacaoCoordenadas==='osm'||l.verificacaoCoordenadas==='conferido').length;
 const semRegistro=comCoordenadas.length-confirmadas;
 const preparaveis=locaisComCoordenadasConfirmadas().length;
 $('totalCoordenadasLocais').textContent=String(comCoordenadas.length);
 // Síntese em uma única linha; pendências de confirmação só aparecem quando existem.
 const textoConfirmadas=confirmadas+' '+(confirmadas===1?'confirmada':'confirmadas');
 const textoSemCoordenadas=semCoordenadas+' '+(semCoordenadas===1?'local sem coordenadas cadastradas':'locais sem coordenadas cadastradas');
 const textoPendentes=semRegistro?' · '+semRegistro+' '+(semRegistro===1?'coordenada aguardando confirmação':'coordenadas aguardando confirmação'):'';
 const textoPreparaveis=preparaveis?' · '+preparaveis+' '+(preparaveis===1?'pronta para preparar':'prontas para preparar'):'';
 $('statusCoordenadasLocais').textContent=textoConfirmadas+' · '+textoSemCoordenadas+textoPendentes+textoPreparaveis;
 const local=estado.locais.find(l=>l.id===estado.selecionado);
 const enderecoConfirmado=$('statusEnderecoLocal');
 enderecoConfirmado.hidden=true;
 enderecoConfirmado.textContent=local?.verificacaoEndereco==='responsavel'
  ?'Endereço e coordenadas conferidos no mapa pelo responsável. Confirmação registrada no cadastro.':'';
 const status=$('statusCoordenadasLocal');
 status.hidden=!local||Boolean(local.verificacaoCoordenadas);
 const resultado=local&&resultadoLocal(local);
 status.className='status-coordenadas-local'+(local?.verificacaoCoordenadas?' confirmada':'');
 status.textContent=!local?'Selecione um local para consultar a confirmação das coordenadas.'
  :!local.latitude||!local.longitude?'Sem coordenadas cadastradas neste local.'
  :local.verificacaoCoordenadas==='conferido'?'Coordenadas conferidas pelo responsável e registradas no cadastro.'
  :local.verificacaoCoordenadas==='osm'?'Coordenadas verificadas pelo OpenStreetMap e registradas no cadastro.'
  :resultado?.status==='ok'&&resultado.fonte==='OpenStreetMap'?'Verificação exata disponível nesta sessão. Use “Preparar coordenadas verificadas” e publique para registrar.'
  :'Coordenadas cadastradas, mas sem confirmação permanente registrada.';
 $('verificarLocais').disabled=estado.verificando||!estado.sha||!estado.locais.length;
 $('guardarCoordenadas').hidden=!preparaveis;
 $('guardarCoordenadas').disabled=estado.verificando||!estado.sha;
 $('verificarLocais').textContent=estado.verificando?'Verificando…':'Verificar endereços';
 $('cartaoErrosLocais').classList.toggle('tem-erros',erros>0);
 $('filtrarErrosLocais').setAttribute('aria-pressed',String(estado.filtroErros));
 $('filtrarErrosLocais').title=estado.filtroErros?'Mostrar todos os locais':'Mostrar somente os endereços com erro';
}
async function verificarEnderecos(){
 if(estado.verificando||!estado.sha)return;
 estado.verificando=true;
 estado.verificadosNaRodada=0;
 const locais=estado.locais.map(l=>({...l}));
 renderizar();
 for(let i=0;i<locais.length;i++){
  const l=locais[i],assinatura=assinaturaLocal(l);
  try{
   const r=await fetch('/api/admin/verificar-enderecos',{
    method:'POST',credentials:'same-origin',cache:'no-store',
    headers:{'Content-Type':'application/json'},body:JSON.stringify({local:l})
   });
   const d=await r.json();
   if(!r.ok)throw Error(d.erro||'Falha na consulta.');
   if(d.id!==l.id||!['ok','aproximado','manual','link','erro','pendente','conferido','divergente','endereco-conferido'].includes(d.status))throw Error('Resposta inesperada.');
   estado.verificacao.set(l.id,{assinatura,status:d.status,motivo:d.motivo||'',fonte:d.fonte||'',
    latitude:d.latitude,longitude:d.longitude,nomeLocalizado:!!d.nomeLocalizado,verificadoEm:Date.now()});
   estado.pendentesNovos.delete(l.id);
   salvarHistoricoVerificacao();
  }catch{
   // Manter a última verificação conhecida se a rede falhar.
   if(!resultadoLocal(l))estado.verificacao.set(l.id,{assinatura,status:'pendente',motivo:'Não foi possível verificar agora.'});
  }
  estado.verificadosNaRodada=i+1;
  renderizar();
  // Evita consultas simultâneas ao Nominatim entre locais diferentes.
  if(i<locais.length-1)await new Promise(resolve=>setTimeout(resolve,1200));
 }
 estado.verificando=false;
 renderizar();
}


function atualizarSugestaoCoordenadas(){
 const host=$('sugestaoCoordenadas'),l=estado.locais.find(x=>x.id===estado.selecionado),r=l&&resultadoLocal(l);
 // Somente pontos específicos do OpenStreetMap ou links do Google Maps podem ser sugeridos
 // para persistência. ArcGIS é utilizado apenas para consulta, sem armazenamento automático.
 const permitida=r&&(['ok','link'].includes(r.status)||(r.status==='aproximado'&&r.nomeLocalizado))&&
  ['OpenStreetMap','Google Maps'].includes(r.fonte);
 const disponivel=permitida&&Number.isFinite(r.latitude)&&Number.isFinite(r.longitude);
 host.hidden=!disponivel;
 $('tituloCoordenadas').textContent=disponivel?'Coordenadas geográficas · sugestão disponível':'Coordenadas geográficas (opcional)';
 if(!disponivel)return;
 const lat=Number(r.latitude),lon=Number(r.longitude);
 $('textoSugestaoCoordenadas').textContent=(r.nomeLocalizado?'Instituição encontrada pelo nome no ':'Ponto encontrado em ')+r.fonte+': '+lat.toFixed(6)+', '+lon.toFixed(6)+'. Confira o imóvel antes de salvar.';
 $('abrirSugestaoMapa').href='https://www.google.com/maps?q='+lat.toFixed(7)+','+lon.toFixed(7);
}
function aplicarCoordenadasSugeridas(){
 const l=estado.locais.find(x=>x.id===estado.selecionado),r=l&&resultadoLocal(l);
 if(!r||!(['ok','link'].includes(r.status)||(r.status==='aproximado'&&r.nomeLocalizado))||
  !['OpenStreetMap','Google Maps'].includes(r.fonte)||
  !Number.isFinite(r.latitude)||!Number.isFinite(r.longitude))return;
 const fmt=n=>Number(n).toFixed(7).replace(/0+$/,'').replace(/\.$/,'');
 $('latitudeLocal').value=fmt(r.latitude);
 $('longitudeLocal').value=fmt(r.longitude);
 estado.sugestaoCoordenadas={id:l.id,assinatura:assinaturaLocal(l),
  latitude:fmt(r.latitude),longitude:fmt(r.longitude),
  origem:r.status==='ok'&&r.fonte==='OpenStreetMap'?'osm':'conferido'};
 $('detalhesCoordenadas').open=true;
 estado.formularioAlterado=true;
 mensagem('Coordenadas preenchidas no formulário. Confira no mapa, salve na lista e publique para armazená-las.','alerta');
}

function atualizarBuscaNoMapa(){
 const l=estado.locais.find(x=>x.id===estado.selecionado);
 const camposBusca=l||{nome:$('nomeLocal').value,endereco:$('enderecoLocal').value,
  bairro:$('bairroLocal').value,cidade:cidadeDoFormulario(),uf:$('ufLocal').value};
 const query=[camposBusca.nome,camposBusca.endereco,camposBusca.bairro,camposBusca.cidade,camposBusca.uf].filter(Boolean).join(', ');
 $('buscarEnderecoNoMapa').href='https://www.google.com/maps/search/?api=1&query='+encodeURIComponent(query||'Rio de Janeiro');
}
function renderizar() {
  atualizarResumo();
  atualizarBuscaNoMapa();
  atualizarSugestaoCoordenadas();
  const busca=normalizar($('buscaLocal').value);
  const lista=$('listaLocais'); lista.replaceChildren();
  const locais=estado.locais.filter(l=>(!estado.filtroSemCoordenadas||!l.latitude||!l.longitude)&&(!estado.filtroErros||['erro','divergente'].includes(resultadoLocal(l)?.status))&&(!busca||normalizar([l.nome,l.endereco,l.bairro,l.cidade,l.uf].join(' ')).includes(busca)))
    .sort((a,b)=>a.nome.localeCompare(b.nome,'pt-BR'));
  if (!locais.length) { const p=document.createElement('p');p.className='vazio';p.textContent=estado.filtroErros?'Nenhum endereço com erro identificado.':'Nenhum local encontrado.';lista.append(p);return; }
  for(const l of locais){
    const b=document.createElement('button');b.type='button';b.className='evento'+(l.id===estado.selecionado?' ativo':'');
    const resultado=resultadoLocal(l);
    if(['erro','divergente'].includes(resultado?.status))b.classList.add('local-com-erro');
    if(resultado?.status==='aproximado')b.classList.add('local-aproximado');
    if(!resultado&&estado.pendentesNovos.has(l.id))b.classList.add('local-aproximado');
    const corpo=document.createElement('span');corpo.className='evento-corpo';
    const nome=document.createElement('strong');nome.textContent=l.nome;
    const info=document.createElement('span');info.textContent=[l.bairro,l.cidade,l.uf].filter(Boolean).join(' · ');
    corpo.append(nome,info);
    if(!resultado&&estado.pendentesNovos.has(l.id)){
      const aviso=document.createElement('span');
      aviso.className='local-aviso pendente';
      aviso.textContent='Endereço alterado; verificar novamente';
      corpo.append(aviso);
    }
    // Confirmações positivas ficam no box de Coordenadas e no editor.
    // Avisos de erro ou de verificação incompleta continuam na lista.
    if(resultado&&['erro','aproximado','manual','link','pendente','divergente'].includes(resultado.status)){
      const aviso=document.createElement('span');
      aviso.className='local-aviso '+resultado.status;
      aviso.textContent=resultado.status==='erro'?'Endereço não localizado':
       resultado.status==='divergente'?(resultado.motivo||'Coordenadas divergentes; conferir no mapa'):
       resultado.status==='aproximado'?(resultado.motivo||'Localização aproximada'):
       resultado.status==='manual'?'Coordenadas cadastradas (endereço não confirmado pelo serviço)':
       resultado.status==='conferido'?'Coordenadas conferidas pelo responsável':
       resultado.status==='ok'?'Endereço verificado (OpenStreetMap)':
       resultado.status==='link'?'Ponto do Google Maps (conferir)':'Verificação pendente';
      corpo.append(aviso);
    }
    b.append(corpo);b.addEventListener('click',()=>selecionar(l.id));lista.append(b);
  }
}
function confirmarDescarte(){return !estado.formularioAlterado||confirm('Descartar alterações não salvas do formulário?');}
function limpar(){estado.selecionado=null;estado.sugestaoCoordenadas=null;estado.formularioAlterado=false;$('formLocal').reset();reiniciarCidades();$('tituloEditorLocal').textContent='Novo local';$('salvarLocal').textContent='Salvar';$('excluirLocal').hidden=true;renderizar();}
function selecionar(id){if(!confirmarDescarte())return;const l=estado.locais.find(x=>x.id===id);if(!l)return;estado.selecionado=id;estado.sugestaoCoordenadas=null;estado.formularioAlterado=false;for(const [campo,input] of Object.entries(campos))if(campo!=='cidade')$(input).value=campo==='kmIdaVolta'?String(l[campo]||'').replace('.',','):(l[campo]||'');carregarCidadesUF(l.uf||'',l.cidade||'');$('tituloEditorLocal').textContent='Editar local';$('salvarLocal').textContent='Salvar';$('excluirLocal').hidden=false;renderizar();}
function normalizarDistanciaLocal(v){
 if(!/^\d{1,4}(?:,\d)?$/.test(v))return null;
 const n=Number(v.replace(',','.'));
 return n>0&&n<=2000?String(n):null;
}
function lerFormulario(){
  if(!$('formLocal').reportValidity())return null;
  const obj={};for(const [campo,input] of Object.entries(campos)){const v=(campo==='cidade'?cidadeDoFormulario():$(input).value).trim();if(v)obj[campo]=['latitude','longitude'].includes(campo)?v.replace(',','.'):v;}
  if(obj.kmIdaVolta){
   const km=normalizarDistanciaLocal(obj.kmIdaVolta);
   if(km===null){mensagem('Informe a distância entre 0,1 e 2000 km, usando vírgula e até uma casa decimal.','erro');return null;}
   obj.kmIdaVolta=km;
  }
  if(!obj.cidade||obj.cidade===CIDADE_MANUAL){mensagem('Selecione uma cidade ou digite o nome manualmente.','erro');return null;}
  if(Boolean(obj.latitude)!==Boolean(obj.longitude)){mensagem('Preencha latitude e longitude juntas, ou deixe ambas vazias.','erro');return null;}
  if(obj.latitude){
   const valid=(v,min,max)=>/^-?\d{1,2}(?:\.\d{1,7})?$/.test(v)&&Number(v)>=min&&Number(v)<=max;
   if(!valid(obj.latitude,-34,6)||!valid(obj.longitude,-75,-33)){mensagem('Coordenadas inválidas. Informe latitude e longitude do Brasil, com até 7 casas decimais.','erro');return null;}
  }
  obj.uf=obj.uf.toUpperCase();
  if(obj.maps&&!/^https:\/\/[^\s/]+(?:\/[^\s]*)?$/i.test(obj.maps)){mensagem('O link do mapa deve começar por https://.','erro');return null;}
  const duplicado=estado.locais.some(l=>l.id!==estado.selecionado&&normalizar(l.nome)===normalizar(obj.nome));
  if(duplicado){mensagem('Já existe um local cadastrado com esse nome.','erro');return null;}
  return obj;
}
function confirmarCoordenadasManuais(local){
 if(local.latitude&&local.longitude&&(!local.verificacaoCoordenadas||local.verificacaoCoordenadas==='conferido')){
  local.verificacaoCoordenadas='conferido';
  local.verificacaoEndereco='responsavel';
 }
 return local;
}
function salvar(){
  if(publicando||!estado.sha)return;const obj=lerFormulario();if(!obj)return;
  if(estado.selecionado){
    const i=estado.locais.findIndex(x=>x.id===estado.selecionado);if(i<0)return;
    const anterior=estado.locais[i],atual={...obj,id:estado.selecionado};
    // A conferência é invalidada quando qualquer dado do ponto muda.
    if(anterior.verificacaoCoordenadas&&assinaturaLocal(anterior)===assinaturaLocal(atual))
     atual.verificacaoCoordenadas=anterior.verificacaoCoordenadas;
    if(anterior.verificacaoEndereco&&assinaturaLocal(anterior)===assinaturaLocal(atual))
     atual.verificacaoEndereco=anterior.verificacaoEndereco;
    const sugestao=estado.sugestaoCoordenadas;
    if(sugestao?.id===atual.id&&sugestao.assinatura===assinaturaLocal(anterior)&&
      sugestao.latitude===atual.latitude&&sugestao.longitude===atual.longitude&&
      [atual.nome,atual.endereco,atual.bairro,atual.cidade,atual.uf,atual.maps].map(normalizar).join('|')===
      [anterior.nome,anterior.endereco,anterior.bairro,anterior.cidade,anterior.uf,anterior.maps].map(normalizar).join('|'))
     atual.verificacaoCoordenadas=sugestao.origem;
    estado.sugestaoCoordenadas=null;
    confirmarCoordenadasManuais(atual);
    estado.locais[i]=atual;
    if(assinaturaLocal(anterior)!==assinaturaLocal(atual)){
      estado.verificacao.delete(atual.id);
      if(!atual.verificacaoEndereco)estado.pendentesNovos.add(atual.id);else estado.pendentesNovos.delete(atual.id);
    }
  }else{
    let id=slug(obj.nome),i=2;while(estado.locais.some(l=>l.id===id)){id=slug(obj.nome).slice(0,55)+'-'+i++;}
    estado.locais.push(confirmarCoordenadasManuais({...obj,id}));estado.selecionado=id;
    if(!obj.latitude||!obj.longitude)estado.pendentesNovos.add(id);
  }
  salvarHistoricoVerificacao();
  estado.sugestaoCoordenadas=null;
  estado.alterado=true;estado.formularioAlterado=false;
  $('tituloEditorLocal').textContent='Editar local';$('salvarLocal').textContent='Salvar';$('excluirLocal').hidden=false;
  renderizar();publicar();
}
async function carregar(){
  $('tentarLocais').hidden=true;$('salvarLocal').disabled=true;$('mensagemLocais').hidden=true;
  try{const r=await fetch(API,{cache:'no-store',credentials:'same-origin'});const d=await r.json();if(!r.ok)throw new Error(d.erro||`HTTP ${r.status}`);if(!Array.isArray(d.locais)||!d.sha)throw new Error('Resposta incompleta.');estado.locais=d.locais;estado.sha=d.sha;estado.alterado=false;restaurarHistoricoVerificacao();estado.pendentesNovos.clear();const filtro=new URLSearchParams(location.search).get('filtro');estado.filtroErros=filtro==='erros';estado.filtroSemCoordenadas=filtro==='semCoordenadas';$('filtroLocais').value=filtro==='erros'||filtro==='semCoordenadas'?filtro:'todos';limpar();}
  catch(e){mensagem('Não foi possível carregar os locais: '+e.message,'erro');$('listaLocais').textContent='Confira o acesso e o arquivo data/locais.json no GitHub.';}
}
async function publicar(){
  if(estado.formularioAlterado){mensagem('Salve ou descarte as alterações do formulário antes de publicar.','alerta');return;}
  if(publicando||!estado.sha||!estado.alterado)return;
  publicando=true;bloquearEnvio(true);atualizarResumo();mensagem('Salvando cadastro…');
  try{const r=await fetch(API,{method:'PUT',credentials:'same-origin',headers:{'Content-Type':'application/json'},body:JSON.stringify({sha:estado.sha,locais:estado.locais.map(l=>confirmarCoordenadasManuais({...l}))})});const d=await r.json();if(!r.ok)throw new Error(d.erro||`HTTP ${r.status}`);estado.sha=d.sha;estado.alterado=false;
   const selecionado=estado.selecionado;
   try{
    const leitura=await fetch(API,{cache:'no-store',credentials:'same-origin'});
    const atualizado=await leitura.json();
    if(!leitura.ok||!Array.isArray(atualizado.locais)||!atualizado.sha)throw Error('Não foi possível reler o cadastro.');
    estado.locais=atualizado.locais;estado.sha=atualizado.sha;
    restaurarHistoricoVerificacao();estado.pendentesNovos.clear();
    if(selecionado&&estado.locais.some(l=>l.id===selecionado))selecionar(selecionado);else limpar();
    mensagem(d.aviso||'Cadastro publicado.','sucesso');
   }catch(e){renderizar();mensagem('Cadastro publicado, mas a atualização dos dados falhou. Atualize a página.','alerta');}}
  catch(e){mensagem('Erro ao salvar: '+e.message+' As alterações foram mantidas. Use Tentar novamente.','erro');}finally{publicando=false;bloquearEnvio(false);renderizar();}
}
function separarCoordenadasColadas(texto){
 const m=texto.trim().match(/^([+-]?\d+(?:\.\d+)?)\s*,\s*([+-]?\d+(?:\.\d+)?)$/);
 if(!m)return null;
 const lat=Number(m[1]),lon=Number(m[2]);
 if(!Number.isFinite(lat)||!Number.isFinite(lon)||lat < -34||lat > 6||lon < -75||lon > -33)return null;
 return [String(Number(lat.toFixed(7))),String(Number(lon.toFixed(7)))];
}
for(const id of ['latitudeLocal','longitudeLocal']){
 $(id).addEventListener('paste',e=>{
  const par=separarCoordenadasColadas(e.clipboardData?.getData('text/plain')||'');
  if(!par)return;
  e.preventDefault();
  $('latitudeLocal').value=par[0];$('longitudeLocal').value=par[1];
  $(id).dispatchEvent(new Event('input',{bubbles:true}));
 });
}
$('formLocal').addEventListener('submit',e=>{e.preventDefault();salvar();});
$('formLocal').addEventListener('input',()=>{estado.formularioAlterado=true;atualizarBuscaNoMapa();});
$('ufLocal').addEventListener('change',()=>{
 estado.formularioAlterado=true;
 carregarCidadesUF($('ufLocal').value);
 atualizarBuscaNoMapa();
});
$('cidadeLocal').addEventListener('change',()=>{
 const manual=$('cidadeLocal').value===CIDADE_MANUAL;
 modoCidadeManual(manual);
 estado.formularioAlterado=true;
 if(manual)$('cidadeLocalManual').focus();
 atualizarBuscaNoMapa();
});
$('novoLocal').addEventListener('click',()=>{if(confirmarDescarte()){limpar();$('nomeLocal').focus();}});
$('limparLocal').addEventListener('click',()=>{if(confirmarDescarte())limpar();});
$('excluirLocal').addEventListener('click',async()=>{if(publicando||!estado.sha)return;const l=estado.locais.find(x=>x.id===estado.selecionado);if(!l)return;try{const r=await fetch('/api/admin/agenda',{cache:'no-store',credentials:'same-origin'});const d=await r.json();if(!r.ok||!Array.isArray(d.agenda))throw Error(d.erro||'Agenda indisponível');const norm=v=>String(v||'').normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase().trim().replace(/\s+/g,' ');const n=d.agenda.filter(e=>e.localId===l.id||(!e.localId&&norm(e.local).replace(/\s*\(you\s*tube\)$/,'')===norm(l.nome))).length;if(n){mensagem(`Não é possível excluir “${l.nome}”: ${n} evento(s) vinculado(s) na Agenda.`,'erro');return;}}catch(e){mensagem('Não foi possível verificar os vínculos da Agenda: '+e.message,'erro');return;}if(publicando||estado.selecionado!==l.id)return;if(!confirm(`Excluir o cadastro de “${l.nome}”?`))return;estado.locais=estado.locais.filter(x=>x.id!==l.id);estado.verificacao.delete(l.id);estado.pendentesNovos.delete(l.id);salvarHistoricoVerificacao();estado.alterado=true;limpar();publicar();});
$('fecharMensagemLocais').addEventListener('click',()=>{ $('mensagemLocais').hidden=true; });
$('tentarLocais').addEventListener('click',publicar);
$('buscaLocal').addEventListener('input',renderizar);$('filtroLocais').addEventListener('change',()=>{estado.filtroErros=$('filtroLocais').value==='erros';estado.filtroSemCoordenadas=$('filtroLocais').value==='semCoordenadas';renderizar();});
$('verificarLocais').addEventListener('click',verificarEnderecos);
$('guardarCoordenadas').addEventListener('click',prepararCoordenadasConfirmadas);
$('aplicarCoordenadas').addEventListener('click',aplicarCoordenadasSugeridas);
$('filtrarErrosLocais').addEventListener('click',()=>{
 estado.filtroErros=!estado.filtroErros;estado.filtroSemCoordenadas=false;$('filtroLocais').value=estado.filtroErros?'erros':'todos';
 renderizar();
});
window.addEventListener('beforeunload',e=>{if(estado.alterado||estado.formularioAlterado){e.preventDefault();e.returnValue='';}});
carregar();
