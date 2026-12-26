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
  const host = url.hostname.toLowerCase().replace(/^(www|m)\./, "");
  const path = url.pathname;
  if (host === "instagram.com") return /^\/(?:[\w.]+\/)?(?:reel|reels|tv|p)\/[\w-]+\/?$/.test(path);
  if (host === "fb.watch") return /^\/[\w-]+\/?$/.test(path);
  if (host === "facebook.com") {
    if (/^\/(?:watch\/?|video\.php|live\/video\.php)$/.test(path)) return /^\d+$/.test(url.searchParams.get("v") || "");
    return /^\/(?:reel\/\d+|(?:[\w.]+\/)?videos(?:\/[\w.-]+)?\/\d+|share\/[vr]\/[\w-]+)\/?$/.test(path);
  }
  return false;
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
  const descricaoHtml = "Veja esta apresentação no site Paz que Ilumina.";
  const youtubeId = /^[A-Za-z0-9_-]{11}$/.test(palestra.youtubeId || "") ? palestra.youtubeId : "";
  const capa = typeof palestra.capa === "string" && /^\/[A-Za-z0-9/_-]+\.(?:jpe?g|png|webp)$/i.test(palestra.capa) && !palestra.capa.includes("..") ? palestra.capa : "";
  const imagem = capa ? raiz + capa : youtubeId ? "https://i.ytimg.com/vi/" + youtubeId + "/hq720.jpg" : raiz + "/img/banner-paisagem.png";
  const imagemHtml = escaparHtml(imagem);
  const urlCompartilhada = raiz + "/p/" + encodeURIComponent(pid);
  const urlHtml = escaparHtml(urlCompartilhada);
  const destino = raiz + "/apresentacoes.html?q=" + encodeURIComponent(titulo);
  const destinoJs = JSON.stringify(destino).replace(/</g, "\\u003c");

  const html = `<!doctype html>
<html lang="pt-BR">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<title>${tituloHtml} — Paz que Ilumina</title>
<meta name="description" content="${descricaoHtml}">
<meta property="og:type" content="website">
<meta property="og:site_name" content="Paz que Ilumina">
<meta property="og:locale" content="pt_BR">
<meta property="og:title" content="${tituloHtml}">
<meta property="og:description" content="${descricaoHtml}">
<meta property="og:url" content="${urlHtml}">
<meta property="og:image" content="${imagemHtml}">
<meta property="og:image:secure_url" content="${imagemHtml}">
<meta property="og:image:width" content="1280">
<meta property="og:image:height" content="720">
<meta property="og:image:alt" content="${tituloHtml}">
<meta name="twitter:card" content="summary_large_image">
<meta name="twitter:title" content="${tituloHtml}">
<meta name="twitter:description" content="${descricaoHtml}">
<meta name="twitter:image" content="${imagemHtml}">
<style>body{margin:0;background:#faf6f0;color:#1e3a5f;font:16px Inter,Arial,sans-serif}.box{max-width:650px;margin:12vh auto;padding:28px;text-align:center}img{display:block;width:min(100%,560px);aspect-ratio:16/9;object-fit:cover;border-radius:14px;margin:0 auto 20px}a{display:inline-block;padding:12px 18px;border-radius:8px;background:#1e3a5f;color:white;text-decoration:none;font-weight:600}</style>
</head>
<body>
<main class="box">
<img src="${imagemHtml}" alt="${tituloHtml}">
<h1>${tituloHtml}</h1>
<p>${descricaoHtml}</p>
<a href="${destino}">Abrir apresentação no site</a>
</main>
<script>location.replace(${destinoJs})</script>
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
