/* PostHog: analytics essencial do site, sem gravação de sessões nem heatmaps. */
!function(t,e){var o,n,p,r;e.__SV||(window.posthog=e,e._i=[],e.init=function(i,s,a){function g(t,e){var o=e.split(".");2==o.length&&(t=t[o[0]],e=o[1]),t[e]=function(){t.push([e].concat(Array.prototype.slice.call(arguments,0)))}}(p=t.createElement("script")).type="text/javascript",p.crossOrigin="anonymous",p.async=!0,p.src=s.api_host.replace(".i.posthog.com","-assets.i.posthog.com")+"/static/array.js",(r=t.getElementsByTagName("script")[0]).parentNode.insertBefore(p,r);var u=e;for(void 0!==a?u=e[a]=[]:a="posthog",u.people=u.people||[],Object.defineProperty(u,"toString",{value:function(t){var e="posthog";return"posthog"!==a&&(e+="."+a),t||(e+=" (stub)")}}),Object.defineProperty(u.people,"toString",{value:function(){return u.toString(1)+" (stub)"}}),o="capture init identify reset get_distinct_id get_session_id on opt_in_capturing opt_out_capturing".split(" "),n=0;n<o.length;n++)g(u,o[n]);e.__SV=1)}(document,window.posthog||[]);
posthog.init("phc_za2ZPe9RDHrC82AMAKgBfqcGhaSkzQfLZ2rwhgfvH47u",{
  api_host:"https://us.i.posthog.com",
  defaults:"2026-08-30",
  autocapture:false,
  capture_pageview:true,
  capture_pageleave:true,
  capture_performance:true,
  disable_session_recording:true,
  enable_heatmaps:false
});
window.pqiPostHogCapture=function(event,properties){
  try{
    if(window.posthog&&typeof window.posthog.capture==="function") window.posthog.capture(event,properties||{});
  }catch(e){}
};
document.addEventListener("click",function(ev){
  const a=ev.target.closest&&ev.target.closest("a[href]");
  if(!a||!window.pqiPostHogCapture) return;
  const href=a.getAttribute("href")||"";
  const match=href.match(/\/p\/(PAL-[0-9]{4,})/i);
  if(match) window.pqiPostHogCapture("presentation_share_click",{presentation_id:match[1].toUpperCase(),source_path:location.pathname});
});
