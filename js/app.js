/* ============================================================
   APP — Estudos e Reflexões Espíritas
   Renderiza o layout (barra lateral, topo) e as páginas a
   partir dos dados de js/dados.js
   ============================================================ */

"use strict";

/* ---------------- ÍCONES (SVG inline) ---------------- */

function icone(nome, extra) {
  const corpos = {
    inicio: '<path d="M3 9l9-7 9 7v11a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z"/><polyline points="9 22 9 12 15 12 15 22"/>',
    apresentacao: '<rect x="2" y="3" width="20" height="14" rx="2"/><line x1="12" y1="17" x2="12" y2="20"/><line x1="8" y1="21" x2="16" y2="21"/>',
    video: '<circle cx="12" cy="12" r="10"/><polygon points="10 8 16 12 10 16 10 8"/>',
    audio: '<path d="M3 18v-6a9 9 0 0 1 18 0v6"/><path d="M21 19a2 2 0 0 1-2 2h-1a2 2 0 0 1-2-2v-3a2 2 0 0 1 2-2h3zM3 19a2 2 0 0 0 2 2h1a2 2 0 0 0 2-2v-3a2 2 0 0 0-2-2H3z"/>',
    slides: '<path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/><polyline points="14 2 14 8 20 8"/><line x1="16" y1="13" x2="8" y2="13"/><line x1="16" y1="17" x2="8" y2="17"/>',
    agenda: '<rect x="3" y="4" width="18" height="18" rx="2"/><line x1="16" y1="2" x2="16" y2="6"/><line x1="8" y1="2" x2="8" y2="6"/><line x1="3" y1="10" x2="21" y2="10"/>',
    tema: '<path d="M20.59 13.41l-7.17 7.17a2 2 0 0 1-2.83 0L2 12V2h10l8.59 8.59a2 2 0 0 1 0 2.83z"/><line x1="7" y1="7" x2="7.01" y2="7"/>',
    pessoa: '<path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2"/><circle cx="12" cy="7" r="4"/>',
    pin: '<path d="M21 10c0 7-9 13-9 13s-9-6-9-13a9 9 0 0 1 18 0z"/><circle cx="12" cy="10" r="3"/>',
    coracao: '<path d="M20.84 4.61a5.5 5.5 0 0 0-7.78 0L12 5.67l-1.06-1.06a5.5 5.5 0 0 0-7.78 7.78l1.06 1.06L12 21.23l7.78-7.78 1.06-1.06a5.5 5.5 0 0 0 0-7.78z"/>',
    info: '<circle cx="12" cy="12" r="10"/><line x1="12" y1="16" x2="12" y2="12"/><line x1="12" y1="8" x2="12.01" y2="8"/>',
    email: '<path d="M4 4h16c1.1 0 2 .9 2 2v12c0 1.1-.9 2-2 2H4c-1.1 0-2-.9-2-2V6c0-1.1.9-2 2-2z"/><polyline points="22,6 12,13 2,6"/>',
    instagram: '<rect x="2" y="2" width="20" height="20" rx="5"/><circle cx="12" cy="12" r="4"/><line x1="17.5" y1="6.5" x2="17.51" y2="6.5"/>',
    youtube: '<rect x="2" y="5" width="20" height="14" rx="4" fill="currentColor" stroke="none"/><path d="m10 9 6 3-6 3z" fill="#fff" stroke="none"/>',
    busca: '<circle cx="11" cy="11" r="8"/><line x1="21" y1="21" x2="16.65" y2="16.65"/>',
    seta: '<polyline points="9 18 15 12 9 6"/>',
    relogio: '<circle cx="12" cy="12" r="10"/><polyline points="12 6 12 12 16 14"/>',
    download: '<path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/><polyline points="7 10 12 15 17 10"/><line x1="12" y1="15" x2="12" y2="3"/>',
    externo: '<path d="M18 13v6a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h6"/><polyline points="15 3 21 3 21 9"/><line x1="10" y1="14" x2="21" y2="3"/>',
    livro: '<path d="M4 19.5A2.5 2.5 0 0 1 6.5 17H20"/><path d="M6.5 2H20v20H6.5A2.5 2.5 0 0 1 4 19.5v-15A2.5 2.5 0 0 1 6.5 2z"/>',
    folha: '<path d="M11 20A7 7 0 0 1 9.8 6.1C15.5 5 17 4.48 19 2c1 2 2 4.18 2 8 0 5.5-4.78 10-10 10Z"/><path d="M2 21c0-3 1.85-5.36 5.08-6C9.5 14.52 12 13 13 12"/>',
    espirito: '<path d="M12 3l1.9 5.1L19 10l-5.1 1.9L12 17l-1.9-5.1L5 10l5.1-1.9z"/><path d="M19 15l.7 1.8L21.5 17.5l-1.8.7L19 20l-.7-1.8-1.8-.7 1.8-.7z"/>',
    cruz: '<line x1="12" y1="4" x2="12" y2="20"/><line x1="5" y1="10" x2="19" y2="10"/>',
    play: '<polygon points="6 4 20 12 6 20 6 4" fill="currentColor" stroke="none"/>',
    menu: '<line x1="3" y1="6" x2="21" y2="6"/><line x1="3" y1="12" x2="21" y2="12"/><line x1="3" y1="18" x2="21" y2="18"/>'
  };
  return '<svg class="icone' + (extra ? " " + extra : "") + '" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' + (corpos[nome] || "") + "</svg>";
}

const LOGO_LOTUS =
  '<svg class="logo-icone" viewBox="0 0 48 48" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' +
  '<path d="M24 8c4.5 5.5 6.5 10 6.5 15.5 0 5.5-2.6 9.7-6.5 12-3.9-2.3-6.5-6.5-6.5-12C17.5 18 19.5 13.5 24 8z"/>' +
  '<path d="M24 35.5c-5.5.4-11.5-2.2-15.5-8.5 4.8-1.4 9-.6 12.3 2.3"/>' +
  '<path d="M24 35.5c5.5.4 11.5-2.2 15.5-8.5-4.8-1.4-9-.6-12.3 2.3"/>' +
  '<path d="M10.5 27.5C8.6 30.2 7.5 33 7.4 36.4c3-.1 5.6-1 7.7-2.5"/>' +
  '<path d="M37.5 27.5c1.9 2.7 3 5.5 3.1 8.9-3-.1-5.6-1-7.7-2.5"/>' +
  "</svg>";

/* ---------------- CENAS ILUSTRADAS (SVG) ---------------- */

let _cenaSeq = 0;

function cena(chave) {
  const id = "cena" + (++_cenaSeq);
  const cenas = {
    amanhecer: `
      <defs><linearGradient id="${id}" x1="0" y1="0" x2="0" y2="1">
        <stop offset="0" stop-color="#fdf4e4"/><stop offset="0.55" stop-color="#f9dcae"/><stop offset="1" stop-color="#f0b077"/>
      </linearGradient></defs>
      <rect width="400" height="225" fill="url(#${id})"/>
      <circle cx="205" cy="128" r="44" fill="#f7c877" opacity="0.9"/>
      <circle cx="205" cy="128" r="58" fill="#f9d896" opacity="0.35"/>
      <path d="M0 150 L70 98 L140 150 L215 104 L290 152 L400 108 L400 225 L0 225 Z" fill="#d8b98c" opacity="0.55"/>
      <path d="M0 172 L85 128 L175 172 L255 138 L345 176 L400 152 L400 225 L0 225 Z" fill="#9a8260" opacity="0.6"/>
      <rect y="150" width="400" height="30" fill="#ffffff" opacity="0.14"/>
      <g fill="#4a3f2e" opacity="0.85">
        <polygon points="352,80 366,112 338,112"/>
        <polygon points="352,94 370,130 334,130"/>
        <polygon points="352,110 374,150 330,150"/>
        <rect x="349" y="148" width="6" height="14"/>
      </g>`,
    evangelho: `
      <defs><linearGradient id="${id}" x1="0" y1="0" x2="0" y2="1">
        <stop offset="0" stop-color="#eaf1f8"/><stop offset="1" stop-color="#d3e2f0"/>
      </linearGradient></defs>
      <rect width="400" height="225" fill="url(#${id})"/>
      <g stroke="#e9d9b8" stroke-width="2" opacity="0.9">
        <line x1="200" y1="28" x2="200" y2="44"/><line x1="160" y1="36" x2="172" y2="48"/>
        <line x1="240" y1="36" x2="228" y2="48"/><line x1="140" y1="62" x2="156" y2="70"/>
        <line x1="260" y1="62" x2="244" y2="70"/>
      </g>
      <circle cx="200" cy="66" r="14" fill="#f2c879" opacity="0.9"/>
      <path d="M200 62 l2.6 5.4 6 .9-4.3 4.2 1 6-5.3-2.8-5.3 2.8 1-6-4.3-4.2 6-.9z" fill="#fff" opacity="0.95"/>
      <g>
        <path d="M200 92 C 178 82, 148 82, 128 92 L 128 158 C 148 148, 178 148, 200 158 C 222 148, 252 148, 272 158 L 272 92 C 252 82, 222 82, 200 92 Z" fill="#ffffff" stroke="#1e3a5f" stroke-width="3"/>
        <line x1="200" y1="92" x2="200" y2="158" stroke="#1e3a5f" stroke-width="3"/>
        <g stroke="#8fa8c4" stroke-width="2.4" stroke-linecap="round">
          <line x1="144" y1="106" x2="184" y2="100"/><line x1="144" y1="118" x2="184" y2="112"/><line x1="144" y1="130" x2="172" y2="126"/>
          <line x1="216" y1="100" x2="256" y2="106"/><line x1="216" y1="112" x2="256" y2="118"/><line x1="216" y1="126" x2="244" y2="130"/>
        </g>
      </g>`,
    maos: `
      <defs><linearGradient id="${id}" x1="0" y1="0" x2="0" y2="1">
        <stop offset="0" stop-color="#f9ece7"/><stop offset="1" stop-color="#f0d8d0"/>
      </linearGradient></defs>
      <rect width="400" height="225" fill="url(#${id})"/>
      <path d="M200 62 c 14 -20 44 -16 44 8 c 0 20 -26 36 -44 50 c -18 -14 -44 -30 -44 -50 c 0 -24 30 -28 44 -8 z" fill="#c96b5e" opacity="0.9"/>
      <g fill="none" stroke="#1e3a5f" stroke-width="4" stroke-linecap="round" opacity="0.75">
        <path d="M112 150 c 26 -18 58 -26 88 -26 c 30 0 62 8 88 26"/>
        <path d="M96 172 c 30 -22 66 -32 104 -32 c 38 0 74 10 104 32"/>
      </g>
      <g stroke="#ffffff" stroke-width="3" stroke-linecap="round" opacity="0.8">
        <line x1="170" y1="86" x2="182" y2="98"/><line x1="200" y1="78" x2="200" y2="94"/>
      </g>`,
    semente: `
      <defs><linearGradient id="${id}" x1="0" y1="0" x2="0" y2="1">
        <stop offset="0" stop-color="#f4f1de"/><stop offset="0.6" stop-color="#e8ecc9"/><stop offset="1" stop-color="#d8e2b8"/>
      </linearGradient></defs>
      <rect width="400" height="225" fill="url(#${id})"/>
      <circle cx="200" cy="150" r="40" fill="#f4c97b" opacity="0.85"/>
      <path d="M0 158 L90 118 L180 158 L270 120 L360 160 L400 140 L400 225 L0 225 Z" fill="#b9c391" opacity="0.6"/>
      <g fill="#4c7a45">
        <path d="M200 150 C 200 120 200 100 200 84 L 206 84 C 206 104 206 126 206 150 Z"/>
        <path d="M202 108 C 178 106 164 92 162 70 C 186 72 200 86 202 108 Z"/>
        <path d="M204 122 C 228 120 242 106 244 84 C 220 86 206 100 204 122 Z" opacity="0.85"/>
        <path d="M178 154 q 22 -12 44 0 q -22 14 -44 0 z" opacity="0.4"/>
      </g>`,
    luz: `
      <defs><linearGradient id="${id}" x1="0" y1="0" x2="0" y2="1">
        <stop offset="0" stop-color="#eef1f9"/><stop offset="1" stop-color="#ccd8ee"/>
      </linearGradient></defs>
      <rect width="400" height="225" fill="url(#${id})"/>
      <g stroke="#8fa3c9" stroke-width="2.5" opacity="0.7">
        <line x1="200" y1="34" x2="200" y2="62"/><line x1="152" y1="48" x2="166" y2="70"/>
        <line x1="248" y1="48" x2="234" y2="70"/><line x1="120" y1="82" x2="142" y2="96"/>
        <line x1="280" y1="82" x2="258" y2="96"/>
      </g>
      <circle cx="200" cy="118" r="30" fill="#f4d489" opacity="0.55"/>
      <circle cx="200" cy="118" r="18" fill="#f7dd9e"/>
      <path d="M200 96 c 5 8 9 13 9 20 c 0 8 -4 15 -9 22 c -5 -7 -9 -14 -9 -22 c 0 -7 4 -12 9 -20 z" fill="#e8b455"/>
      <path d="M0 158 L400 158 L400 225 L0 225 Z" fill="#1e3a5f" opacity="0.18"/>
      <g stroke="#1e3a5f" stroke-width="3" stroke-linecap="round" opacity="0.5">
        <path d="M150 176 q 50 18 100 0"/>
      </g>`,
    familia: `
      <defs><linearGradient id="${id}" x1="0" y1="0" x2="0" y2="1">
        <stop offset="0" stop-color="#faf1e0"/><stop offset="1" stop-color="#f0dfc2"/>
      </linearGradient></defs>
      <rect width="400" height="225" fill="url(#${id})"/>
      <g fill="#1e3a5f" opacity="0.8">
        <circle cx="150" cy="92" r="15"/>
        <path d="M150 110 c -22 0 -34 14 -36 34 l 72 0 c -2 -20 -14 -34 -36 -34 z"/>
        <circle cx="250" cy="98" r="13"/>
        <path d="M250 114 c -19 0 -29 12 -31 30 l 62 0 c -2 -18 -12 -30 -31 -30 z"/>
        <circle cx="200" cy="120" r="10"/>
        <path d="M200 132 c -15 0 -23 10 -25 24 l 50 0 c -2 -14 -10 -24 -25 -24 z" opacity="0.85"/>
      </g>
      <path d="M200 84 c 8 -11 25 -9 25 5 c 0 11 -15 20 -25 28 c -10 -8 -25 -17 -25 -28 c 0 -14 17 -16 25 -5 z" fill="#c96b5e" opacity="0.85"/>`,
    montanha: `
      <defs><linearGradient id="${id}" x1="0" y1="0" x2="0" y2="1">
        <stop offset="0" stop-color="#edf3f1"/><stop offset="1" stop-color="#d2e2db"/>
      </linearGradient></defs>
      <rect width="400" height="225" fill="url(#${id})"/>
      <path d="M0 150 L100 74 L190 150 L280 88 L400 156 L400 225 L0 225 Z" fill="#a8c3b4" opacity="0.7"/>
      <path d="M0 178 L110 118 L220 178 L320 128 L400 172 L400 225 L0 225 Z" fill="#5f7d6d" opacity="0.65"/>
      <path d="M100 74 L124 92 L112 100 L132 116 L100 74 Z" fill="#ffffff" opacity="0.7"/>
      <path d="M280 88 L302 106 L290 112 L308 128 L280 88 Z" fill="#ffffff" opacity="0.7"/>
      <path d="M170 225 C 200 190 240 185 262 160 C 250 196 220 208 208 225 Z" fill="#f7f3e8" opacity="0.9"/>`
  };
  return (
    '<svg class="cena" viewBox="0 0 400 225" preserveAspectRatio="xMidYMid slice" aria-hidden="true">' +
    (cenas[chave] || cenas.amanhecer) +
    "</svg>"
  );
}

