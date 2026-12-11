'use strict';
const API = '/api/admin/agenda';
let publicando=false;
function bloquearEnvio(ativo){$('formEvento').inert=ativo;$('listaEventos').inert=ativo;for(const id of ["novo","confirmarCsv","importarCsv"])$(id).disabled=ativo;}

const $ = id => document.getElementById(id);
const campos = ['data', 'horario', 'titulo', 'local', 'link'];
const estado = { agenda: [], sha: null, selecionado: null, alterado: false, formularioAlterado: false, sequencia: 0, ordemDesc: false, importacao: null, locais: [], relatorioCsv: null, acervo:null };
function normalizarLocalIdentidade(valor) {
  return String(valor || '').normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLocaleLowerCase('pt-BR').trim().replace(/\s+/g,' ');
}
function localAgendaIdentificado(evento, locais) {
  const nome=normalizarLocalIdentidade(evento.local);
  if (/^you\s*tube(?:\s*\(on-?line\))?$/.test(nome)) return {id:'',nome:'YouTube',virtual:true};
  if (/^instagram(?:\s*\(on-?line\))?$/.test(nome)) return {id:'',nome:'Instagram',virtual:true};
  const semPlataforma=nome.replace(/\s*\(you\s*tube\)$/, '');
  return locais.find(l=>l.id===evento.localId) || locais.find(l=>normalizarLocalIdentidade(l.nome)===nome || normalizarLocalIdentidade(l.nome)===semPlataforma);
}
function chaveCompromisso(evento, locais) {
  const l=localAgendaIdentificado(evento,locais);
  return JSON.stringify([evento.data,evento.horario,l?.virtual?'plataforma:'+l.nome.toLowerCase():l?'id:'+l.id:evento.localId?'id:'+evento.localId:'nome:'+normalizarLocalIdentidade(evento.local)]);
}

const MESES = ['JAN', 'FEV', 'MAR', 'ABR', 'MAI', 'JUN', 'JUL', 'AGO', 'SET', 'OUT', 'NOV', 'DEZ'];
const MESES_EXTENSO = ['janeiro','fevereiro','março','abril','maio','junho','julho','agosto','setembro','outubro','novembro','dezembro'];
function correspondeBuscaAgenda(e, busca, cadastro) {
  const q=normalizarLocalIdentidade(busca);
  if(!q)return true;
  const [ano,mes,dia]=String(e.data||'').split('-');
  const numeroMes=Number(mes), nomeMes=normalizarLocalIdentidade(MESES_EXTENSO[numeroMes-1]||''), abreviado=(MESES[numeroMes-1]||'').toLowerCase();
  const texto=normalizarLocalIdentidade([e.titulo,e.local,cadastro?.nome,e.endereco,cadastro?.endereco].filter(Boolean).join(' '));
  // Datas estruturadas não são confundidas com fragmentos de títulos.
  const completa=/^(\d{1,2})[\/.-](\d{1,2})[\/.-](\d{4})$/.exec(q);
  if(completa)return Number(completa[1])===Number(dia)&&Number(completa[2])===numeroMes&&completa[3]===ano;
  const mesAno=/^(\d{1,2})[\/.-](\d{4})$/.exec(q);
  if(mesAno)return Number(mesAno[1])===numeroMes&&mesAno[2]===ano;
  const diaMes=/^(\d{1,2})[\/.-](\d{1,2})$/.exec(q);
  if(diaMes)return Number(diaMes[1])===Number(dia)&&Number(diaMes[2])===numeroMes;
  if(/^\d{4}-\d{2}(?:-\d{2})?$/.test(q))return e.data===q||e.data.startsWith(q+'-');
  if(/^\d{4}$/.test(q))return ano===q||texto.includes(q);
  const mesNome=/^([a-z]+)\.?(?:\s+(?:de\s+)?(\d{4}))?$/.exec(q);
  if(mesNome){
    const token=mesNome[1],mesReconhecido=MESES_EXTENSO.some((m,i)=>normalizarLocalIdentidade(m)===token||MESES[i].toLowerCase()===token);
    if(mesReconhecido)return ((token===nomeMes||token===abreviado)&&(!mesNome[2]||mesNome[2]===ano))||(!mesNome[2]&&texto.includes(q));
  }
  const dataTexto=normalizarLocalIdentidade([dia+' de '+nomeMes+' de '+ano,Number(dia)+' de '+nomeMes+' de '+ano,nomeMes+' '+ano,abreviado+' '+ano,dia+'/'+mes+'/'+ano,e.data].join(' '));
  return texto.includes(q)||dataTexto.includes(q);
}

