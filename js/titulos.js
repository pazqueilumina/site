/* Padrão editorial de títulos do Paz que Ilumina: Title Case em português. Não regrava dados históricos. */
function formatarTituloSite(titulo) {
  const texto = String(titulo || '').trim().toLocaleLowerCase('pt-BR');
  const pequenas = new Set(('a o as os um uma uns umas de do da dos das em no na nos nas num numa nuns numas ao aos à às por pelo pela pelos pelas para com sem sob sobre entre contra até desde após perante ante durante e ou nem mas que se como quando enquanto porque porém pois qual quais cujo cuja cujos cujas onde janeiro fevereiro março abril maio junho julho agosto setembro outubro novembro dezembro segunda-feira terça-feira quarta-feira quinta-feira sexta-feira sábado domingo').split(' '));
  const especiais = {youtube:'YouTube', instagram:'Instagram', whatsapp:'WhatsApp', eua:'EUA', tdah:'TDAH', toc:'TOC', ibge:'IBGE', pdf:'PDF', csv:'CSV', onu:'ONU', oms:'OMS', feb:'FEB', ti:'TI', ia:'IA', qr:'QR', ddd:'DDD', 'd.c.':'d.C.', 'a.c.':'a.C.'};
  const inicial = palavra => palavra.charAt(0).toLocaleUpperCase('pt-BR') + palavra.slice(1);
  let anterior = 0, inicio = true;
  return texto.replace(/(?:[ad]\.\s*c\.|[\p{L}\p{M}\p{N}]+(?:[-’'][\p{L}\p{M}\p{N}]+)*)/gu, (palavra, pos) => {
    const separador = texto.slice(anterior, pos);
    if (/[.!?:]/.test(separador) || /\s[-–—]\s/.test(separador)) inicio = true;
    anterior = pos + palavra.length;
    const abreviatura = palavra.replace(/\s/g,'');
    let resultado;
    if (Object.hasOwn(especiais, abreviatura)) resultado = especiais[abreviatura];
    else if (/^(?:ii|iii|iv|vi|vii|viii|ix|xi|xii|xiii|xiv|xv|xvi|xvii|xviii|xix|xx)$/.test(palavra)) resultado = palavra.toUpperCase();
    else if (palavra === 'x' && /raio\s+$/.test(texto.slice(0,pos))) resultado = 'X';
    else resultado = inicio || !pequenas.has(palavra) ? inicial(palavra) : palavra;
    inicio = false;
    return resultado;
  });
}

/* Normaliza caixa alta sem alterar títulos já escritos em caixa mista. */
function normalizarTituloCadastro(titulo) {
 const texto=String(titulo||'').trim();
 if(texto!==texto.toLocaleUpperCase('pt-BR')||texto===texto.toLocaleLowerCase('pt-BR'))return texto;
 const siglas={eua:'EUA',tdah:'TDAH',toc:'TOC',ibge:'IBGE',pdf:'PDF',csv:'CSV',onu:'ONU',oms:'OMS',youtube:'YouTube',instagram:'Instagram',feb:'FEB'};
 return formatarTituloSite(texto).replace(/[\p{L}]+/gu,p=>siglas[p.toLocaleLowerCase('pt-BR')]||p);
}