/* ---------------- SÉRIES (aparência por série) ---------------- */

const APARENCIA_SERIE = {
  "ultimos-dias": { etiqueta: "Últimos dias", classe: "etiqueta-ultimos-dias", icone: "cruz",    cor: "areia",     arte: "luz" },
  "ministerio":   { etiqueta: "Ministério",   classe: "etiqueta-ministerio",   icone: "pessoa",   cor: "azul",     arte: "montanha" },
  "parabolas":    { etiqueta: "Parábolas",    classe: "etiqueta-parabolas",    icone: "folha",    cor: "verde",    arte: "semente" },
  "evangelho":    { etiqueta: "Evangelho",    classe: "etiqueta-evangelho",    icone: "livro",    cor: "roxo",     arte: "evangelho" },
  "doutrina":     { etiqueta: "Doutrina",     classe: "etiqueta-doutrina",     icone: "espirito", cor: "vermelho", arte: "amanhecer" },
  "temas":        { etiqueta: "Reflexões",         classe: "etiqueta-temas",        icone: "coracao",  cor: "areia",    arte: "maos" }
};

/* ---------------- NORMALIZAÇÃO DOS DADOS ---------------- */

/* Tempo de cada apresentação: sempre HH:MM:SS, inclusive vídeos abaixo de uma hora. */
function formatarDuracaoApresentacao(valor) {
 const partes=String(valor||'').trim().split(':');
 if(partes.length<2||partes.length>3||partes.some(p=>!/^\d{1,3}$/.test(p)))return '';
 const nums=partes.map(Number);
 const [horas,minutos,segundos]=partes.length===2?[0,nums[0],nums[1]]:nums;
 if(minutos>59||segundos>59)return '';
 return [horas,minutos,segundos].map(n=>String(n).padStart(2,'0')).join(':');
}

function prepararApresentacoes() {
  return (DADOS.videos || []).map((v, i) => {
    const aparencia = APARENCIA_SERIE[v.s] || APARENCIA_SERIE.temas;
    return {
      id: v.id,
      pid: v.pid || "",
      titulo: tituloFraseApresentacao(v.t),
      tituloOriginal: v.t,
      serie: v.s,
      serieNome: (DADOS.series && DADOS.series[v.s]) || "Reflexões",
      etiquetaClasse: aparencia.etiqueta,
      etiquetaClasseCss: aparencia.classe,
      iconeTema: aparencia.icone,
      corTema: aparencia.cor,
      data: v.d,
      duracao: formatarDuracaoApresentacao(v.dur),
      thumb: v.thumb || (v.id ? "https://i.ytimg.com/vi/" + v.id + "/hq720.jpg" : ""),
      youtube: v.videoUrl || "https://www.youtube.com/watch?v=" + v.id,
      audio: v.audio || null,
      audioPlataforma: v.audioPlataforma || null,
      slides: v.slides || null,
      autor: DADOS.site.autor || "",
      local: DADOS.site.canalNome || "You Tube",
      centroId: v.centroId || "",
      centroNome: v.centroNomeAgenda || (v.centroId === "youtube" ? "You Tube" : ((CADASTRO_LOCAIS_AGENDA.find(l => l.id === v.centroId) || {}).nome || "")),
      descricao: v.descricao || "",
      arte: aparencia.arte === "maos" && i % 2 ? "familia" : aparencia.arte
    };
  });
}

/* ---------------- UTILITÁRIOS ---------------- */

const MESES_ABREV = ["jan.", "fev.", "mar.", "abr.", "mai.", "jun.", "jul.", "ago.", "set.", "out.", "nov.", "dez."];
const MESES_CURTO = ["JAN", "FEV", "MAR", "ABR", "MAI", "JUN", "JUL", "AGO", "SET", "OUT", "NOV", "DEZ"];

function escapar(texto) {
  return String(texto == null ? "" : texto)
    .replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;").replace(/'/g, "&#39;");
}

/* Atributos padronizados para eventos de mídia no GoatCounter.
   IDs permanentes evitam fragmentar o ranking quando o título muda. */
function atributosEventoMidia(tipo, item) {
  const id = tipo === "short" ? item.sid : item.pid;
  const padrao = tipo === "short" ? /^SHO-[0-9]{4,}$/ : /^PAL-[0-9]{4,}$/;
  if (!padrao.test(String(id || ""))) return "";
  return ' data-midia-tipo="' + escapar(tipo) + '" data-midia-id="' + escapar(id) +
    '" data-midia-titulo="' + escapar(item.titulo || item.t || id) + '"';
}

/* "A PRISÃO DE JESUS" → "A Prisão de Jesus"
   Palavras ligas em minúscula; numerais romanos e siglas (d.C.) preservados. */
const PALAVRAS_MENORES = new Set(["de","da","do","das","dos","e","em","no","na","nos","nas","para","por","com","que","a","o","as","os","um","uma","ao","à","às","aos","se","ou","como"]);
function titleCase(titulo) {
  return String(titulo || "").split(/\s+/).map((p, i) => {
    if (!p) return p;
    const nucleo = p.replace(/[^\p{L}\p{N}.º°]/gu, "");
    // Numeral romano (XVI, IX…) → manter
    if (/^[XxVvIi]{2,}$/.test(nucleo)) return p;
    // Sigla com maiúscula interna (d.C., 6º) → manter
    if (/[A-ZÁÉÍÓÚÂÊÔÃÕÇÜ]/.test(p.slice(1)) && p !== p.toUpperCase()) return p;
    const minuscula = p.toLocaleLowerCase("pt-BR");
    if (i > 0 && PALAVRAS_MENORES.has(minuscula.replace(/[^\p{L}]/gu, ""))) return minuscula;
    return minuscula.charAt(0).toLocaleUpperCase("pt-BR") + minuscula.slice(1);
  }).join(" ");
}

/* Mantém a grafia de frase aprovada em todas as páginas públicas. */
function tituloFraseApresentacao(titulo) {
  return formatarTituloSite(titulo);
}

function fmtData(iso) {
  const [a, m, d] = iso.split("-").map(Number);
  return d + " de " + MESES_ABREV[m - 1] + " de " + a;
}

function fmtAgendaBloco(iso) {
  const [, m, d] = iso.split("-").map(Number);
  return { dia: String(d), mes: MESES_CURTO[m - 1] };
}

/* 20:00 → "20h" · 19:30 → "19h30" */
function fmtHora(h) {
  const [hh, mm] = String(h || "").split(":");
  if (!mm || mm === "00") return (hh || "") + "h";
  return hh + "h" + mm;
}

/* Link do Google Maps para o endereço.
   Eventos online: YouTube → canal; Instagram → perfil. */
function linkMaps(endereco) {
  if (!endereco) return null;
  const e = endereco.toLowerCase();
  if (/you\s*tube/i.test(e)) return DADOS.site.canalYoutube;
  if (e.includes("instagram")) return DADOS.site.instagram || "https://www.instagram.com/consolador.cec/";
  return "https://www.google.com/maps/search/?api=1&query=" + encodeURIComponent(endereco);
}

function ordenarPorDataDesc(lista) {
  return [...lista].sort((x, y) => (x.data < y.data ? 1 : x.data > y.data ? -1 : 0));
}

function dataHojeAgenda() {
  // Todos os eventos da agenda são anunciados no horário do Rio de Janeiro.
  const partes = new Intl.DateTimeFormat("pt-BR", {
    timeZone: "America/Sao_Paulo", year: "numeric", month: "2-digit", day: "2-digit"
  }).formatToParts(new Date());
  const parte = tipo => partes.find(p => p.type === tipo)?.value || "";
  return parte("year") + "-" + parte("month") + "-" + parte("day");
}

function proximosEventos() {
  const chave = dataHojeAgenda();
  return (DADOS.agenda || [])
    .filter((e) => e.data >= chave)
    .sort((x, y) => x.data.localeCompare(y.data) || (x.horario || "99:99").localeCompare(y.horario || "99:99"));
}

/* ---------------- MENU (BARRA LATERAL) ---------------- */

const MENU = [
  { pagina: "inicio", rotulo: "Início", icone: "inicio" },
  { pagina: "apresentacoes", rotulo: "Apresentações", icone: "apresentacao" },
  { pagina: "videos", rotulo: "Vídeos", icone: "video" },
  { pagina: "audios", rotulo: "Áudios", icone: "audio" },
  { pagina: "slides", rotulo: "Slides (PDF)", icone: "slides" },
  { pagina: "agenda", rotulo: "Agenda", icone: "agenda" },
  { pagina: "livro", rotulo: "Livro", icone: "livro" },
  { divisor: true },
  { pagina: "sobre", rotulo: "Sobre", icone: "info" },
  { pagina: "contato", rotulo: "Contato", icone: "email" }
];

function renderizarSidebar() {
  const paginaAtual = document.body.dataset.page;
  const itens = MENU.map((item) => {
    if (item.divisor) return '<hr class="menu-divisor">';
    if (item.emBreve) {
      return (
        '<li class="menu-item"><span title="Disponível em breve">' + icone(item.icone) +
        escapar(item.rotulo) + '<span class="tag-em-breve">em breve</span></span></li>'
      );
    }
    const arquivo = item.pagina === "inicio" ? "index.html" : item.pagina + ".html";
    return (
      '<li class="menu-item"><a href="' + arquivo + '"' +
      (item.pagina === paginaAtual ? ' class="ativo"' : "") + ">" +
      icone(item.icone) + escapar(item.rotulo) + "</a></li>"
    );
  }).join("");

  document.getElementById("sidebar").innerHTML =
    '<a class="logo-bloco" href="index.html" aria-label="' + escapar(DADOS.site.nome) + ' — Início">' +
    '<img class="logo-img" src="img/logo-menu-435.webp" width="435" height="565" alt="' + escapar(DADOS.site.nome + " — " + DADOS.site.tagline) + '">' +
    "</a>" +
    '<ul class="menu">' + itens + "</ul>" +
    '<div class="citacao-menu"><p>“' + escapar(DADOS.citacaoMenu.texto) +
    '”</p><cite>— ' + escapar(DADOS.citacaoMenu.autor) + "</cite></div>";
}

