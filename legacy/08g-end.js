/* Ideas: the approved community ideas under the built-in ones */
{ const _cr3 = commRender; commRender = function(){ const r = _cr3.apply(this, arguments);
  if(COMM.gallery === 'ideas' && COMM.store.name === 'cloud'){ const tok = COMM.tok; (async () => { try{ const sb = await cloud();
      const rows = sbOk(await sb.from('suggestions').select('author,title,body,jump,created_at').eq('category', 'ideas').order('created_at', {ascending: false}).limit(30)) || [];
      if(tok !== COMM.tok || !rows.length) return; const list = $('commList'), h = document.createElement('p'); h.className = 'label'; h.textContent = '👥 From the community'; list.appendChild(h);
      rows.forEach(x => { const c = document.createElement('div'); c.className = 'card comm-card idea-card'; c.innerHTML = '<p class="label"></p><p class="c-bb"></p><span class="comm-by"></span>';
        c.querySelector('.label').textContent = x.title; c.querySelector('.c-bb').textContent = x.body || ''; c.querySelector('.comm-by').textContent = 'by ' + x.author;
        if(x.jump){ const go = pillBtn('▶ Take me there'); go.classList.add('idea-go', 'cap-start'); go.addEventListener('click', () => jumpApply(x.jump)); c.appendChild(go); }
        list.appendChild(c); }); }catch(_){} })(); }
  return r; }; }

