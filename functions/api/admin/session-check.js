export async function onRequestGet() {
 return new Response(JSON.stringify({sessaoAtiva:true}),{headers:{'Content-Type':'application/json; charset=utf-8','Cache-Control':'no-store'}});
}