function renderizarTopbar() {
  document.getElementById("topbar").innerHTML =
    '<button class="btn-menu-mobile" id="btnMenu" aria-controls="sidebar" aria-expanded="false" aria-label="Abrir menu">' + icone("menu") + "</button>" +
    '<div class="busca">' + icone("busca") +
    '<input type="search" id="campoBusca" placeholder="Buscar apresentações, temas, autores, eventos..." aria-label="Buscar"></div>';

  const btn = document.getElementById("btnMenu");
  const sidebar = document.getElementById("sidebar");
  const overlay = document.getElementById("overlayMenu");
  const mobile = window.matchMedia("(max-width: 880px)");
  function mostrarMenu(abrir) {
    const aberto = mobile.matches && abrir;
    const estavaAberto = sidebar.classList.contains("aberta");
    sidebar.classList.toggle("aberta", aberto);
    overlay.classList.toggle("visivel", aberto);
    sidebar.inert = mobile.matches && !aberto;
    btn.setAttribute("aria-expanded", String(aberto));
    btn.setAttribute("aria-label", aberto ? "Fechar menu" : "Abrir menu");
    if (aberto) sidebar.querySelector(".menu a.ativo, .menu a[aria-current]")?.focus({preventScroll:true});
    else if (estavaAberto && mobile.matches) btn.focus({preventScroll:true});
  }
  mostrarMenu(false);
  mobile.addEventListener("change", () => mostrarMenu(false));
  btn.addEventListener("click", () => mostrarMenu(!sidebar.classList.contains("aberta")));
  overlay.addEventListener("click", () => mostrarMenu(false));
  document.addEventListener("keydown", ev => {
    if (ev.key === "Escape" && sidebar.classList.contains("aberta")) mostrarMenu(false);
  });
}

/* ---------------- COMPONENTES REUTILIZÁVEIS ---------------- */

/* Fallback de thumbnail: o YouTube devolve uma imagem cinza 120×90 (ou erro 404)
   quando o vídeo não tem a versão HD. Troca por hqdefault e, se persistir,
   remove a imagem para revelar a ilustração de fundo. */
window.__thumbCarregou = function (img) {
  if (img.naturalWidth >= 300) return;
  if (img.src.indexOf("hq720") > -1) img.src = img.src.replace("hq720", "hqdefault");
  else img.remove();
};
window.__thumbErro = function (img) {
  if (img.src.indexOf("hq720") > -1) img.src = img.src.replace("hq720", "hqdefault");
  else img.remove();
};

/* Camada visual da miniatura: ilustração de fundo + thumbnail real do vídeo por cima */
function camadaMidia(item) {
  return (
    cena(item.arte) +
    (item.thumb
      ? '<img class="thumb-img" src="' + escapar(item.thumb) + '" alt="" loading="lazy" onload="__thumbCarregou(this)" onerror="__thumbErro(this)">'
      : "")
  );
}

function miniatura(item) {
  return (
    '<div class="miniatura">' + camadaMidia(item) +
    (item.duracao ? '<span class="selo-duracao">' + escapar(item.duracao) + "</span>" : "") +
    "</div>"
  );
}

function linkCompartilharWhatsApp(item, titulo = item.titulo) {
  if (!/^PAL-[0-9]{4,}$/.test(item?.pid || "") || !PqiVideo.parse(item.youtube || "")) return "";
  const url = "https://pazqueilumina.com.br/p/" + encodeURIComponent(item.pid);
  return '<a class="acao-whatsapp" href="https://wa.me/?text=' + encodeURIComponent(url) + '" target="_blank" rel="noopener noreferrer" aria-label="Compartilhar no WhatsApp: ' + escapar(titulo) + '" title="Compartilhar no WhatsApp"><svg viewBox="0 0 24 24" aria-hidden="true"><path fill="currentColor" d="M17.472 14.382c-.297-.149-1.758-.867-2.03-.967-.273-.099-.471-.148-.67.15-.197.198-.767.966-.94 1.164-.173.198-.347.223-.644.075-.297-.15-1.255-.463-2.39-1.475-.883-.788-1.48-1.761-1.653-2.059-.173-.297-.018-.458.13-.606.134-.133.297-.347.446-.52.149-.174.198-.298.298-.497.099-.198.05-.371-.025-.52-.074-.149-.669-1.611-.916-2.207-.242-.579-.487-.5-.669-.51-.173-.008-.371-.01-.57-.01-.198 0-.52.074-.792.372-.272.297-1.04 1.016-1.04 2.479s1.065 2.875 1.213 3.074c.149.198 2.095 3.2 5.076 4.487.71.306 1.263.489 1.694.626.712.227 1.36.195 1.872.118.571-.085 1.758-.719 2.006-1.413.248-.694.248-1.289.173-1.413-.074-.124-.272-.198-.57-.347m-5.421 7.403h-.004a9.87 9.87 0 0 1-5.031-1.378l-.361-.214-3.741.981.999-3.648-.235-.374a9.87 9.87 0 0 1-1.511-5.26c.002-5.45 4.438-9.884 9.893-9.884 2.64.001 5.122 1.03 6.988 2.898a9.825 9.825 0 0 1 2.893 6.993c-.002 5.45-4.438 9.884-9.89 9.884M12.004 0C5.38 0 .002 5.378 0 12.004c-.001 2.122.554 4.194 1.608 6.022L.107 23.5l5.6-1.47a11.97 11.97 0 0 0 6.292 1.79h.005c6.625 0 12.002-5.379 12.004-12.004A11.95 11.95 0 0 0 20.5 3.312 11.93 11.93 0 0 0 12.004 0"/></svg></a>';
}

function cartaoApresentacao(item, formatoFrase = false, compartilharWhatsApp = false) {
  const link = item.youtube || "#";
  const tituloExibido = formatoFrase ? tituloFraseApresentacao(item.tituloOriginal || item.titulo) : item.titulo;
  const urlCompartilhar = "https://pazqueilumina.com.br/p/" + encodeURIComponent(item.pid || "");
  return (
    '<article class="cartao">' +
    '<a href="' + escapar(link) + '"' + atributosEventoMidia("video", item) + ' target="_blank" rel="noopener" aria-label="' + escapar(tituloExibido) + '">' +
    miniatura(item) + "</a>" +
    '<div class="cartao-corpo">' +
    '<h3><a href="' + escapar(link) + '"' + atributosEventoMidia("video", item) + ' target="_blank" rel="noopener">' + escapar(tituloExibido) + "</a></h3>" +
    '<div class="cartao-meta">' +
    "<span>" + icone("agenda") + fmtData(item.data) + "</span>" +
    "<span>" + icone("tema") + escapar(item.serieNome) + "</span>" +
    (item.centroNome ? '<span class="cartao-centro">' + icone("pin") + escapar(item.centroNome) + '</span>' : '') +
    "</div>" +
    '<div class="cartao-rodape">' +
    '<span class="etiqueta ' + item.etiquetaClasseCss + '">' + item.etiquetaClasse + "</span>" +
    '<div class="cartao-acoes">' +
    (compartilharWhatsApp ? linkCompartilharWhatsApp(item, tituloExibido) : "") +
    (item.youtube ? '<a class="link-icone" href="' + escapar(item.youtube) + '"' + atributosEventoMidia("video", item) + ' target="_blank" rel="noopener">Assistir ' + icone("externo") + "</a>" : "") +
    "</div></div></div></article>"
  );
}

/* Item da agenda.
   compacto=true (home): data + tema + [pin] centro | [relógio] horário.
   completo (agenda): horário sob a data; centro; endereço linkado ao Maps. */

/* Endereços de centros cadastrados são a fonte única da agenda presencial. */
function removerSufixoEnderecoAgenda(texto, parte) {
  if (!parte) return texto;
  const limpo = texto.trim().replace(/[\s,·–—-]+$/g, '');
  if (normalizarLocalAgenda(limpo.slice(-parte.length)) !== normalizarLocalAgenda(parte)) return texto;
  const prefixo = limpo.slice(0, -parte.length);
  if (!/[,·–—\/-]\s*$/.test(prefixo)) return texto;
  return prefixo.replace(/[\s,·–—\/-]+$/g, '');
}

function cadastroDoEventoAgenda(evento) {
  return CADASTRO_LOCAIS_AGENDA.find(l => l.id === evento.localId)
    || CADASTRO_LOCAIS_AGENDA.find(l => normalizarLocalAgenda(l.nome) === normalizarLocalAgenda(evento.local));
}
function eventoOnlineAgenda(evento) {
  const cadastro=cadastroDoEventoAgenda(evento);
  const texto=[cadastro?.nome||'',cadastro?.endereco||'',evento.local||'',evento.endereco||''].join(' ');
  return /(you\s*tube|instagram|on-?line|zoom|meet\.google|teams\.microsoft|web rádio|webrádio)/i.test(texto);
}
function cadastroEnderecoAgenda(evento) {
  // Eventos antigos explicitamente on-line permanecem on-line; os demais
  // sempre usam o endereço atualizado do Cadastro de Locais.
  if(eventoOnlineAgenda(evento))return null;
  return cadastroDoEventoAgenda(evento);
}
function enderecoExibidoAgenda(evento) {
  const original = String(evento.endereco || '').trim();
  if (eventoOnlineAgenda(evento)) return original;
  const cadastro = cadastroEnderecoAgenda(evento);
  const endereco = String(cadastro?.endereco || original).trim();
  if (!endereco) return '';
  // Em um centro vinculado, bairro/cidade/UF vêm sempre do cadastro atualizado.
  const bairro = String(cadastro ? (cadastro.bairro || '') : (evento.bairro || '')).trim();
  const cidade = String(cadastro?.cidade || '').trim();
  const uf = String(cadastro?.uf || '').trim();
  if (!bairro && !cidade) return endereco;
  let rua = endereco;
  if (uf) rua = removerSufixoEnderecoAgenda(rua, uf);
  if (cidade) rua = removerSufixoEnderecoAgenda(rua, cidade);
  if (bairro) rua = removerSufixoEnderecoAgenda(rua, bairro);
  const segmentos = rua.split(/[,·]/).map(normalizarLocalAgenda);
  const temBairro = bairro && segmentos.includes(normalizarLocalAgenda(bairro));
  const temCidade = cidade && segmentos.some(p => p === normalizarLocalAgenda(cidade) || p === normalizarLocalAgenda(cidade + '/' + uf));
  return [rua, bairro && !temBairro ? bairro : '', cidade && !temCidade ? (uf ? cidade + '/' + uf : cidade) : ''].filter(Boolean).join(' · ');
}
function mapaExibidoAgenda(evento, enderecoExibido) {
  const cadastro = cadastroEnderecoAgenda(evento);
  // O mapa de um evento on-line ou excepcional continua sendo o do próprio evento.
  const mapa = cadastro ? (cadastro.maps || '') : (evento.mapa || '');
  if (/^https:\/\/[^\s/]+/i.test(mapa)) return mapa;
  return linkMaps(enderecoExibido.replace(/ · /g, ', ').replace(/\/([A-Z]{2})$/, ', $1'));
}

function linkLocalAgenda(evento) {
  const urlEvento = typeof evento.link === "string" && /^https:\/\/[^\s]+$/i.test(evento.link)
    ? evento.link : null;
  if (eventoOnlineAgenda(evento)) {
    if (urlEvento) return urlEvento;
    // Instagram do Consolador tem perfil público conhecido no cadastro do site.
    if (plataformaEventoAgenda(evento) === 'instagram' && /consolador/i.test(evento.local || '')) {
      return /^https:\/\/[^\s]+$/i.test(DADOS.site.instagram || '') ? DADOS.site.instagram : null;
    }
    // Não inventar canal do YouTube para transmissões sem link cadastrado.
    return null;
  }
  const endereco = enderecoExibidoAgenda(evento);
  return endereco ? mapaExibidoAgenda(evento, endereco) : null;
}

