// Mesmas regras no formulário, na API e nas páginas públicas.
globalThis.PqiVideo = (() => {
  const youtube = id => ({ id, key: 'yt:'+id, name: 'YouTube', url: 'https://www.youtube.com/watch?v='+id });
  function parse(value) {
    if (typeof value !== 'string' || value.length > 2048) return null;
    if (!value.trim()) return { id:'', key:'', url:'', name:'' };
    let u;
    try { u = new URL(value.trim()); } catch { return null; }
    if (u.username || u.password || u.port || !['https:', 'http:'].includes(u.protocol)) return null;
    const host = u.hostname.replace(/^(www|m)\./, ''), path = u.pathname;
    if (['youtu.be','youtube.com','youtube-nocookie.com'].includes(host)) {
      const id = host === 'youtu.be' ? path.split('/')[1] :
        (path === '/watch' && u.searchParams.get('v')) || path.match(/^\/(?:shorts|live|embed)\/([^/]+)/)?.[1];
      return /^[\w-]{11}$/.test(id || '') ? youtube(id) : null;
    }
    if (u.protocol !== 'https:') return null;
    if (host === 'instagram.com') {
      const m = path.match(/^\/(?:[\w.]+\/)?(reel|reels|tv|p)\/([\w-]+)\/?$/);
      if (!m) return null;
      const type = m[1] === 'reels' ? 'reel' : m[1];
      return { id:'', key:'ig:'+m[2], name:'Instagram', url:'https://www.instagram.com/'+type+'/'+m[2]+'/' };
    }
    if (host === 'facebook.com' || host === 'fb.watch') {
      let url, key;
      if (host === 'fb.watch' && /^\/[\w-]+\/?$/.test(path)) {
        key = url = 'https://fb.watch/'+path.split('/')[1]+'/';
      } else if (host === 'facebook.com') {
        const base = 'https://www.facebook.com';
        const id = /^\/(?:watch\/?|video\.php|live\/video\.php)$/.test(path) ? u.searchParams.get('v') : '';
        const m = path.match(/^\/(reel|(?:[\w.]+\/)?videos(?:\/[\w.-]+)?)\/(\d+)\/?$/);
        if (/^\d+$/.test(id || '')) {
          key = id;
          url = base+'/watch/?v='+id;
        } else if (m) {
          key = m[2];
          url = base+path;
        } else if (/^\/share\/[vr]\/[\w-]+\/?$/.test(path)) {
          key = url = base+path.replace(/\/?$/, '/');
        }
      }
      if (url) return { id:'', key:'fb:'+key, name:'Facebook', url };
    }
    return null;
  }
  function of(p) {
    return /^[\w-]{11}$/.test(p.youtubeId || '') ? youtube(p.youtubeId) : parse(p.videoUrl || '');
  }
  return { parse, of, link: p => of(p)?.url || '' };
})();
