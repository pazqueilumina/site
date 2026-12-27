function escaparHtml(valor) {
  return String(valor).replace(/[&<>"']/g, c => ({
    "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;"
  })[c]);
}

function videoCompartilhavel(palestra) {
  if (/^[A-Za-z0-9_-]{11}$/.test(palestra.youtubeId || "")) return true;
  let url;
  try { url = new URL(String(palestra.videoUrl || "")); } catch { return false; }
  if (url.protocol !== "https:" || url.username || url.password || url.port) return false;
  const host = url.hostname.toLowerCase().replace(/^(www|m)./, "");
  const path = url.pathname;
  if (host === "instagram.com") return /^\/(?:[\w.]+\/)?(?:reel|reels|tv|p)\/[\w-]+\/?$/.test(path);
  if (host === "fb.watch") return /^\/[\w-]+\/?$/.test(path);
  if (host === "facebook.com") {
    if (/^\/(?:watch\/?|video\.php|live\/video\.php)$/.test(path)) return /^\d+$/.test(url.searchParams.get("v") || "");
    return /^\/(?:reel\/\d+|(?:[\w.]+\/)?videos(?:\/[\w.-]+)?\/\d+|share\/[vr]\/[\w-]+)\/?$/.test(path);
  }
  return false;
}

function urlPublica(valor) {
  const texto = String(valor || "").trim();
  if (/^\//.test(texto)) return texto;
  try {
    const url = new URL(texto);
    return url.protocol === "https:" && !url.username && !url.password && !url.port ? texto : "";
  } catch {
    return "";
  }
}

function isoDuracao(valor) {
  const partes = String(valor || "").split(":").map(Number);
  if (partes.length !== 3 || partes.some(Number.isNaN)) return "";
  return `PT${partes[0] ? partes[0] + "H" : ""}${partes[1] ? partes[1] + "M" : ""}${partes[2] ? partes[2] + "S" : ""}`;
}

function paginaErro(mensagem, status) {
  return new Response(mensagem, {
    status,
    headers: {
      "Content-Type": "text/plain; charset=utf-8",
      "Cache-Control": "no-store",
      "X-Content-Type-Options": "nosniff"
    }
  });
}

export async function onRequestGet({ request, params }) {
  const pid = String(params.pid || "").toUpperCase();
  if (!/^PAL-[0-9]{4,}$/.test(pid)) return paginaErro("Apresentação não encontrada.", 404);

  let cadastro;
  try {
    const resposta = await fetch(new URL("/data/palestras.json", request.url), {
      headers: { "Accept": "application/json" }
    });
    if (!resposta.ok) return paginaErro("Cadastro de apresentações indisponível.", 503);
    cadastro = await resposta.json();
  } catch {
    return paginaErro("Cadastro de apresentações indisponível.", 503);
  }

  const palestra = (cadastro.palestras || []).find(item => item.pid === pid && item.ativo !== false);
  if (!palestra || !videoCompartilhavel(palestra)) {
    return paginaErro("Apresentação não encontrada.", 404);
  }

  const raiz = "https://pazqueilumina.com.br";
  const titulo = String(palestra.titulo || pid).slice(0, 300);
  const tituloHtml = escaparHtml(titulo);
  const dataValida = /^\d{4}-\d{2}-\d{2}$/.test(String(palestra.data || ""));
  const dataTexto = dataValida ? new Intl.DateTimeFormat("pt-BR", { dateStyle: "long", timeZone: "UTC" }).format(new Date(`${palestra.data}T00:00:00Z`)) : "";
  const descricao = `${titulo}. Palestra, estudo ou reflexão espírita no projeto Paz que Ilumina${dataTexto ? `, em ${dataTexto}` : ""}.`;
  const descricaoHtml = escaparHtml(descricao);
  const youtubeId = /^[A-Za-z0-9_-]{11}$/.test(palestra.youtubeId || "") ? palestra.youtubeId : "";
  const capa = typeof palestra.capa === "string" && /^\/[A-Za-z0-9/_-]+\.(?:jpe?g|png|webp)$/i.test(palestra.capa) && !palestra.capa.includes("..") ? palestra.capa : "";
  const imagem = capa ? raiz + capa : youtubeId ? "https://i.ytimg.com/vi/" + youtubeId + "/hq720.jpg" : raiz + "/img/banner-paisagem.png";
  const imagemHtml = escaparHtml(imagem);
  const urlCompartilhada = raiz + "/p/" + encodeURIComponent(pid);
  const urlHtml = escaparHtml(urlCompartilhada);
  const links = [];
  if (youtubeId) links.push(`<a class="button" href="https://www.youtube.com/watch?v=${encodeURIComponent(youtubeId)}" target="_blank" rel="noopener">Assistir no YouTube</a>`);
  else if (videoCompartilhavel(palestra) && palestra.videoUrl) links.push(`<a class="button" href="${escaparHtml(urlPublica(palestra.videoUrl))}" target="_blank" rel="noopener">Assistir à apresentação</a>`);
  if (urlPublica(palestra.audio)) links.push(`<a class="button secondary" href="${escaparHtml(urlPublica(palestra.audio))}" target="_blank" rel="noopener">Ouvir áudio</a>`);
  if (urlPublica(palestra.pdf)) links.push(`<a class="button secondary" href="${escaparHtml(urlPublica(palestra.pdf))}" target="_blank" rel="noopener">Abrir PDF</a>`);
  const dataSchema = dataValida ? palestra.data : undefined;
  const videoSchema = youtubeId ? {
    "@type": "VideoObject",
    "name": titulo,
    "description": descricao,
    "thumbnailUrl": [imagem],
    "embedUrl": "https://www.youtube.com/embed/" + youtubeId,
    ...(dataSchema ? { "uploadDate": dataSchema } : {}),
    ...(isoDuracao(palestra.duracao) ? { "duration": isoDuracao(palestra.duracao) } : {})
  } : null;
  const schema = {
    "@context": "https://schema.org",
    "@type": "WebPage",
    "name": titulo,
    "description": descricao,
    "url": urlCompartilhada,
    "image": imagem,
    "inLanguage": "pt-BR",
    "isPartOf": { "@type": "WebSite", "name": "Paz que Ilumina", "url": raiz + "/" },
    ...(videoSchema ? { "video": videoSchema } : {})
  };
  const schemaHtml = JSON.stringify(schema).replace(/<\//g, "<\\/");
  const detalheData = dataTexto ? `<p class="meta">Apresentação em ${escaparHtml(dataTexto)}</p>` : "";
  const detalheDuracao = palestra.duracao ? `<p class="meta">Duração: ${escaparHtml(palestra.duracao)}</p>` : "";

  const html = `<!doctype html>
<html lang="pt-BR">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<script src="/js/posthog.js?v=posthog-20261227"></script>
<title>${tituloHtml} — Paz que Ilumina</title>
<meta name="description" content="${descricaoHtml}">
<meta name="author" content="Paz que Ilumina">
<meta name="robots" content="index,follow">
<link rel="canonical" href="${urlHtml}">
<meta property="og:type" content="article">
<meta property="og:site_name" content="Paz que Ilumina">
<meta property="og:locale" content="pt_BR">
<meta property="og:title" content="${tituloHtml}">
<meta property="og:description" content="${descricaoHtml}">
<meta property="og:url" content="${urlHtml}">
<meta property="og:image" content="${imagemHtml}">
<meta property="og:image:secure_url" content="${imagemHtml}">
<meta property="og:image:alt" content="${tituloHtml}">
<meta name="twitter:card" content="summary_large_image">
<meta name="twitter:title" content="${tituloHtml}">
<meta name="twitter:description" content="${descricaoHtml}">
<meta name="twitter:image" content="${imagemHtml}">
<script type="application/ld+json">${schemaHtml}</script>
<style>
body{margin:0;background:#faf6f0;color:#1e3a5f;font:16px/1.6 Inter,Arial,sans-serif}.box{max-width:760px;margin:8vh auto;padding:28px}.hero{display:block;width:min(100%,680px);aspect-ratio:16/9;object-fit:cover;border-radius:14px;margin:0 auto 24px}h1{font:600 clamp(1.8rem,4vw,2.8rem)/1.15 Georgia,serif;margin:0 0 12px;color:#14243b}.meta{color:#526176;margin:4px 0}.actions{display:flex;gap:10px;flex-wrap:wrap;margin-top:24px}.button{display:inline-block;padding:12px 18px;border-radius:8px;background:#1e3a5f;color:white;text-decoration:none;font-weight:600}.button.secondary{background:#dfc38a;color:#14243b}.back{display:inline-block;margin-top:28px;color:#1e3a5f;text-underline-offset:3px}
</style>
</head>
<body>
<main class="box">
<img class="hero" src="${imagemHtml}" alt="${tituloHtml}">
<h1>${tituloHtml}</h1>
${detalheData}
${detalheDuracao}
<p>${descricaoHtml}</p>
<nav class="actions" aria-label="Materiais da apresentação">${links.join("")}</nav>
<a class="back" href="/apresentacoes.html">Ver todas as apresentações</a>
</main>
</body>
</html>`;

  return new Response(html, {
    headers: {
      "Content-Type": "text/html; charset=utf-8",
      "Cache-Control": "public, max-age=300",
      "X-Content-Type-Options": "nosniff",
      "Referrer-Policy": "no-referrer"
    }
  });
}