/* Nomes padronizados na interface, sem modificar os registros da Agenda. */
function nomePlataformaVisivel(texto) {
  return String(texto || '').replace(/you\s*tube/gi, 'You Tube')
    .replace(/\b(You Tube|Instagram)\s*\(online\)/gi, '$1');
}
function plataformaEventoAgenda(evento) {
  const cadastro=cadastroDoEventoAgenda(evento);
  const identificacao=[cadastro?.nome||'',cadastro?.endereco||'',evento.endereco||'',evento.local||''].join(' ');
  if (/(you\s*tube|youtu\.be)/i.test(identificacao)) return 'youtube';
  if (/instagram/i.test(identificacao)) return 'instagram';
  return '';
}
function linkDiretoAgenda(evento) {
  return typeof evento.link === 'string' && /^https:\/\/[^\s]+$/i.test(evento.link) ? evento.link : null;
}
function linhaPlataformaAgenda(plataforma, url) {
  const nome = plataforma === 'youtube' ? 'You Tube' : 'Instagram';
  const conteudo = icone(plataforma) + '<span>' + nome + '</span>' + (url ? icone('video') : '');
  const classe = 'agenda-endereco agenda-plataforma agenda-plataforma--' + plataforma;
  return '<div class="agenda-linha">' +
    (url ? '<a class="' + classe + '" href="' + escapar(url) + '" target="_blank" rel="noopener noreferrer" title="Abrir ' + nome + '">' + conteudo + '</a>'
         : '<span class="' + classe + '">' + conteudo + '</span>') +
    '</div>';
}
function linkCalendarioAgenda(e) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(e.data||'') || !/^\d{2}:\d{2}$/.test(e.horario||'')) return '';
  const inicio=e.data.replace(/-/g,'')+'T'+e.horario.replace(':','')+'00';
  const dt=new Date(e.data+'T'+e.horario+':00-03:00');
  if(Number.isNaN(dt.getTime())) return '';
  const fim=new Date(dt.getTime()+3600000);
  const parts=Object.fromEntries(new Intl.DateTimeFormat('en-CA',{timeZone:'America/Sao_Paulo',year:'numeric',month:'2-digit',day:'2-digit',hour:'2-digit',minute:'2-digit',second:'2-digit',hourCycle:'h23'}).formatToParts(fim).map(p=>[p.type,p.value]));
  const fimLocal=parts.year+parts.month+parts.day+'T'+parts.hour+parts.minute+parts.second;
  const local=eventoOnlineAgenda(e)?(linkDiretoAgenda(e)||e.local||'Online'):(enderecoExibidoAgenda(e)||e.local||'');
  return 'https://calendar.google.com/calendar/render?'+new URLSearchParams({action:'TEMPLATE',text:tituloFraseApresentacao(e.titulo)||'Palestra',dates:inicio+'/'+fimLocal,ctz:'America/Sao_Paulo',location:local,details:'Duração estimada em 1 hora. Confirme a duração com o organizador.'}).toString();
}
function itemAgenda(evento, compacto) {
  const bloco = fmtAgendaBloco(evento.data);
  const hora = fmtHora(evento.horario);
  const hoje = evento.data === dataHojeAgenda();
  const classeHoje = hoje ? ' item-agenda--hoje' : '';
  const etiquetaHoje = hoje ? '<span class="agenda-etiqueta-hoje">Hoje</span>' : '';
  const online = eventoOnlineAgenda(evento);
  const plataforma = plataformaEventoAgenda(evento);
  const linkDireto = linkDiretoAgenda(evento);
  const enderecoExibido = enderecoExibidoAgenda(evento);
  const linkPlataforma = linkDireto || (online && plataforma ? linkLocalAgenda(evento) : null);

  if (compacto) {
    const tipo = online ? plataforma : '';
    const linkLocal = online ? (linkPlataforma || linkLocalAgenda(evento)) : linkLocalAgenda(evento);
    const iconeInicio = icone(tipo || 'pin');
    const nomeLocal = escapar(nomePlataformaVisivel(cadastroDoEventoAgenda(evento)?.nome || evento.local));
    const classe = 'agenda-local-link' + (tipo ? ' agenda-plataforma agenda-plataforma--' + tipo : '');
    const local = linkLocal
      ? '<a class="' + classe + '" href="' + escapar(linkLocal) + '" target="_blank" rel="noopener noreferrer" title="' + (online ? 'Abrir transmissão' : 'Ver no Google Maps') + '">' +
        iconeInicio + '<span class="agenda-local-texto">' + nomeLocal + '</span>' + icone(tipo ? 'video' : 'externo') + '</a>'
      : iconeInicio + '<span class="agenda-local-texto">' + nomeLocal + '</span>';
    return (
      '<article class="item-agenda' + classeHoje + '" data-evento="' + escapar(evento.id || "") + '">' +
      '<div class="agenda-data"><div class="agenda-dia">' + bloco.dia + '</div><div class="agenda-mes">' + bloco.mes + '</div><div class="agenda-hora">' + escapar(hora) + '</div></div>' +
      '<div class="agenda-info">' + etiquetaHoje + '<h3>' + escapar(nomePlataformaVisivel(tituloFraseApresentacao(evento.titulo))) + '</h3>' +
      '<div class="agenda-detalhes"><span class="agenda-campo">' + local + '</span></div></div></article>'
    );
  }
  const maps = !online && enderecoExibido ? mapaExibidoAgenda(evento, enderecoExibido) : null;
  const linhaEndereco = !online && enderecoExibido
    ? (maps
      ? '<div class="agenda-linha"><a class="agenda-endereco" href="' + escapar(maps) + '" target="_blank" rel="noopener noreferrer" title="Ver no Google Maps">' + icone('pin') + escapar(nomePlataformaVisivel(enderecoExibido)) + icone('externo') + '</a></div>'
      : '<div class="agenda-linha"><span class="agenda-endereco">' + icone('pin') + escapar(nomePlataformaVisivel(enderecoExibido)) + '</span></div>')
    : online && !plataforma && enderecoExibido
      ? '<div class="agenda-linha"><span class="agenda-endereco">' + icone('video') + escapar(nomePlataformaVisivel(enderecoExibido)) + '</span></div>'
      : '';
  const linhaLink = plataforma
    ? linhaPlataformaAgenda(plataforma, linkPlataforma)
    : linkDireto
      ? '<div class="agenda-linha"><a class="agenda-endereco" href="' + escapar(linkDireto) + '" target="_blank" rel="noopener noreferrer" title="Abrir evento">' + icone('video') + (online ? 'Assistir transmissão' : 'Abrir evento') + icone('externo') + '</a></div>'
      : '';
  return (
    '<article class="item-agenda' + classeHoje + '" data-evento="' + escapar(evento.id || "") + '">' +
    '<div class="agenda-data"><div class="agenda-dia">' + bloco.dia + '</div><div class="agenda-mes">' + bloco.mes + '</div><div class="agenda-hora">' + escapar(hora) + '</div></div>' +
    '<div class="agenda-info">' + etiquetaHoje + '<h3>' + escapar(nomePlataformaVisivel(tituloFraseApresentacao(evento.titulo))) + '</h3>' +
    '<div class="agenda-linha"><span class="agenda-centro">' + escapar(nomePlataformaVisivel(cadastroDoEventoAgenda(evento)?.nome || evento.local)) + '</span></div>' +
    linhaEndereco + linhaLink +
    '<div class="agenda-linha"><a class="agenda-endereco" href="' + escapar(linkCalendarioAgenda(evento)) + '" target="_blank" rel="noopener noreferrer" title="Adicionar ao Google Agenda; duração estimada de 1 hora">' + icone('agenda') + 'Adicionar ao calendário' + icone('externo') + '</a></div>' +
    '</div>' + icone('seta', 'agenda-seta') +
    '</article>'
  );
}

function itemAgendaPassado(evento) {
  const item = itemAgenda(evento, false).replace('class="item-agenda"', 'class="item-agenda item-agenda--passado"');
  return item;
}

/* Temas em destaque: calculados a partir das séries e vídeos */
function pintarTemas() {
  const contagens = {};
  (DADOS.videos || []).forEach((v) => { contagens[v.s] = (contagens[v.s] || 0) + 1; });
  const entradas = Object.entries(DADOS.series || {})
    .map(([chave, nome]) => ({ chave, nome, ...(APARENCIA_SERIE[chave] || APARENCIA_SERIE.temas), total: contagens[chave] || 0 }))
    .sort((a, b) => b.total - a.total);
  return entradas.map((t) =>
    '<a class="item-tema" href="apresentacoes.html?serie=' + encodeURIComponent(t.chave) + '" title="Ver a série ' + escapar(t.nome) + '">' +
    '<span class="tema-icone tema-icone--' + t.cor + '">' + icone(t.icone) + "</span>" +
    "<span><h3>" + escapar(t.nome) + "</h3><p>" + t.total + " apresentações</p></span></a>"
  ).join("");
}

function cabecalhoSecao(titulo, linkArquivo, rotuloLink) {
  return (
    '<div class="cabecalho-secao"><h2>' + titulo + "</h2>" +
    (linkArquivo ? '<a class="link-ver-todas" href="' + linkArquivo + '">' + (rotuloLink || "Ver todas →") + "</a>" : "") +
    "</div>"
  );
}

/* ---------------- PÁGINA: INÍCIO ---------------- */

function renderizarInicio() {
  const principal = document.getElementById("principal");
  const lista = ordenarPorDataDesc(prepararApresentacoes());
  const destaque = lista[0];
  const ultimas = lista.slice(1, 5);
  const eventos = proximosEventos().slice(0, 4);

  principal.innerHTML =
    '<section class="hero">' +
    '<img class="hero-fundo" src="img/banner-paisagem.png" alt="">' +
    '<div class="hero-conteudo">' +
    "<h1>" + escapar(DADOS.hero.titulo) + "</h1>" +
    '<p class="hero-subtitulo">' + escapar(DADOS.hero.subtitulo) + "</p>" +
    '<p class="hero-citacao">“' + escapar(DADOS.hero.citacao) + '”<cite>— ' + escapar(DADOS.hero.autorCitacao) + "</cite></p>" +
    "</div></section>" +

    '<div class="grade-home">' +
    "<div>" +
    '<section class="secao">' + cabecalhoSecao("Apresentação em destaque", "apresentacoes.html") +
    '<article class="cartao-destaque">' +
    '<div class="destaque-midia">' + camadaMidia(destaque) +
    (destaque.duracao ? '<span class="selo-duracao">' + escapar(destaque.duracao) + "</span>" : "") +
    "</div>" +
    '<div class="destaque-info">' +
    '<span class="etiqueta ' + destaque.etiquetaClasseCss + '">' + destaque.etiquetaClasse + "</span>" +
    "<h3>" + escapar(destaque.titulo) + "</h3>" +
    '<div class="destaque-meta">' +
    "<span>" + icone("agenda") + fmtData(destaque.data) + "</span>" +
    "<span>" + icone("tema") + escapar(destaque.serieNome) + "</span>" +
    (destaque.centroNome ? '<span>' + icone("pin") + escapar(destaque.centroNome) + '</span>' : '') +
    "</div>" +
    (destaque.descricao ? '<p class="destaque-descricao">' + escapar(destaque.descricao) + "</p>" : "") +
    '<div class="acoes">' +
    '<a class="botao-acao" href="' + escapar(destaque.youtube) + '"' + atributosEventoMidia("video", destaque) + ' target="_blank" rel="noopener">' + icone("play") + "Assistir</a>" +
    (destaque.audio
      ? '<a class="botao-acao" href="' + escapar(destaque.audio) + '"' + atributosEventoMidia("audio", destaque) + ' target="_blank" rel="noopener">' + icone("audio") + "Ouvir</a>"
      : '<span class="botao-acao botao-acao--desabilitado">' + icone("audio") + "Áudio não disponível</span>") +
    (destaque.slides
      ? '<a class="botao-acao" href="' + escapar(destaque.slides) + '"' + atributosEventoMidia("pdf", destaque) + ' target="_blank" rel="noopener">' + icone("download") + "Baixar PDF</a>"
      : '<span class="botao-acao botao-acao--desabilitado">' + icone("download") + "Apresentação não disponível</span>") +
    linkCompartilharWhatsApp(destaque, destaque.titulo) +
    "</div></div></article></section>" +

    '<section class="secao">' + cabecalhoSecao("Últimas apresentações", "apresentacoes.html") +
    '<div class="grade-cartoes" id="listaUltimas">' +
    (lista.length ? ultimas.map(cartaoApresentacao).join("") : '<div class="vazio">Nenhuma apresentação cadastrada ainda.</div>') +
    "</div></section>" +
    "</div>" +

    '<aside class="coluna-lateral">' +
    '<section class="secao">' + cabecalhoSecao("Agenda de apresentações", "agenda.html", "Ver agenda completa →") +
    '<div class="agenda-lista">' +
    (eventos.length ? eventos.map((e) => itemAgenda(e, true)).join("") : '<div class="vazio">Nova agenda em preparação. Volte em breve!</div>') +
    "</div></section>" +
    '<section class="secao">' + cabecalhoSecao("Temas em destaque", "apresentacoes.html") +
    '<div class="lista-temas">' + pintarTemas() + "</div></section>" +
    "</aside></div>";

  window.__filtroLista = function (termo) {
    const t = termo.trim().toLowerCase();
    const alvo = document.getElementById("listaUltimas");
    if (!alvo) return;
    if (!t) { alvo.innerHTML = ultimas.map(cartaoApresentacao).join(""); return; }

    // Busca em TODAS as palestras E nos Shorts
    const palestras = lista.filter((a) => [a.titulo, a.autor, a.serieNome].join(" ").toLowerCase().includes(t));
    const shortsAchados = (DADOS.shorts || [])
      .map((s, i) => ({ s, i }))
      .filter(({ s }) => s.t.toLowerCase().includes(t));

    let html = "";
    if (palestras.length) {
      html += '<p class="dica-busca">Palestras que combinam com a busca:</p>' +
        palestras.map(cartaoApresentacao).join("");
    }
    if (shortsAchados.length) {
      html += '<p class="dica-busca">Shorts que combinam:</p>' +
        shortsAchados.map(({ s, i }) => cartaoShort(s, i)).join("");
    }
    if (!html) {
      html = '<div class="vazio" style="grid-column:1/-1">Nada encontrado para “' + escapar(termo) + '”.<br><br>' +
        '<a class="botao-acao" href="agenda.html?buscaAgenda=' + encodeURIComponent(termo) + '">Procurar na Agenda</a></div>';
    }
    alvo.innerHTML = html;
  };
}