function horarioAgendaVisivel(value){const m=/^(\d{2}):(\d{2})$/.exec(String(value||''));return m?Number(m[1])+'h'+(m[2]==='00'?'':m[2]+'min'):String(value||'');}
function chave() { return 'e' + (++estado.sequencia); }
function novoEventoId() { return 'evt-' + crypto.randomUUID(); }
function hojeISO() { const d = new Date(); return `${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,'0')}-${String(d.getDate()).padStart(2,'0')}`; }
function mensagem(texto, tipo = '') { $('mensagemTexto').textContent = texto; $('mensagem').className = 'mensagem' + (tipo ? ' ' + tipo : ''); $('mensagem').hidden = false; }
function atualizarResumo() {
  const hoje = hojeISO();
  $('total').textContent = estado.agenda.length;
  $('futuros').textContent = estado.agenda.filter(e => e.data >= hoje).length;
  $('passados').textContent = estado.agenda.filter(e => e.data < hoje).length;
  $('situacao').textContent = estado.alterado ? 'Não publicado' : 'Atualizada';
  $('situacao').style.color = estado.alterado ? '#94691f' : '#256b49';
  $('cartaoSituacaoAgenda').classList.toggle('pendente',estado.alterado);
  $('tentarAgenda').hidden=!estado.alterado;$('tentarAgenda').disabled=publicando||!estado.sha;$('salvar').disabled=publicando||!estado.sha;
  $('importarCsv').disabled = publicando || !estado.sha || !$('arquivoCsv').files?.length;
}
function ordenar() { estado.agenda.sort((a,b) => a.data.localeCompare(b.data) || a.horario.localeCompare(b.horario) || a.titulo.localeCompare(b.titulo,'pt-BR')); }
function renderizar() {
  ordenar(); atualizarResumo();
  const filtro = $('filtro').value, busca = $('busca').value.trim().toLocaleLowerCase('pt-BR'), hoje = hojeISO();
  const filtrados = estado.agenda.filter(e => {
    if (filtro === 'futuros' && e.data < hoje) return false;
    if (filtro === 'passados' && e.data >= hoje) return false;
    if(filtro==='semAcervo'&&(!estado.acervo||e.data>=hojeBrasilia()||estado.acervo.some(p=>p.ativo!==false&&p.eventoId&&p.eventoId===e.id)||estado.eventosSemGravacao?.includes(e.id)))return false;
    return correspondeBuscaAgenda(e, busca, localDoEvento(e));
  });
  // Inverter apenas a apresentação, sem alterar os registros ou o estado de publicação.
  if (estado.ordemDesc) filtrados.reverse();
  const lista = $('listaEventos'); lista.replaceChildren();
  const contagens=new Map();for(const e of estado.agenda){const k=chaveCompromisso(e,estado.locais);contagens.set(k,(contagens.get(k)||0)+1);}
  const duplicados=[...contagens.values()].filter(n=>n>1).reduce((a,n)=>a+n,0);$('avisoDuplicados').hidden=!duplicados;$('avisoDuplicados').textContent=duplicados?`${duplicados} eventos em conflito de data, horário e local. Revise os registros sinalizados; nenhum foi excluído.`:'';
  if (!filtrados.length) { const p=document.createElement('p');p.className='vazio';p.textContent='Nenhum evento encontrado.';lista.append(p); }
  let anoAnterior=null;
  for (const e of filtrados) {
    const ano=e.data.slice(0,4);
    if(ano!==anoAnterior){
      const separador=document.createElement('div');separador.className='agenda-separador-ano';separador.textContent=ano;separador.setAttribute('role','heading');separador.setAttribute('aria-level','3');lista.append(separador);anoAnterior=ano;
    }
    const b=document.createElement('button');b.type='button';b.className='evento' + (e._key === estado.selecionado ? ' ativo' : '');
    const data=document.createElement('span');data.className='evento-data';
    const dia=document.createElement('strong');dia.textContent=e.data.slice(8,10);
    const mes=document.createElement('span');mes.textContent=MESES[Number(e.data.slice(5,7))-1] || '';
    data.append(dia,mes);
    const corpo=document.createElement('span');corpo.className='evento-corpo';
    const titulo=document.createElement('strong');titulo.textContent=formatarTituloSite(e.titulo);
    const info=document.createElement('span');info.textContent=`${horarioAgendaVisivel(e.horario)} · ${String(e.local||'').replace(/you\s*tube/gi,'You Tube')}`;
    corpo.append(titulo,info);
    if(filtro==='semAcervo'){const status=document.createElement('span');status.textContent='Sem apresentação vinculada';status.className='vinculo-agenda-status semAgenda';corpo.append(status);}
    if(contagens.get(chaveCompromisso(e,estado.locais))>1){const aviso=document.createElement('span');aviso.textContent='⚠ Evento duplicado';aviso.style.color='#a53a31';corpo.append(aviso);}
    const seta=document.createElement('span');seta.className='evento-seta';seta.textContent='›';
    b.append(data,corpo,seta);b.addEventListener('click',()=>selecionar(e._key));lista.append(b);
  }
  if (estado.importacao) renderizarPreviaCsv();
}
function formularioEmBranco() {
  estado.selecionado=null; estado.formularioAlterado=false;
  $('local').querySelectorAll('option[data-legacy]').forEach(o=>o.remove());$('formEvento').reset();$('local').setCustomValidity('');$('idLocal').value='';$('data').value=hojeISO();atualizarAvisoLocal();
  $('tituloEditor').textContent='Novo evento';$('salvar').textContent='Salvar';$('excluir').hidden=true;
  renderizar();
}
function confirmarDescarte() { return !estado.formularioAlterado || confirm('Há campos ainda não salvos na lista. Deseja descartá-los?'); }
function selecionar(key) {
  if (!confirmarDescarte()) return;
  const e=estado.agenda.find(x=>x._key===key);if(!e)return;
  estado.selecionado=key;estado.formularioAlterado=false;$('local').querySelectorAll('option[data-legacy]').forEach(o=>o.remove());
  for(const campo of campos) $(campo).value=e[campo] || '';
  const cadastro=localDoEvento(e);
  if(cadastro) $('local').value=cadastro.nome;
  $('local').setCustomValidity('');
  $('idLocal').value=cadastro?.id || ''; if(!cadastro&&e.local){const opt=document.createElement('option');opt.value=e.local;opt.textContent=e.local+' (registro anterior)';opt.dataset.legacy='1';$('local').append(opt);$('local').value=e.local;}
  atualizarAvisoLocal();
  $('tituloEditor').textContent='Editar compromisso';$('salvar').textContent='Salvar';$('excluir').hidden=false;
  renderizar();
}
function lerFormulario() {
  const obj={};
  for(const campo of campos){const val=$(campo).value.trim();if(val)obj[campo]=val;}
  const cadastro=encontrarLocal(obj.local);
  if(!cadastro){
    $('local').setCustomValidity('Selecione um Centro ou Local cadastrado. Cadastre o local na aba Locais antes de salvar.');
    $('local').reportValidity();
    return null;
  }
  $('local').setCustomValidity('');
  obj.local=cadastro.nome;
  if(cadastro.id)obj.localId=cadastro.id;
  const anterior=estado.agenda.find(e=>e._key===estado.selecionado);
  if(anterior&&chaveCompromisso({...anterior,data:obj.data,horario:obj.horario},estado.locais)===chaveCompromisso(obj,estado.locais)){
    for(const campo of ['endereco','bairro','mapa','enderecoProprio'])if(anterior[campo])obj[campo]=anterior[campo];
    if(anterior.local && /\(you\s*tube\)/i.test(anterior.local) && !cadastro.virtual)obj.local=anterior.local;
  }
  if (!/^https:\/\/[^\s/]+/i.test(obj.link || 'https://exemplo.org')) {
    $('link').setCustomValidity('Use um endereço começando por https://');$('link').reportValidity();return null;
  }
  $('link').setCustomValidity('');
  if (!$('formEvento').reportValidity()) return null;
  return obj;
}
function salvarNaLista({ silencioso = false } = {}) {
  const obj=lerFormulario();if(!obj)return false;
  const conflito=estado.agenda.find(e=>e._key!==estado.selecionado&&chaveCompromisso(e,estado.locais)===chaveCompromisso(obj,estado.locais));
  if(conflito){mensagem('Evento duplicado: já existe “'+conflito.titulo+'” neste local, na mesma data e horário.','erro');return false;}
  obj.titulo=normalizarTituloCadastro(obj.titulo);$('titulo').value=obj.titulo;
  if(estado.selecionado){
    const i=estado.agenda.findIndex(e=>e._key===estado.selecionado);if(i<0)return false;
    estado.agenda[i]={...obj,id:estado.agenda[i].id || novoEventoId(),_key:estado.selecionado};
  } else {
    const id=chave();estado.agenda.push({...obj,id:novoEventoId(),_key:id});estado.selecionado=id;
  }
  estado.formularioAlterado=false;estado.alterado=true;
  $('tituloEditor').textContent='Editar compromisso';$('salvar').textContent='Salvar';$('excluir').hidden=false;
  renderizar();if(!silencioso)mensagem('Salvando evento…');
  return true;
}
async function carregar() {
  $('tentarAgenda').hidden=true;$('salvar').disabled=true;$('importarCsv').disabled=true;$('mensagem').hidden=true;
  try {
    const r=await fetch(API,{cache:'no-store',credentials:'same-origin'});
    const data=await r.json().catch(()=>({erro:'Não foi possível interpretar a resposta do servidor.'}));
    if(!r.ok)throw new Error(data.erro || `Erro HTTP ${r.status}`);
    if(!Array.isArray(data.agenda)||!data.sha)throw new Error('A resposta da agenda está incompleta.');
    estado.agenda=data.agenda.map(e=>({...e,_key:chave()}));estado.sha=data.sha;estado.alterado=false;estado.formularioAlterado=false;cancelarImportacaoCsv();
    await carregarLocais();
    try{const r=await fetch('/api/admin/palestras',{credentials:'same-origin',cache:'no-store'});const p=await r.json();if(!r.ok||!Array.isArray(p.dados?.palestras))throw Error('Acervo indisponível');estado.acervo=p.dados.palestras;estado.eventosSemGravacao=p.dados.eventosSemGravacao||[];}catch{estado.acervo=null;}
    formularioEmBranco();const q=new URLSearchParams(location.search);if(/^\d{4}-(0[1-9]|1[0-2])$/.test(q.get('mes')||'')){$('busca').value=q.get('mes');$('filtro').value='todos';renderizar();}if(q.get('filtro')==='semAcervo'){if(estado.acervo){$('filtro').value='semAcervo';renderizar();}else mensagem('Acervo indisponível; não foi possível conferir vínculos.','alerta');}if(q.get('novo')==='1'){if(q.get('titulo'))$('titulo').value=q.get('titulo').slice(0,180);$('data').value=/^\d{4}-\d{2}-\d{2}$/.test(q.get('data')||'')?q.get('data'):'';const local=estado.locais.find(l=>l.id===q.get('centro'));if(local)$('local').value=local.nome;atualizarAvisoLocal();estado.formularioAlterado=true;}
  }catch(e){mensagem('Não foi possível abrir a agenda: '+e.message,'erro');$('listaEventos').textContent='Verifique a configuração do Cloudflare Access e do token do GitHub.';}
}
async function publicar() {
  if(publicando||!estado.sha)return;
  if(estado.formularioAlterado && !salvarNaLista({silencioso:true}))return;
  if(!estado.alterado)return;
  publicando=true;bloquearEnvio(true);atualizarResumo();mensagem('Salvando na Agenda…');
  try {
    const agenda=estado.agenda.map(({_key,...e})=>e);
    const r=await fetch(API,{method:'PUT',credentials:'same-origin',headers:{'Content-Type':'application/json'},body:JSON.stringify({sha:estado.sha,agenda})});
    const data=await r.json().catch(()=>({erro:'Resposta inválida do servidor.'}));
    if(!r.ok)throw new Error(data.erro || `Erro HTTP ${r.status}`);
    estado.sha=data.sha;estado.alterado=false;estado.formularioAlterado=false;
    renderizar();if(estado.relatorioCsv)renderizarRelatorioCsv();mensagem(data.aviso || 'Alterações enviadas com sucesso.','sucesso');
  }catch(e){mensagem('Não foi possível salvar: '+e.message+' As alterações foram mantidas. Use Tentar novamente.','erro');}finally{publicando=false;bloquearEnvio(false);renderizar();}
}


