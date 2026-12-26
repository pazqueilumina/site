function escaparHtml(valor) {
  return String(valor).replace(/[&<>"']/g, c => ({
    "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;"
  })[c]);
}

export async function onRequestGet({ request }) {
  const atual = new URL(request.url);
  const titulo = (atual.searchParams.get("t") || "").trim().slice(0, 300);
  const videoId = atual.searchParams.get("v") || "";
  if (!titulo || !/^[A-Za-z0-9_-]{11}$/.test(videoId)) {
    return new Response("Link de apresentação inválido.", {
      status: 400,
      headers: { "Content-Type": "text/plain; charset=utf-8", "X-Content-Type-Options": "nosniff" }
    });
  }

  const raiz = "https://pazqueilumina.com.br";
  const destino = raiz + "/apresentacoes.html?q=" + encodeURIComponent(titulo);
  const imagem = "https://i.ytimg.com/vi/" + videoId + "/hq720.jpg";
  const urlCompartilhada = raiz + "/compartilhar?t=" + encodeURIComponent(titulo) + "&v=" + encodeURIComponent(videoId);
  const tituloHtml = escaparHtml(titulo);
  const descricaoHtml = escaparHtml("Veja esta apresentação no site Paz que Ilumina.");
  const imagemHtml = escaparHtml(imagem);
  const urlHtml = escaparHtml(urlCompartilhada);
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