/* ---------------- LISTA COM FILTRO POR SÉRIE (compartilhada) ---------------- */

function pintarListaComSerie(containerId, lista, filtroSerie) {
  const grade = document.getElementById(containerId);
  const filtradas = filtroSerie ? lista.filter((a) => a.serie === filtroSerie) : lista;
  grade.innerHTML = filtradas.length
    ? filtradas.map(cartaoApresentacao).join("")
    : '<div class="vazio" style="grid-column:1/-1">Nenhuma apresentação encontrada.</div>';
}

function montarChipsSerie(containerSel, filtroSerie, aoTrocar) {
  const cont = document.querySelector(containerSel);
  const params = new URLSearchParams(location.search);
  let serieAtiva = filtroSerie || params.get("serie") || "todas";
  const chaves = Object.entries(DADOS.series || {});
  cont.innerHTML =
    '<button class="chip-filtro' + (serieAtiva === "todas" ? " ativo" : "") + '" data-serie="todas">Todas</button>' +
    chaves.map(([chave, nome]) =>
      '<button class="chip-filtro' + (serieAtiva === chave ? " ativo" : "") + '" data-serie="' + chave + '">' + escapar(nome) + "</button>"
    ).join("");
  cont.addEventListener("click", (ev) => {
    const botao = ev.target.closest(".chip-filtro");
    if (!botao) return;
    serieAtiva = botao.dataset.serie;
    cont.querySelectorAll(".chip-filtro").forEach((b) => b.classList.toggle("ativo", b === botao));
    aoTrocar(serieAtiva === "todas" ? null : serieAtiva);
  });
  return serieAtiva === "todas" ? null : serieAtiva;
}

/* ---------------- PÁGINA: APRESENTAÇÕES ---------------- */

function renderizarApresentacoes() {
  const principal = document.getElementById("principal");
  const termoInicial = new URLSearchParams(location.search).get("q") || "";
  const lista = ordenarPorDataDesc(prepararApresentacoes());
  let filtroSerie = null;

  principal.innerHTML =
    "<h1 class=\"titulo-pagina\">Apresentações</h1>" +
    '<p class="subtitulo-pagina">Todas as palestras do canal ' + escapar(DADOS.site.canalNome) + ' — filtráveis por série e tema.</p>' +
    '<div class="pagina-barra"><div class="filtros" id="filtrosSerie"></div></div>' +
    '<div class="grade-cartoes" id="gradeApresentacoes"></div>';

  filtroSerie = montarChipsSerie("#filtrosSerie", null, (serie) => {
    filtroSerie = serie;
    aplicar(termoBuscaAtual());
  });

  function termoBuscaAtual() {
    return document.getElementById("campoBusca") ? document.getElementById("campoBusca").value : termoInicial;
  }

  function aplicar(termo) {
    const t = (termo || "").trim().toLowerCase();
    const listaFiltrada = lista.filter((a) => {
      const porSerie = !filtroSerie || a.serie === filtroSerie;
      const porTexto = !t || [a.titulo, a.autor, a.serieNome].join(" ").toLowerCase().includes(t);
      return porSerie && porTexto;
    });
    const grade = document.getElementById("gradeApresentacoes");
    grade.innerHTML = listaFiltrada.length
      ? listaFiltrada.map(a => cartaoApresentacao(a, true, true)).join("")
      : '<div class="vazio" style="grid-column:1/-1">Nenhuma apresentação encontrada.</div>';
  }

  aplicar(termoInicial);
  window.__filtroLista = aplicar;
}

/* ---------------- PÁGINA: VÍDEOS ---------------- */

/* Cartão de Short (página Vídeos) */
const ARTES_SHORT = ["luz", "semente", "evangelho", "montanha", "maos", "familia"];

function cartaoShort(s, i) {
  const item = {
    arte: ARTES_SHORT[i % ARTES_SHORT.length],
    // Usar a miniatura HD real do YouTube; o carregador já recua para hqdefault se necessário.
    thumb: "https://i.ytimg.com/vi/" + s.id + "/hq720.jpg"
  };
  const link = "https://www.youtube.com/shorts/" + s.id;
  return (
    '<article class="cartao cartao-short">' +
    '<a class="short-miniatura-link" href="' + escapar(link) + '"' + atributosEventoMidia("short", s) + ' target="_blank" rel="noopener" aria-label="Assistir ' + escapar(s.t) + '">' +
    '<div class="miniatura">' + camadaMidia(item) +
    "</div></a>" +
    '<div class="cartao-corpo">' +
    "<h3>" + escapar(s.t) + "</h3>" +
    '<div class="cartao-rodape">' +
    (document.body.dataset.page === "videos" ? "" : '<span class="etiqueta etiqueta-short">Short</span>') +
    '<a class="link-icone" href="' + escapar(link) + '"' + atributosEventoMidia("short", s) + ' target="_blank" rel="noopener">Assistir ' + icone("externo") + "</a>" +
    "</div></div></article>"
  );
}

function renderizarVideos() {
  const principal = document.getElementById("principal");
  const shorts = (DADOS.shorts || []);
  const termoInicial = new URLSearchParams(location.search).get("q") || "";

  function pintar(termo) {
    const t = (termo || "").trim().toLowerCase();
    const filtrados = t ? shorts.filter((s) => s.t.toLowerCase().includes(t)) : shorts;
    const grade = document.getElementById("gradeVideos");
    grade.innerHTML = filtrados.length
      ? filtrados.map(cartaoShort).join("")
      : '<div class="vazio" style="grid-column:1/-1">Nenhum short encontrado.</div>';
  }

  principal.innerHTML =
    "<h1 class=\"titulo-pagina\">Vídeos</h1>" +
    '<p class="subtitulo-pagina">Shorts e momentos especiais do canal ' + escapar(DADOS.site.canalNome) + '.</p>' +
    '<div class="pagina-barra"><div class="acoes" style="margin:0">' +
    '<a class="botao-acao" href="' + escapar(DADOS.site.canalYoutube) + '" target="_blank" rel="noopener">' + icone("video") + " Ver canal no You Tube " + icone("externo") + "</a>" +
    "</div></div>" +
    '<div class="grade-cartoes" id="gradeVideos"></div>';

  pintar(termoInicial);
  window.__filtroLista = pintar;
}

/* ---------------- PÁGINA: ÁUDIOS ---------------- */

function renderizarAudios() {
  const principal = document.getElementById("principal");
  const lista = ordenarPorDataDesc(prepararApresentacoes()).filter((a) => a.audio);
  let filtroSerie = null;

  function itemAudio(a) {
    return (
      '<article class="item-audio">' +
      '<a class="audio-play" href="' + escapar(a.audio) + '"' + atributosEventoMidia("audio", a) + ' target="_blank" rel="noopener" aria-label="Ouvir ' + escapar(a.titulo) + '" title="Ouvir em ' + escapar(a.audioPlataforma || "link externo") + '">' + icone("play") + "</a>" +
      '<div class="audio-info"><h3>' + escapar(a.titulo) + "</h3>" +
      '<div class="audio-detalhes">' +
      "<span>" + icone("agenda") + fmtData(a.data) + "</span>" +
      (a.duracao ? "<span>" + icone("relogio") + escapar(a.duracao) + "</span>" : "") +
      "</div></div>" +
      '<span class="plataforma">' + escapar(a.audioPlataforma || "ÁUDIO") + "</span>" +
      "</article>"
    );
  }

  function pintar(termo) {
    const t = (termo || "").trim().toLowerCase();
    const filtradas = lista.filter((a) => {
      const porSerie = !filtroSerie || a.serie === filtroSerie;
      const porTexto = !t || [a.titulo, a.autor, a.serieNome].join(" ").toLowerCase().includes(t);
      return porSerie && porTexto;
    });
    const alvo = document.getElementById("listaAudios");
    alvo.innerHTML = filtradas.length
      ? filtradas.map(itemAudio).join("")
      : '<div class="vazio">Nenhum áudio encontrado.</div>';
  }

  principal.innerHTML =
    "<h1 class=\"titulo-pagina\">Áudios das palestras</h1>" +
    '<p class="subtitulo-pagina">Ouça as apresentações na íntegra — os arquivos abrem no player externo (Google Drive, Internet Archive ou outra plataforma).</p>' +
    '<div class="filtros" id="filtrosSerie" style="margin-bottom:20px"></div>' +
    '<div class="lista-audios" id="listaAudios"></div>';

  filtroSerie = montarChipsSerie("#filtrosSerie", null, (serie) => {
    filtroSerie = serie;
    pintar(document.getElementById("campoBusca") ? document.getElementById("campoBusca").value : "");
  });

  pintar("");
  window.__filtroLista = pintar;
}

/* ---------------- PÁGINA: SLIDES ---------------- */

function renderizarSlides() {
  const principal = document.getElementById("principal");
  const lista = ordenarPorDataDesc(prepararApresentacoes()).filter((a) => a.slides);

  function cartaoSlide(a) {
    return (
      '<article class="cartao">' +
      miniatura(a, { comPlay: false }) +
      '<div class="cartao-corpo">' +
      "<h3>" + escapar(a.titulo) + "</h3>" +
      '<div class="cartao-meta"><span>' + icone("agenda") + fmtData(a.data) + "</span></div>" +
      '<div class="cartao-rodape">' +
      '<span class="etiqueta ' + a.etiquetaClasseCss + '">' + a.etiquetaClasse + "</span>" +
      '<a class="link-icone" href="' + escapar(a.slides) + '"' + atributosEventoMidia("pdf", a) + ' target="_blank" rel="noopener">Baixar PDF ' + icone("download") + "</a>" +
      "</div></div></article>"
    );
  }

  function pintar(termo) {
    const t = (termo || "").trim().toLowerCase();
    const filtradas = t
      ? lista.filter((a) => [a.titulo, a.autor, a.serieNome].join(" ").toLowerCase().includes(t))
      : lista;
    const alvo = document.getElementById("gradeSlides");
    alvo.innerHTML = filtradas.length
      ? filtradas.map(cartaoSlide).join("")
      : '<div class="vazio" style="grid-column:1/-1">Nenhum material encontrado.</div>';
  }

  principal.innerHTML =
    "<h1 class=\"titulo-pagina\">Slides das apresentações</h1>" +
    '<p class="subtitulo-pagina">Baixe os arquivos de apresentação (PDF) para estudar ou reutilizar nos seus grupos de estudo.</p>' +
    '<div class="grade-cartoes" id="gradeSlides"></div>';

  pintar("");
  window.__filtroLista = pintar;
}

/* ---------------- PÁGINA: AGENDA ---------------- */