/* CSV da agenda: a importação só acrescenta registros; a publicação permanece manual. */
const CABECALHOS_CSV = {
  data: ['data', 'dia'], horario: ['horario', 'hora'],
  titulo: ['titulo', 'palestra', 'atividade', 'evento', 'tema'],
  local: ['local', 'instituicao'], endereco: ['endereco'], bairro: ['bairro'], link: ['link', 'url']
};
function normalizarCsv(valor) {
  return String(valor || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLocaleLowerCase('pt-BR').trim().replace(/\s+/g, ' ');
}

function colunaCsv(valor) {
  const cab = normalizarCsv(valor).replace(/[^a-z0-9]/g, '');
  return Object.keys(CABECALHOS_CSV).find(campo => CABECALHOS_CSV[campo].includes(cab)) || null;
}
function lerTabelaCsv(texto, separador) {
  const registros = []; let valores = [], celula = '', aspas = false, aposAspas = false, linha = 1, inicio = 1;
  function terminarRegistro() {
    valores.push(celula);
    if (valores.some(v => v.trim())) registros.push({ linha: inicio, valores });
    valores = []; celula = ''; aposAspas = false; inicio = linha + 1;
  }
  for (let i = 0; i < texto.length; i++) {
    const c = texto[i];
    if (aspas) {
      if (c === '"') {
        if (texto[i + 1] === '"') { celula += '"'; i++; }
        else { aspas = false; aposAspas = true; }
      } else if (c === '\r' || c === '\n') {
        celula += '\n'; if (c === '\r' && texto[i + 1] === '\n') i++; linha++;
      } else celula += c;
    } else if (c === separador) {
      valores.push(celula); celula = ''; aposAspas = false;
    } else if (c === '\r' || c === '\n') {
      terminarRegistro(); if (c === '\r' && texto[i + 1] === '\n') i++; linha++;
    } else if (c === '"' && !celula && !aposAspas) {
      aspas = true;
    } else if (c === '"') {
      throw new Error(`Aspas em posição inválida na linha ${linha}.`);
    } else if (aposAspas && c !== ' ' && c !== '\t') {
      throw new Error(`Texto inesperado depois das aspas na linha ${linha}.`);
    } else if (!aposAspas) celula += c;
  }
  if (aspas) throw new Error(`Aspas sem fechamento na linha ${inicio}.`);
  if (valores.length || celula.length || aposAspas) terminarRegistro();
  return registros;
}
function prepararCsv(texto) {
  const tentativas = [';', ','].map(separador => {
    try {
      const linhas = lerTabelaCsv(texto, separador);
      const cabecalhos = (linhas[0]?.valores || []).map(colunaCsv);
      const obrigatorios = ['data', 'horario', 'titulo', 'local'];
      const pontuacao = obrigatorios.filter(c => cabecalhos.includes(c)).length;
      return { linhas, cabecalhos, pontuacao, separador };
    } catch (erro) { return { erro, pontuacao: -1 }; }
  }).sort((a, b) => b.pontuacao - a.pontuacao);
  const melhor = tentativas[0];
  if (melhor.pontuacao < 4) {
    const erro = tentativas.find(t => t.erro)?.erro;
    throw new Error(erro?.message || 'Cabeçalho inválido. Use as colunas data;horario;titulo;local;link.');
  }
  if (new Set(melhor.cabecalhos.filter(Boolean)).size !== melhor.cabecalhos.filter(Boolean).length) {
    throw new Error('O arquivo CSV contém colunas repetidas no cabeçalho.');
  }
  if (melhor.linhas.length < 2) throw new Error('O arquivo CSV não contém eventos.');
  if (melhor.linhas.length > 501) throw new Error('O CSV pode conter no máximo 500 eventos.');
  return melhor.linhas.slice(1).map(linha => {
    const obj = {};
    melhor.cabecalhos.forEach((campo, i) => { if (campo) obj[campo] = (linha.valores[i] || '').trim(); });
    return { linha: linha.linha, evento: obj, colunasExtras: linha.valores.slice(melhor.cabecalhos.length).some(v => v.trim()) };
  });
}
function normalizarDataCsv(valor) {
  const s = String(valor || '').trim();
  const br = /^(\d{1,2})\/(\d{1,2})\/(\d{4})$/.exec(s);
  const iso = /^(\d{4})-(\d{2})-(\d{2})$/.exec(s);
  if (!br && !iso) return null;
  const ano = Number(br ? br[3] : iso[1]), mes = Number(br ? br[2] : iso[2]), dia = Number(br ? br[1] : iso[3]);
  if (ano < 1000 || ano > 9999 || mes < 1 || mes > 12 || dia < 1 || dia > 31) return null;
  const d = new Date(Date.UTC(ano, mes - 1, dia));
  if (d.getUTCFullYear() !== ano || d.getUTCMonth() !== mes - 1 || d.getUTCDate() !== dia) return null;
  return `${ano}-${String(mes).padStart(2, '0')}-${String(dia).padStart(2, '0')}`;
}
function normalizarHorarioCsv(valor) {
  const s = String(valor || '').trim().toLowerCase();
  const m = /^(\d{1,2})(?::(\d{2})(?::(\d{2}))?|h(\d{0,2}))$/.exec(s);
  if (!m) return null;
  const horas = Number(m[1]), minutos = Number(m[2] ?? m[4] ?? '0');
  if (horas > 23 || minutos > 59 || (m[3] && m[3] !== '00')) return null;
  return `${String(horas).padStart(2, '0')}:${String(minutos).padStart(2, '0')}`;
}
function validarEventoCsv(item) {
  if (item.colunasExtras) return { erro: 'Há mais colunas preenchidas que no cabeçalho.' };
  const e={...item.evento};
  e.data=normalizarDataCsv(e.data);
  e.horario=normalizarHorarioCsv(e.horario);
  if (!e.data) return { erro: item.evento.data ? 'Data inválida. Use DD/MM/AAAA ou AAAA-MM-DD.' : 'Data obrigatória não informada.' };
  if (!e.horario) return { erro: item.evento.horario ? 'Horário inválido. Use HH:MM.' : 'Horário obrigatório não informado.' };
  if (!e.titulo || !e.local) return { erro: [!e.titulo && 'Título', !e.local && 'Local'].filter(Boolean).join(' e ') + ' obrigatório(s) não informado(s).' };
  for (const campo of ['titulo','local','link']) {
    if (String(e[campo] || '').length > (campo==='link'?500:180)) return { erro: 'O campo '+campo+' excede o limite permitido.' };
  }
  if (e.link && !/^https:\/\/[^\s/]+(?:\/[^\s]*)?$/i.test(e.link)) return { erro: 'O link deve começar por https:// e ser válido.' };
  const local=encontrarLocal(e.local);
  if(!local) return { erro: 'Centro/Local não cadastrado. Cadastre-o na aba Locais antes de importar.' };
  return { evento: { data:e.data, horario:e.horario, titulo:normalizarTituloCadastro(e.titulo), local:local.nome, ...(local.id?{localId:local.id}:{}), ...(e.link?{link:e.link}:{}) } };
}
function identidadeEventoCsv(e) {
  return chaveCompromisso(e,estado.locais);
}
function avaliarImportacaoCsv() {
  const chaves = new Set(estado.agenda.map(identidadeEventoCsv));
  const resultado = []; let novos = 0, duplicados = 0, invalidos = 0;
  for (const item of estado.importacao?.registros || []) {
    const validado = validarEventoCsv(item);
    if (validado.erro) { resultado.push({ ...item, status: 'Inválido', detalhe: validado.erro }); invalidos++; continue; }
    const e = validado.evento, identidade = identidadeEventoCsv(e);
    if (chaves.has(identidade)) { resultado.push({ ...item, evento: e, status: 'Duplicado', detalhe: 'Já existe evento na mesma data, horário e local na agenda ou neste arquivo.' }); duplicados++; }
    else { chaves.add(identidade); resultado.push({ ...item, evento: e, status: 'Novo', detalhe: '' }); novos++; }
  }
  const total = estado.agenda.length + novos;
  let erroGeral = '';
  if (total > 500) erroGeral = `A agenda aceita até 500 eventos. Após a importação seriam ${total}.`;
  else if (estado.sha && JSON.stringify({ sha: estado.sha, agenda: [...estado.agenda, ...resultado.filter(r => r.status === 'Novo').map(r => r.evento)].map(({ _key, ...e }) => e) }).length > 200000)
    erroGeral = 'A agenda excederia o limite de tamanho aceito para publicação. Importe menos eventos.';
  return { resultado, novos, duplicados, invalidos, erroGeral };
}
function adicionarCelulaCsv(tr, valor, classe = '') {
  const td = document.createElement('td'); td.textContent = valor || '—'; if (classe) td.className = classe; tr.append(td);
}
function renderizarPreviaCsv() {
  if (!estado.importacao) return;
  const a = avaliarImportacaoCsv();
  $('arquivoCsvNome').textContent = `Arquivo: ${estado.importacao.nome} · Revise os registros antes de acrescentá-los.`;
  const resumo = $('resumoCsv'); resumo.replaceChildren();
  for (const [texto, numero, classe] of [['Novos', a.novos, 'resumo-novos'], ['Duplicados ignorados', a.duplicados, 'resumo-duplicados'], ['Inválidos', a.invalidos, 'resumo-erros']]) {
    const span = document.createElement('span'); span.className = classe; span.textContent = `${texto}: ${numero}`; resumo.append(span);
  }
  const aviso = $('avisoCsv');
  const problemas = a.resultado.filter(r => r.status === 'Inválido');
  const detalhes = problemas.slice(0, 5).map(r => `Linha ${r.linha}: ${r.detalhe}`).join(' ');
  aviso.textContent = a.erroGeral || (problemas.length ? `Os ${problemas.length} registros inválidos serão rejeitados. ${detalhes}${problemas.length > 5 ? ' Consulte a tabela para ver os demais erros.' : ''}` : '');
  aviso.hidden = !aviso.textContent;
  const tbody = $('linhasCsv'); tbody.replaceChildren();
  for (const r of a.resultado) {
    const tr = document.createElement('tr'), e = r.evento;
    adicionarCelulaCsv(tr, String(r.linha));
    for (const campo of ['data', 'horario', 'titulo', 'local', 'link']) adicionarCelulaCsv(tr, e[campo]);
    adicionarCelulaCsv(tr, r.status === 'Inválido' ? `Inválido: ${r.detalhe}` : r.status,
      r.status === 'Novo' ? 'status-novo' : r.status === 'Duplicado' ? 'status-duplicado' : 'status-invalido');
    tbody.append(tr);
  }
  $('confirmarCsv').disabled = !estado.sha || a.novos === 0 || !!a.erroGeral;
  $('baixarErrosPrevia').hidden = a.invalidos === 0;
}
function atualizarArquivoCsvSelecionado() {
  const arquivo = $('arquivoCsv').files?.[0];
  $('arquivoCsvSelecionado').textContent = arquivo ? arquivo.name : 'Nenhum arquivo selecionado';
  $('importarCsv').disabled = !estado.sha || !arquivo;
}
function cancelarImportacaoCsv() {
  estado.importacao = null;
  $('painelCsv').hidden = true;
  $('arquivoCsv').value = '';
  atualizarArquivoCsvSelecionado();
}
async function abrirImportacaoCsv(arquivo) {
  if (!arquivo) return;
  if (!/\.csv$/i.test(arquivo.name)) { mensagem('Selecione um arquivo com extensão .csv.', 'erro'); return; }
  if (arquivo.size > 512000) { mensagem('O arquivo CSV deve ter até 500 KB.', 'erro'); return; }
  try {
    const bytes = await arquivo.arrayBuffer();
    let texto;
    try { texto = new TextDecoder('utf-8', { fatal: true }).decode(bytes); }
    catch { texto = new TextDecoder('windows-1252').decode(bytes); }
    const registros = prepararCsv(texto.replace(/^\uFEFF/, ''));
    estado.relatorioCsv=null;$('relatorioCsv').hidden=true;
    estado.importacao = { nome: arquivo.name, registros };
    $('painelCsv').hidden = false;
    renderizarPreviaCsv();
    $('painelCsv').scrollIntoView({ behavior: 'smooth', block: 'start' });
    mensagem('Arquivo CSV lido. Confira a prévia antes de acrescentar os eventos.', 'alerta');
  } catch (erro) {
    cancelarImportacaoCsv();
    mensagem(`Não foi possível ler o CSV: ${erro.message}`, 'erro');
  }
}
function confirmarImportacaoCsv() {
  if (publicando || !estado.importacao || !estado.sha) return;
  if(estado.formularioAlterado){mensagem('Salve ou descarte o formulário antes de confirmar a importação.','alerta');return;}
  const a = avaliarImportacaoCsv();
  if (!a.novos || a.erroGeral) { renderizarPreviaCsv(); return; }
  if (!confirm(`Acrescentar ${a.novos} evento(s) à agenda? ${a.invalidos} inválido(s) serão rejeitados e ${a.duplicados} duplicado(s) ignorados. Os eventos atuais serão mantidos. Os novos eventos serão salvos agora.`)) return;
  for (const r of a.resultado) if (r.status === 'Novo') estado.agenda.push({ ...r.evento, id:novoEventoId(), _key: chave() });
  estado.alterado = true;
  estado.relatorioCsv={ nome: estado.importacao.nome, ...a };
  cancelarImportacaoCsv();
  renderizar();renderizarRelatorioCsv();
  publicar();
}
/* Cadastro de Locais é a única origem de endereços e mapas da agenda. */
function encontrarLocal(nome) {
  return localAgendaIdentificado({local:nome},estado.locais);
}
function localDoEvento(evento) {
  return localAgendaIdentificado(evento,estado.locais);
}
async function carregarLocais() {
  const r=await fetch('/api/admin/locais',{cache:'no-store',credentials:'same-origin'});
  const d=await r.json().catch(()=>({}));
  if(!r.ok||!Array.isArray(d.locais))throw new Error(d.erro||'Cadastro de Centros e Locais indisponível. Recarregue a página.');
  estado.locais=d.locais;
  const lista=$('local');lista.replaceChildren();
  const inicial=document.createElement('option');inicial.value='';inicial.textContent='Selecione um Centro ou local';lista.append(inicial);
  for(const local of estado.locais.filter(l=>!/^(?:you\s*tube|instagram)$/i.test(l.nome))) {
    const opt=document.createElement('option');opt.value=local.nome;opt.textContent=local.nome;lista.append(opt);
  }
  const youtube=document.createElement('option');youtube.value='YouTube';youtube.textContent='YouTube';lista.append(youtube);
  const instagram=document.createElement('option');instagram.value='Instagram';instagram.textContent='Instagram';lista.append(instagram);
}
function atualizarAvisoLocal() {
  const l=encontrarLocal($('local').value);
  $('avisoLocal').textContent=l?.virtual?'Evento on-line, sem Centro cadastrado. Informe o link da transmissão, se disponível.':l
    ? 'Endereço e mapa vinculados ao cadastro. Para corrigir, use a aba Locais.'
    : 'Selecione um Centro ou Local cadastrado. Locais não cadastrados não podem ser salvos na agenda.';
  const bloco=$('blocoEnderecoLocal');
  bloco.hidden=!l||!!l.virtual;
  if(!l||l.virtual)return;
  $('enderecoLocalResumo').textContent=[l.endereco,l.bairro,[l.cidade,l.uf].filter(Boolean).join('/')].filter(Boolean).join(' · ');
  const link=$('mapaLocalResumo');
  link.hidden=!/^https:\/\/[^\s]+$/i.test(l.maps||'');
  if(!link.hidden)link.href=l.maps;
}
function aplicarLocalDigitado() {
  const l=encontrarLocal($('local').value);
  $('idLocal').value=l?.id||'';
  if(l)$('local').value=l.nome;
  // Não transferir automaticamente um link de transmissão de outro Centro.
  const anterior=estado.agenda.find(e=>e._key===estado.selecionado);
  if(anterior&&l&&chaveCompromisso({...anterior,data:'',horario:''},estado.locais)!==chaveCompromisso({local:l.nome,localId:l.id,data:'',horario:''},estado.locais)&&$('link').value===anterior.link){
    mensagem('Centro alterado. Confira se o link específico do evento continua correto.','alerta');
  }
  $('local').setCustomValidity('');
  estado.formularioAlterado=true;
  atualizarAvisoLocal();
}
function textoCsvCelula(v) { let s=String(v??''); if(/^[\s]*[=+@-]/.test(s))s="'"+s; return /[;"\n\r]/.test(s)?'"'+s.replace(/"/g,'""')+'"':s; }
function baixarRelatorioCsv(a) {
  if(!a)return;
  const linhas=[['linha','data','horario','titulo','local','link','status','motivo']];
  for(const r of a.resultado.filter(x=>x.status!=='Novo')) linhas.push([r.linha,r.evento.data||'',r.evento.horario||'',r.evento.titulo||'',r.evento.local||'',r.evento.link||'',r.status==='Inválido'?'Rejeitado':'Duplicado',r.detalhe]);
  const csv='\uFEFF'+linhas.map(row=>row.map(textoCsvCelula).join(';')).join('\r\n')+'\r\n';
  const url=URL.createObjectURL(new Blob([csv],{type:'text/csv;charset=utf-8'}));
  const link=document.createElement('a');link.href=url;link.download='relatorio-importacao-agenda.csv';document.body.append(link);link.click();link.remove();setTimeout(()=>URL.revokeObjectURL(url),1000);
}
function renderizarRelatorioCsv() {
  const a=estado.relatorioCsv;if(!a)return;
  $('relatorioCsv').hidden=false;
  $('resumoRelatorioCsv').textContent=`Arquivo: ${a.nome} · ${a.novos} adicionados à lista · ${a.invalidos} rejeitados · ${a.duplicados} duplicados ignorados. ${estado.alterado ? 'Publicação ainda pendente.' : 'Alterações publicadas.'}`;
  const corpo=$('linhasErrosCsv');corpo.replaceChildren();
  const erros=a.resultado.filter(r=>r.status==='Inválido');
  if(!erros.length){const tr=document.createElement('tr'),td=document.createElement('td');td.colSpan=6;td.textContent='Nenhum registro rejeitado.';tr.append(td);corpo.append(tr);}
  for(const r of erros){const tr=document.createElement('tr');for(const v of [r.linha,r.evento.data,r.evento.horario,r.evento.titulo,r.evento.local,r.detalhe])adicionarCelulaCsv(tr,String(v||''));corpo.append(tr);}
  $('baixarErrosCsv').disabled=a.invalidos===0&&a.duplicados===0;
}
$('local').addEventListener('input',()=>{ $('idLocal').value=''; $('local').setCustomValidity(''); atualizarAvisoLocal(); });
$('local').addEventListener('change',aplicarLocalDigitado);
$('baixarErrosPrevia').addEventListener('click',()=>baixarRelatorioCsv(avaliarImportacaoCsv()));
$('baixarErrosCsv').addEventListener('click',()=>baixarRelatorioCsv(estado.relatorioCsv));
$('selecionarCsv').addEventListener('click', () => $('arquivoCsv').click());
$('arquivoCsv').addEventListener('change', atualizarArquivoCsvSelecionado);
$('importarCsv').addEventListener('click', () => abrirImportacaoCsv($('arquivoCsv').files?.[0]));
$('cancelarCsv').addEventListener('click', cancelarImportacaoCsv);
$('confirmarCsv').addEventListener('click', confirmarImportacaoCsv);

$('fecharMensagem').addEventListener('click',()=>{ $('mensagem').hidden = true; });
$('formEvento').addEventListener('submit',e=>{e.preventDefault();if(!publicando&&estado.sha&&salvarNaLista({silencioso:true}))publicar();});
$('formEvento').addEventListener('input',()=>{estado.formularioAlterado=true;$('link').setCustomValidity('');});
$('novo').addEventListener('click',()=>{if(confirmarDescarte()){formularioEmBranco();$('titulo').focus();}});
$('cancelar').addEventListener('click',()=>{if(confirmarDescarte())formularioEmBranco();});
$('excluir').addEventListener('click',()=>{
  const e=estado.agenda.find(x=>x._key===estado.selecionado);if(!e)return;
  if(publicando||!estado.sha||!confirm(`Excluir “${e.titulo}” da agenda?`))return;
  estado.agenda=estado.agenda.filter(x=>x._key!==e._key);estado.alterado=true;formularioEmBranco();publicar();
});
$('tentarAgenda').addEventListener('click',publicar);
$('busca').addEventListener('input',renderizar);$('filtro').addEventListener('change',renderizar);
$('ordenarAgenda').addEventListener('click',()=>{
  estado.ordemDesc=!estado.ordemDesc;
  const botao=$('ordenarAgenda');
  const descricao=estado.ordemDesc
    ? 'Mais recentes primeiro. Clique para mostrar os mais antigos primeiro.'
    : 'Mais antigos primeiro. Clique para mostrar os mais recentes primeiro.';
  botao.setAttribute('aria-pressed',String(estado.ordemDesc));
  botao.setAttribute('aria-label',descricao);
  botao.title=descricao;
  renderizar();
});
window.addEventListener('beforeunload',e=>{if(estado.alterado||estado.formularioAlterado){e.preventDefault();e.returnValue='';}});
carregar();

