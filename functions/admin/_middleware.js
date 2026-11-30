import { verificarAcesso } from '../../server_lib/access.js';
export async function onRequest(context) {
  // Canonicaliza exclusivamente a navegação para /admin antes da autenticação.
  const url = new URL(context.request.url);
  if (url.pathname === '/admin' && ['GET', 'HEAD'].includes(context.request.method)) {
    return new Response(null, { status: 307, headers: { 'Location': '/admin/' + url.search, 'Cache-Control': 'no-store' } });
  }
  const auth = await verificarAcesso(context.request, context.env);
  if (!auth.ok) return auth.response;
  const response = await context.next();
  const headers = new Headers(response.headers);
  headers.set('Cache-Control', 'no-store');
  headers.set('X-Frame-Options', 'DENY');
  headers.set('X-Content-Type-Options', 'nosniff');
  headers.set('Referrer-Policy', 'same-origin');
  return new Response(response.body, { status: response.status, statusText: response.statusText, headers });
}