/* Filtros exclusivos da Agenda completa. A página inicial permanece sem filtros. */
let CADASTRO_LOCAIS_AGENDA = [];
function normalizarLocalAgenda(valor) {
  return String(valor || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLocaleLowerCase('pt-BR').trim().replace(/\s+/g, ' ');
}
function slugLocalAgenda(valor) {
  return normalizarLocalAgenda(valor).replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
}
function chaveLocalAgenda(evento) {
  const local = CADASTRO_LOCAIS_AGENDA.find(l => l.id === evento.localId)
    || CADASTRO_LOCAIS_AGENDA.find(l => normalizarLocalAgenda(l.nome) === normalizarLocalAgenda(evento.local));
  return local ? local.id : slugLocalAgenda(evento.local);
}
const INSCRICAO_WORKER_URL = 'https://pazqueilumina-lembretes.pazqueilumina.workers.dev';
// Avisos flutuantes da inscrição na agenda: uma notificação por vez.
let temporizadorAvisoAgenda = null;
function mostrarAvisoAgenda(tipo, titulo, mensagem) {
  let regiao = document.getElementById('avisosAgenda');
  if (!regiao) {
    regiao = document.createElement('div');
    regiao.id = 'avisosAgenda';
    regiao.className = 'avisos-agenda';
    document.body.appendChild(regiao);
  }
  if (temporizadorAvisoAgenda !== null) {
    clearTimeout(temporizadorAvisoAgenda);
    temporizadorAvisoAgenda = null;
  }
  regiao.replaceChildren();
  const aviso = document.createElement('div');
  aviso.className = 'aviso-agenda aviso-agenda--' + (['sucesso','alerta','erro'].includes(tipo) ? tipo : 'erro');
  aviso.setAttribute('role', tipo === 'sucesso' ? 'status' : 'alert');
  const simbolo = document.createElement('span');
  simbolo.className = 'aviso-agenda-simbolo';
  simbolo.setAttribute('aria-hidden', 'true');
  simbolo.textContent = tipo === 'sucesso' ? '✓' : tipo === 'alerta' ? '!' : '×';
  const conteudo = document.createElement('div');
  conteudo.className = 'aviso-agenda-conteudo';
  const tituloEl = document.createElement('strong');
  tituloEl.textContent = titulo;
  const mensagemEl = document.createElement('p');
  mensagemEl.textContent = mensagem;
  conteudo.append(tituloEl, mensagemEl);
  const fechar = document.createElement('button');
  fechar.type = 'button';
  fechar.className = 'aviso-agenda-fechar';
  fechar.setAttribute('aria-label', 'Fechar aviso');
  fechar.textContent = '×';
  const dispensar = () => {
    if (temporizadorAvisoAgenda !== null) clearTimeout(temporizadorAvisoAgenda);
    temporizadorAvisoAgenda = null;
    aviso.remove();
  };
  fechar.addEventListener('click', dispensar);
  aviso.append(simbolo, conteudo, fechar);
  regiao.appendChild(aviso);
  temporizadorAvisoAgenda = setTimeout(dispensar, 6000);
}
/* O formulário completo pertence à página Contato. Mantém os IDs e o fluxo existente do Worker. */
function htmlFormularioInscricaoAgenda() {
  return '<section class="inscricao-mensal" id="inscricaoMensal" aria-labelledby="tituloInscricaoMensal" hidden>' +
      '<div class="inscricao-mensal-intro"><span class="inscricao-mensal-etiqueta">AGENDA POR E-MAIL</span>' +
      '<h2 id="tituloInscricaoMensal">Receba as agendas mensal e semanal</h2>' +
      '<p id="descricaoInscricaoAgenda">Receba por e-mail a agenda mensal e, aos domingos, a agenda semanal com os próximos encontros, palestras e estudos. Gratuito e sem lembretes adicionais.</p></div>' +
      '<form id="formInscricaoMensal" class="inscricao-mensal-form">' +
        '<label for="emailInscricaoMensal">Seu e-mail</label>' +
        '<div class="inscricao-mensal-linha"><input id="emailInscricaoMensal" type="email" name="email" autocomplete="email" placeholder="voce@exemplo.com" maxlength="254" required>' +
        '<button type="submit">Quero receber</button></div>' +
        '<label class="inscricao-mensal-consentimento"><input type="checkbox" name="consent" required><span>Concordo em receber por e-mail a agenda mensal e a agenda semanal aos domingos. Posso cancelar ambas a qualquer momento pelo link nas mensagens.</span></label>' +
        '<div class="inscricao-mensal-anti-spam" aria-hidden="true"><label>Deixe em branco<input name="website" type="text" tabindex="-1" autocomplete="off"></label></div>' +
      '</form>' +
      '<div class="inscricao-mensal-cancelar"><button type="button" id="abrirCancelamentoAgenda" aria-expanded="false" aria-controls="formCancelamentoAgenda" hidden>Cancelar inscrição</button>' +
        '<form id="formCancelamentoAgenda" hidden><label for="emailCancelamentoAgenda">E-mail cadastrado</label><div class="inscricao-mensal-linha"><input id="emailCancelamentoAgenda" name="email" type="email" autocomplete="email" placeholder="voce@exemplo.com" required maxlength="254"><button type="submit">Enviar confirmação</button></div>' +
        '<div class="inscricao-mensal-anti-spam" aria-hidden="true"><label>Deixe em branco<input name="website" type="text" tabindex="-1" autocomplete="off"></label></div>' +
        '</form></div>' +
    '</section>';
}
async function consultarStatusInscricaoAgenda() {
  try {
    const resposta = await fetch(INSCRICAO_WORKER_URL + '/api/subscriptions/status', {mode:'cors', cache:'no-store'});
    return resposta.ok ? await resposta.json() : null;
  } catch { return null; }
}

async function ativarInscricaoAgenda() {
  const secao = document.getElementById('inscricaoMensal');
  const form = document.getElementById('formInscricaoMensal');
  if (!secao || !form) return;
  const dados = await consultarStatusInscricaoAgenda();
  if (!dados || dados.available !== true) return; // Não mostrar formulário enquanto o Worker não estiver pronto.
  secao.hidden = false;
  if (location.hash === '#inscricaoMensal') {
    // A seção é criada via JS; o navegador não encontra a âncora durante o carregamento inicial.
    requestAnimationFrame(() => {
      secao.scrollIntoView({block:'start',behavior:'auto'});
      const campoEmail = document.getElementById('emailInscricaoMensal');
      if (campoEmail) campoEmail.focus({preventScroll:true});
    });
  }
  const abrirCancelamento = document.getElementById('abrirCancelamentoAgenda');
  const formCancelamento = document.getElementById('formCancelamentoAgenda');
  if (abrirCancelamento && formCancelamento && dados.unsubscribeRequestEnabled === true) {
    abrirCancelamento.hidden = false;
    abrirCancelamento.addEventListener('click', () => {
      formCancelamento.hidden = !formCancelamento.hidden;
      abrirCancelamento.setAttribute('aria-expanded', String(!formCancelamento.hidden));
      if (!formCancelamento.hidden) formCancelamento.elements.email.focus();
    });
    formCancelamento.addEventListener('submit', async ev => {
      ev.preventDefault();
      if (!formCancelamento.reportValidity()) return;
      const botao = formCancelamento.querySelector('button[type="submit"]');
      botao.disabled = true;
      const textoOriginal = botao.textContent;
      botao.textContent = 'Enviando…';
      try {
        const r = await fetch(INSCRICAO_WORKER_URL + '/api/subscriptions/unsubscribe/request', {
          method:'POST', mode:'cors', credentials:'omit',
          headers:{'Content-Type':'application/json'},
          body:JSON.stringify({email:formCancelamento.elements.email.value, website:formCancelamento.elements.website.value})
        });
        const resposta = await r.json().catch(() => ({}));
        if (!r.ok) throw new Error(resposta.erro || 'Não foi possível solicitar o cancelamento.');
        mostrarAvisoAgenda('sucesso', 'Solicitação enviada', resposta.mensagem || 'Confira seu e-mail para confirmar o cancelamento.');
        formCancelamento.reset();
      } catch (e) {
        mostrarAvisoAgenda('erro', 'Não foi possível solicitar o cancelamento', e.message || 'Tente novamente em instantes.');
      } finally { botao.disabled = false; botao.textContent = textoOriginal; }
    });
  }
  form.addEventListener('submit', async ev => {
    ev.preventDefault();
    if (!form.reportValidity()) return;
    const botao = form.querySelector('button[type="submit"]');
    botao.disabled = true;
    const textoOriginal = botao.textContent;
    botao.textContent = 'Enviando…';
    try {
      const r = await fetch(INSCRICAO_WORKER_URL + '/api/subscriptions', {
        method:'POST', mode:'cors', credentials:'omit',
        headers:{'Content-Type':'application/json'},
        body:JSON.stringify({email:form.elements.email.value, consent:form.elements.consent.checked, cadence:'monthly_weekly', website:form.elements.website.value})
      });
      const resposta = await r.json().catch(() => ({}));
      if (r.status === 409) {
        mostrarAvisoAgenda('alerta', 'E-mail já cadastrado', resposta.erro || 'Este endereço já está inscrito nas agendas solicitadas.');
        return;
      }
      if (!r.ok) throw new Error(resposta.erro || 'Não foi possível enviar sua solicitação. Tente novamente.');
      mostrarAvisoAgenda('sucesso', 'Inscrição solicitada', resposta.mensagem || 'Confira seu e-mail para confirmar a inscrição.');
      form.reset();
    } catch (e) {
      mostrarAvisoAgenda('erro', 'Não foi possível concluir a inscrição', e.message || 'Tente novamente em instantes.');
    } finally { botao.disabled = false; botao.textContent = textoOriginal; }
  });
}

function renderizarAgenda() {
  const principal = document.getElementById('principal');
  const eventos = proximosEventos();
  const chaveHoje = dataHojeAgenda();
  const passados = (DADOS.agenda || []).filter(e => e.data < chaveHoje).sort((a,b) => b.data.localeCompare(a.data) || (a.horario || "99:99").localeCompare(b.horario || "99:99"));
  const todos = [...eventos, ...passados];
  const opcoes = new Map();
  for(const e of todos) {
    if (!e.local) continue;
    const key = chaveLocalAgenda(e);
    if (!opcoes.has(key)) {
      const cadastro = CADASTRO_LOCAIS_AGENDA.find(l => l.id === key);
      opcoes.set(key, nomePlataformaVisivel(cadastro ? cadastro.nome : e.local));
    }
  }
  const centros = [...opcoes].sort((a,b) => a[1].localeCompare(b[1], 'pt-BR'));
  const parametros = new URLSearchParams(location.search);
  const centroInicial = parametros.get('centro') || '';
  const periodoInicial = ['todos','futuros','passados'].includes(parametros.get('periodo')) ? parametros.get('periodo') : 'todos';
  const buscaInicial = parametros.get('buscaAgenda') || '';
  principal.innerHTML =
    '<h1 class="titulo-pagina">Agenda de apresentações</h1>' +
    '<p class="subtitulo-pagina">Próximos encontros, palestras e estudos abertos. Participe — a entrada é gratuita.</p>' +
    '<div class="filtro-agenda-publica" role="search" aria-label="Filtrar eventos da agenda">' +
      '<label>Filtrar por Centro / Local<input id="filtroCentroAgenda" type="search" list="opcoesCentroAgenda" placeholder="Todos os Centros e locais" maxlength="180" autocomplete="off" title="Digite o nome do Centro ou selecione na lista">' +
      '<datalist id="opcoesCentroAgenda">' +
      centros.map(([,nome])=>'<option value="'+escapar(nome)+'"></option>').join('')+'</datalist></label>' +
      '<label>Período<select id="filtroPeriodoAgenda"><option value="todos">Todos</option><option value="futuros">Próximos</option><option value="passados">Realizados</option></select></label>' +
      '<label>Buscar na agenda<input id="buscaAgendaPublica" type="search" placeholder="Título, tema ou palestrante…" maxlength="180"></label>' +
      '<div class="filtro-agenda-botoes"><button type="button" id="limparFiltrosAgenda">Limpar filtros</button><button type="button" id="compartilharCentroAgenda" hidden>Copiar link do Centro</button></div>' +
    '</div>' +
    '<p id="contagemAgenda" class="contagem-agenda" aria-live="polite"></p>' +
    '<div class="agenda-lista" id="listaAgenda"></div>' +
    '<section class="secao" id="secaoPassados" style="margin-top:38px">' +
    '<div class="cabecalho-secao"><h2>Eventos passados</h2></div>' +
    '<div class="agenda-lista agenda-passados" id="listaPassados"></div>' +
    '</section>';

  const centro = document.getElementById('filtroCentroAgenda');
  const periodo = document.getElementById('filtroPeriodoAgenda');
  const busca = document.getElementById('buscaAgendaPublica');
  const centroPorNome = nome => centros.find(([,titulo]) => normalizarLocalAgenda(titulo) === normalizarLocalAgenda(nome));
  const centroSelecionado = () => centroPorNome(centro.value)?.[0] || '';
  centro.value = centros.find(([id]) => id === centroInicial)?.[1] || parametros.get('buscaCentro') || '';
  periodo.value = periodoInicial;
  busca.value = buscaInicial;
  let buscaGlobal = '';
  let conviteDisponivel = false;
  async function ativarConviteInscricaoAgenda() {
    const status = await consultarStatusInscricaoAgenda();
    if (status && status.available === true) {
      conviteDisponivel = true;
      const convite = document.getElementById('conviteInscricaoAgenda');
      if (convite) convite.hidden = false;
    }
  }
  function pintar(termoGlobal) {
    if (termoGlobal !== undefined) buscaGlobal = termoGlobal;
    const c = normalizarLocalAgenda(centro.value), centroId = centroSelecionado(), p = periodo.value;
    const t = normalizarLocalAgenda([busca.value,buscaGlobal].filter(Boolean).join(' '));
    const corresponde = e => (!c || (centroId ? chaveLocalAgenda(e) === centroId : normalizarLocalAgenda(nomePlataformaVisivel(opcoes.get(chaveLocalAgenda(e)) || e.local)).includes(c))) && (!t || t.split(/\s+/).every(palavra=>normalizarLocalAgenda(nomePlataformaVisivel([e.titulo,e.local,e.endereco||''].join(' '))).includes(palavra)));
    const futuros = (p==='passados' ? [] : eventos).filter(corresponde);
    const antigos = (p==='futuros' ? [] : passados).filter(corresponde);
    const alvo = document.getElementById('listaAgenda');
    const itens = futuros.map(e => itemAgenda(e,false));
    const convite = '<aside class="agenda-convite-email" id="conviteInscricaoAgenda" aria-label="Receber a agenda por e-mail"' + (conviteDisponivel ? '' : ' hidden') + '>' +
      '<span class="agenda-convite-icone" aria-hidden="true">' + icone('email') + '</span>' +
      '<div class="agenda-convite-texto"><strong>Receba a agenda por e-mail</strong><p>Programação mensal e semanal, gratuitamente.</p></div>' +
      '<a class="agenda-convite-botao" href="/contato.html#inscricaoMensal">Inscrever-se</a>' +
      '</aside>';
    alvo.innerHTML = futuros.length
      ? convite + itens.join('')
      : '<div class="vazio">Nenhum evento futuro corresponde aos filtros.</div>';
    // Ao selecionar apenas realizados, ocultar a lista de próximos eventos.
    alvo.style.display = p==='passados' ? 'none' : '';
    const historico = document.getElementById('secaoPassados');
    historico.style.display = antigos.length ? '' : 'none';
    document.getElementById('listaPassados').innerHTML = antigos.map(itemAgendaPassado).join('');
    const total = futuros.length + antigos.length;
    document.getElementById('contagemAgenda').textContent = total + (total===1?' evento encontrado':' eventos encontrados');
    document.getElementById('compartilharCentroAgenda').hidden = !centroId;
  }
  function atualizarUrl() {
    const url = new URL(location.href);
    url.searchParams.delete('evento');
    const centroId = centroSelecionado();
    if (centroId) {
      url.searchParams.set('centro',centroId);
      url.searchParams.delete('buscaCentro');
    } else {
      url.searchParams.delete('centro');
      if (centro.value.trim()) url.searchParams.set('buscaCentro',centro.value.trim());
      else url.searchParams.delete('buscaCentro');
    }
    if (periodo.value!=='todos') url.searchParams.set('periodo',periodo.value); else url.searchParams.delete('periodo');
    if (busca.value) url.searchParams.set('buscaAgenda',busca.value); else url.searchParams.delete('buscaAgenda');
    history.replaceState(null,'',url.pathname+url.search+url.hash);
  }
  function atualizar(){pintar();atualizarUrl();}
  centro.addEventListener('input',atualizar);
  periodo.addEventListener('change',atualizar);
  busca.addEventListener('input',atualizar);
  document.getElementById('limparFiltrosAgenda').addEventListener('click',()=>{centro.value='';periodo.value='todos';busca.value='';atualizar();});
  document.getElementById('compartilharCentroAgenda').addEventListener('click',async()=>{
    const url=new URL(location.href);
    const centroId = centroSelecionado();
    if (!centroId) return;
    url.searchParams.set('centro',centroId);
    url.searchParams.delete('evento');
    url.searchParams.delete('buscaCentro');url.searchParams.delete('periodo');url.searchParams.delete('buscaAgenda');url.searchParams.delete('q');
    try{await navigator.clipboard.writeText(url.toString());const botao=document.getElementById('compartilharCentroAgenda');botao.textContent='Link copiado!';setTimeout(()=>{botao.textContent='Copiar link do Centro';},2000);}
    catch{window.prompt('Copie o link do Centro:',url.toString());}
  });
  pintar('');
  const eventoId = parametros.get('evento');
  if (eventoId) {
    const item = Array.from(principal.querySelectorAll('[data-evento]'))
      .find(el => el.dataset.evento === eventoId);
    if (item) {
      item.tabIndex = -1;
      item.focus({preventScroll:true});
      item.scrollIntoView({block:'center', behavior:'instant'});
    }
  }
  window.__filtroLista = pintar;
  ativarConviteInscricaoAgenda();
}

/* ---------------- PÁGINA: LIVRO ---------------- */

function renderizarLivro() {
  const principal = document.getElementById("principal");
  const livro = DADOS.livro || { titulo: "A Bênção da Dor", autor: "Alexandre Alves", texto: [] };
  const paragrafos = livro.texto
    .map((t) => "<p>" + escapar(t) + "</p>")
    .join("");

  principal.innerHTML =
    "<h1 class=\"titulo-pagina\">Livro</h1>" +
    '<p class="subtitulo-pagina">' + escapar("A Bênção da Dor — " + livro.autor) + "</p>" +
    '<div class="pagina-texto">' +
    '<a href="https://www.amazon.com.br/dp/6528000077/" target="_blank" rel="noopener" title="Conheça o livro na Amazon">' +
    '<img class="livro-capa" src="img/capa-livro.png" alt="Capa do livro ' + escapar(livro.titulo) + '"></a>' +
    paragrafos +
    "</div>";
}

/* ---------------- PÁGINA: SOBRE ---------------- */

function renderizarSobre() {
  const principal = document.getElementById("principal");
  // Converte links externos após escapar o texto; cria link interno só no título do livro.
  const comLinks = (t) => {
    const textoSeguro = escapar(t).replace(/\[([^\]]+)\]\((https?:\/\/[^)\s]+)\)/g,
      '<a href="$2" target="_blank" rel="noopener">$1</a>');
    return t === "Autor do Livro A Bênção da Dor, Editora Viseu."
      ? textoSeguro.replace("A Bênção da Dor", '<a href="livro.html">A Bênção da Dor</a>')
      : textoSeguro;
  };
  const paragrafos = (DADOS.sobre.texto || [])
    .map((t) => "<p" + (t.startsWith("\"") || t.startsWith("“") ? ' class="serif-citacao"' : "") + ">" + comLinks(t) + "</p>")
    .join("");
  const biografiaIdealizador = ["Faço parte da geração de profissionais de TI que ajudou a implementar a internet no Brasil, e essa trajetória me ensinou que tecnologia só vale a pena quando serve para aproximar pessoas.","Atualmente, sou servidor do IBGE e trabalhador do [Consolador – Comunidade Espírita Cristã](https://www.instagram.com/consolador.cec/), onde participo das atividades da casa e me dedico ao estudo da Doutrina Espírita.","Este site nasceu da união dessas duas caminhadas: a da tecnologia e a da fé raciocinada. Sou o idealizador do projeto, desenvolvido com o apoio de inteligência artificial. O conteúdo é do palestrante; a curadoria e a organização são minhas, para que suas mensagens de esperança, consolo e transformação interior alcancem mais pessoas, a qualquer hora e em qualquer lugar.","Se a internet nos conectou ao mundo, que ela também nos ajude a nos conectar com o que há de melhor em nós."];
  const textoIdealizador = biografiaIdealizador.map((t,i) => '<p'+(i===biografiaIdealizador.length-1?' class="sobre-frase-final"':'')+'>'+comLinks(t)+'</p>').join("");
  principal.innerHTML =
    '<h1 class="titulo-pagina">Sobre</h1>' +
    '<p class="subtitulo-pagina">Conheça as pessoas e o propósito deste trabalho de divulgação.</p>' +
    '<div class="sobre-grade">' +
    '<article class="pagina-texto sobre-perfil" id="alexandre"><header class="sobre-cabecalho"><h2>Alexandre Alves</h2><span>Palestrante e Escritor</span></header>' +
    '<img class="sobre-foto" src="img/alexandre.jpg" alt="'+escapar(DADOS.site.autor)+'">' + paragrafos + '</article>' +
    '<article class="pagina-texto sobre-perfil" id="andre-lico"><header class="sobre-cabecalho"><h2>André Lico</h2><span>Idealizador do Projeto</span></header>' +
    '<img class="sobre-foto" src="img/andre-lico.jpg" alt="André Lico">' + textoIdealizador + '</article></div>';
}

/* ---------------- PÁGINA: CONTATO ---------------- */

function renderizarContato() {
  const principal = document.getElementById("principal");
  principal.innerHTML =
    "<h1 class=\"titulo-pagina\">Contato</h1>" +
    '<p class="subtitulo-pagina">' + escapar(DADOS.contato.mensagem) + "</p>" +
    '<div class="pagina-texto">' +
    '<span class="inscricao-mensal-etiqueta">CANAIS DE CONTATO</span>' +
    '<div class="contato-lista">' +
    '<div class="contato-item">' + icone("email") + "<span>E-mail: <a href=\"mailto:" + escapar(DADOS.site.email) + "\">" + escapar(DADOS.site.email) + "</a></span></div>" +
    '<div class="contato-item">' + icone("video") + "<span>You Tube: <a href=\"" + escapar(DADOS.site.canalYoutube) + '" target="_blank" rel="noopener">' + escapar(DADOS.site.canalNome) + "</a></span></div>" +
    '<div class="contato-item">' + icone("instagram") + "<span>Instagram: <a href=\"https://www.instagram.com/pazqueilumina/\" target=\"_blank\" rel=\"noopener\">Paz que Ilumina</a></span></div>" +
    "</div></div>" +
    htmlFormularioInscricaoAgenda();
  ativarInscricaoAgenda();
}

/* ---------------- BUSCA GLOBAL EM TODO O ACERVO ---------------- */

function normalizarBusca(valor) {
  return String(valor || "").normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLocaleLowerCase("pt-BR");
}

function montarResultadosGlobais(termo) {
  const q = normalizarBusca(termo.trim());
  const corresponde = (...campos) => normalizarBusca(campos.filter(Boolean).join(" ")).includes(q);
  const itens = [];
  ordenarPorDataDesc(prepararApresentacoes()).forEach((a) => {
    if (!corresponde(a.titulo, a.serieNome, a.autor, a.descricao)) return;
    itens.push({ tipo: "Vídeo", titulo: a.titulo, url: a.youtube, thumb: a.thumb, data: a.data, pid: a.pid });
    if (a.audio) itens.push({ tipo: "Áudio", titulo: a.titulo, url: a.audio, data: a.data, pid: a.pid });
    if (a.slides) itens.push({ tipo: "PDF", titulo: a.titulo, url: a.slides, data: a.data, pid: a.pid });
  });
  (DADOS.shorts || []).forEach((v) => {
    if (corresponde(v.t)) itens.push({ tipo: "Short", titulo: v.t, sid: v.sid, url: "https://www.youtube.com/shorts/" + v.id,
      thumb: "https://i.ytimg.com/vi/" + v.id + "/mqdefault.jpg" });
  });
  (DADOS.agenda || []).forEach((e) => {
    if (corresponde(e.titulo, e.local, e.endereco, e.horario, e.data))
      itens.push({ tipo: "Agenda", titulo: formatarTituloSite(e.titulo), detalhe: [e.data, e.horario, e.local].filter(Boolean).join(" · "), url: e.id ? "agenda.html?evento=" + encodeURIComponent(e.id) : "agenda.html?buscaAgenda=" + encodeURIComponent(e.titulo) });
  });
  if (DADOS.livro && corresponde(DADOS.livro.titulo, DADOS.livro.autor, (DADOS.livro.texto || []).join(" ")))
    itens.push({ tipo: "Livro", titulo: DADOS.livro.titulo, url: "livro.html" });
  if (DADOS.sobre && corresponde((DADOS.sobre.texto || []).join(" ")))
    itens.push({ tipo: "Sobre", titulo: "Sobre o palestrante", url: "sobre.html" });

  const ordem = ["Vídeo", "Áudio", "PDF", "Short", "Agenda", "Livro", "Sobre"];
  const nomes = { Vídeo: "Vídeos das palestras", Áudio: "Áudios", PDF: "Slides em PDF", Short: "Vídeos curtos", Agenda: "Agenda", Livro: "Livro", Sobre: "Sobre" };
  const icones = { Vídeo: "play", Áudio: "audio", PDF: "slides", Agenda: "agenda", Livro: "livro", Sobre: "info" };
  const iconesAcao = { Vídeo: "play", Short: "play", Áudio: "audio", PDF: "download", Agenda: "agenda", Livro: "livro", Sobre: "info" };
  const acoes = { Vídeo: "Assistir vídeo", Short: "Assistir vídeo", Áudio: "Ouvir áudio", PDF: "Baixar slides (PDF)", Agenda: "Ver evento", Livro: "Ver livro", Sobre: "Saiba mais" };
  const estilos = `<style>
    #resultadosBuscaGlobal { box-sizing:border-box; width:100%; min-width:0; padding:26px 32px 48px; color:#1e3a5f; }
    #resultadosBuscaGlobal .busca-titulo { margin:0 0 5px; font-family:Georgia,serif; font-size:clamp(24px,2.3vw,34px); font-weight:500; }
    #resultadosBuscaGlobal .busca-resumo { margin:0 0 25px; color:#69758a; font-size:14px; }
    #resultadosBuscaGlobal .busca-secao { margin:0 0 27px; }
    #resultadosBuscaGlobal .busca-secao-topo { display:flex; align-items:baseline; justify-content:space-between; gap:12px; margin:0 0 11px; }
    #resultadosBuscaGlobal .busca-secao h2 { margin:0; font-family:Georgia,serif; font-size:21px; font-weight:500; }
    #resultadosBuscaGlobal .busca-contagem { font-size:12px; color:#7a8390; white-space:nowrap; }
    #resultadosBuscaGlobal .busca-grade-video { display:grid; grid-template-columns:repeat(auto-fill,minmax(min(100%,330px),1fr)); gap:11px; }
    #resultadosBuscaGlobal .busca-lista { display:grid; gap:9px; }
    #resultadosBuscaGlobal .busca-item { display:flex; align-items:center; gap:13px; min-width:0; padding:11px 13px; border:1px solid #e8e0d5; border-radius:12px; background:#fff; color:#1e3a5f; text-decoration:none; transition:border-color .15s,box-shadow .15s; }
    #resultadosBuscaGlobal .busca-item:hover, #resultadosBuscaGlobal .busca-item:focus-visible { border-color:#b7a58d; box-shadow:0 3px 12px #1e3a5f12; }
    #resultadosBuscaGlobal .busca-thumb { width:116px; aspect-ratio:16/9; flex:none; object-fit:cover; border-radius:7px; background:#ede8df; }
    #resultadosBuscaGlobal .busca-simbolo { display:flex; align-items:center; justify-content:center; width:44px; height:44px; flex:none; border-radius:10px; background:#f1ece3; color:#1e3a5f; }
    #resultadosBuscaGlobal .busca-simbolo .icone { width:21px; height:21px; }
    #resultadosBuscaGlobal .busca-item-corpo { display:flex; flex-direction:column; gap:4px; min-width:0; flex:1; }
    #resultadosBuscaGlobal .busca-item-titulo { font-size:14px; font-weight:600; line-height:1.35; }
    #resultadosBuscaGlobal .busca-item-meta { font-size:12px; color:#7a8390; }
    #resultadosBuscaGlobal .busca-item-acao { display:inline-flex; align-items:center; gap:5px; font-size:12px; color:#2563eb; }
    #resultadosBuscaGlobal .busca-item-acao .icone { width:13px; height:13px; }
    #resultadosBuscaGlobal .busca-seta { flex:none; color:#8c9aab; }
    #resultadosBuscaGlobal .busca-seta .icone { width:16px; height:16px; }
    @media(max-width:700px) { #resultadosBuscaGlobal { padding:20px 16px 36px; } #resultadosBuscaGlobal .busca-thumb { width:92px; } #resultadosBuscaGlobal .busca-item { padding:10px; gap:10px; } }
  </style>`;
  let html = estilos + '<h1 class="busca-titulo">Resultados da pesquisa</h1>' +
    '<p class="busca-resumo">Resultados para “' + escapar(termo) + '” · ' + itens.length + ' conteúdo(s) encontrado(s)</p>';
  if (!itens.length) return html + '<div class="vazio">Nenhum conteúdo encontrado. Tente outra palavra.</div>';

  ordem.forEach((tipo) => {
    const grupo = itens.filter((x) => x.tipo === tipo);
    if (!grupo.length) return;
    const comImagem = tipo === "Vídeo" || tipo === "Short";
    html += '<section class="busca-secao"><div class="busca-secao-topo"><h2>' + nomes[tipo] +
      '</h2><span class="busca-contagem">' + grupo.length + ' resultado(s)</span></div>' +
      '<div class="' + (comImagem ? 'busca-grade-video' : 'busca-lista') + '">' + grupo.map((x) => {
        const externo = !["Agenda", "Livro", "Sobre"].includes(tipo);
        const midia = comImagem && x.thumb
          ? '<img class="busca-thumb" src="' + escapar(x.thumb || "") + '" alt="" loading="lazy" onload="__thumbCarregou(this)" onerror="__thumbErro(this)">'
          : '<span class="busca-simbolo">' + icone(icones[tipo]) + '</span>';
        const detalhe = x.detalhe || (x.data ? fmtData(x.data) : (comImagem ? 'Vídeo do canal' : nomes[tipo]));
        const tipoMidia = {"Vídeo":"video","Áudio":"audio","PDF":"pdf","Short":"short"}[x.tipo];
        return '<a class="busca-item" href="' + escapar(x.url) + '"' +
          (tipoMidia ? atributosEventoMidia(tipoMidia, x) : '') +
          (externo ? ' target="_blank" rel="noopener"' : '') + '>' +
          midia + '<span class="busca-item-corpo"><span class="busca-item-titulo">' + escapar(x.titulo) + '</span>' +
          '<span class="busca-item-meta">' + escapar(detalhe) + '</span>' +
          '<span class="busca-item-acao">' + icone(iconesAcao[tipo]) + ' ' + escapar(acoes[tipo]) + '</span></span>' +
          '<span class="busca-seta">' + icone("seta") + '</span></a>';
      }).join("") + '</div></section>';
  });
  return html;
}

function configurarBuscaGlobalAcervo() {
  const campo = document.getElementById("campoBusca");
  const principal = document.getElementById("principal");
  if (!campo || !principal) return;

  const termoInicial = new URLSearchParams(location.search).get("q") || "";
  if (termoInicial) campo.value = termoInicial;

  // Painel independente: não destrói os filtros e eventos das páginas originais.
  const painel = document.createElement("div");
  painel.id = "resultadosBuscaGlobal";
  painel.setAttribute("aria-live", "polite");
  painel.style.display = "none";
  principal.parentNode.insertBefore(painel, principal);

  function atualizarBusca() {
    const termo = campo.value.trim();
    if (!termo) {
      painel.style.display = "none";
      principal.style.display = "";
      if (window.__filtroLista) window.__filtroLista("");
      return;
    }
    principal.style.display = "none";
    painel.style.display = "block";
    painel.innerHTML = montarResultadosGlobais(termo);
  }

  campo.addEventListener("input", (ev) => {
    ev.stopImmediatePropagation();
    atualizarBusca();
  }, true);
  campo.addEventListener("keydown", (ev) => {
    if (ev.key === "Enter") {
      ev.preventDefault();
      ev.stopImmediatePropagation();
      atualizarBusca();
    }
  }, true);
  if (termoInicial) atualizarBusca();
}

/* ---------------- EVENTOS DE MÍDIA (GoatCounter) ----------------
   Mede cliques de saída, NÃO reproduções concluídas ou downloads confirmados.
   Uma ação gera apenas um evento, identificado por PAL/SHO permanente. */
function registrarCliqueMidia(tipo, id, titulo) {
  const nomes = {video:"Vídeo", audio:"Áudio", pdf:"PDF", short:"Short"};
  if (!Object.prototype.hasOwnProperty.call(nomes, tipo)) return;
  const padrao = tipo === "short" ? /^SHO-[0-9]{4,}$/ : /^PAL-[0-9]{4,}$/;
  if (!padrao.test(String(id || ""))) return;
  try {
    if (window.goatcounter && typeof window.goatcounter.count === "function") {
      window.goatcounter.count({
        path: "midia/" + tipo + "/" + id,
        title: nomes[tipo] + ": " + String(titulo || id).slice(0, 160),
        event: true
      });
    }
    if (window.pqiPostHogCapture) {
      window.pqiPostHogCapture("media_click", {
        media_type: tipo,
        media_id: id,
        title: String(titulo || id).slice(0, 160),
        page_path: location.pathname
      });
    }
  } catch (e) { /* Não impedir a navegação caso a coleta falhe. */ }
}

function configurarAnalytics() {
  const cfg = DADOS.site && DADOS.site.analytics;
  if (!cfg || !cfg.goatcounter) return;
  // Delegação: cobre links criados depois por busca, filtros e atualizações.
  document.addEventListener("click", (ev) => {
    const a = ev.target.closest && ev.target.closest("a[data-midia-tipo][data-midia-id]");
    if (!a) return;
    registrarCliqueMidia(a.dataset.midiaTipo, a.dataset.midiaId, a.dataset.midiaTitulo);
  });
}

/* ---------------- INICIALIZAÇÃO ---------------- */

document.addEventListener("DOMContentLoaded", async () => {
  async function carregarPalestras() {
    // Sem o catálogo atualizado não exibir dados legados que poderiam incluir palestras desativadas.
    DADOS.videos = [];
    try {
      const res = await fetch("/data/palestras.json", {cache:"no-cache"});
      if (res.ok) {
        const catalogo = await res.json();
        if (Array.isArray(catalogo.palestras)) {
          DADOS.videos = catalogo.palestras.filter(p => p.ativo !== false && PqiVideo.link(p)).map(p => {
            const evento = p.eventoId ? (DADOS.agenda || []).find(e => e.id === p.eventoId) : null;
            return {
              id:p.youtubeId, videoUrl:PqiVideo.link(p), pid:p.pid, t:p.titulo, d:evento?.data || p.data, s:p.serie || "temas",
              dur:p.duracao || "", thumb:p.capa || "", audio:p.audio || "", audioPlataforma:p.audioPlataforma || "",
              slides:p.pdf || "", centroId:evento?.localId || p.centroId || "", centroNomeAgenda:evento?.local || ""
            };
          });
        }
      }
    } catch(e) { console.warn("Cadastro público indisponível; acervo oculto até a atualização."); }
  }

  async function carregarShorts() {
    // Os Shorts também alimentam a busca global.
    DADOS.shorts = [];
    try {
      const res = await fetch('/data/shorts.json', {cache:'no-cache'});
      if (!res.ok) throw new Error('HTTP '+res.status);
      const catalogoShorts = await res.json();
      if (!Array.isArray(catalogoShorts.shorts)) throw new Error('Formato inválido');
      DADOS.shorts = catalogoShorts.shorts
        .filter(s => s.ativo !== false && /^[a-zA-Z0-9_-]{11}$/.test(s.youtubeId || ''))
        .sort((a,b) => a.ordem-b.ordem)
        .map(s => ({id:s.youtubeId,sid:s.sid,t:s.titulo}));
    } catch (e) { console.warn('Cadastro de Shorts indisponível:', e); }
  }

  async function carregarLocais() {
    try {
      const res = await fetch('/data/locais.json', {cache:'no-cache'});
      if (res.ok) {
        const dados = await res.json();
        if (Array.isArray(dados.locais)) CADASTRO_LOCAIS_AGENDA = dados.locais;
      }
    } catch (e) { console.warn('Cadastro público de locais indisponível; usando nomes da agenda.'); }
  }

  const pagina = document.body.dataset.page;
  const consultas = [carregarPalestras(), carregarShorts()];
  if (['agenda', 'inicio', 'apresentacoes'].includes(pagina)) consultas.push(carregarLocais());
  await Promise.all(consultas);
  renderizarSidebar();
  renderizarTopbar();

  const renderizadores = {
    inicio: renderizarInicio,
    apresentacoes: renderizarApresentacoes,
    videos: renderizarVideos,
    audios: renderizarAudios,
    slides: renderizarSlides,
    agenda: renderizarAgenda,
    livro: renderizarLivro,
    sobre: renderizarSobre,
    contato: renderizarContato
  };
  (renderizadores[pagina] || renderizarInicio)();

  configurarBuscaGlobalAcervo();
  configurarAnalytics();
});
