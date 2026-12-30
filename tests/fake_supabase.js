// In-memory stand-in for supabase-js (only the calls FOTITAS uses). RLS is approximated: own rows via user_id.
const db = {tables: {profiles: [], recovery: [], settings: [], posts: [], likes: [], reports: [], blocks: [], library_trash: [], library_meta: []}, files: {}, blobs: {}, uploads: 0, failAfter: Infinity, limit: 0, otp: {}, session: null, users: {'ana@users.baobab-caboy.github.io': 'u1'}, deleted: [], n: 0, hashes: {}, buckets: {}, tags: {}, pw: {}, confirmOn: false};
const uid = () => db.session && db.session.user.id;
const err = (message, code) => ({data: null, error: {message, code}});
db.addPost = p => { const r = Object.assign({id: 'id' + (++db.n), likes: 0, reports: 0, hidden: false, settings: '', gift_path: null, created_at: new Date(Date.now() - db.n * 1000).toISOString()}, p); db.tables.posts.push(r); return r; };
db.report = (post_id, user_id) => { db.tables.reports.push({post_id, user_id}); const p = db.tables.posts.find(x => x.id === post_id); if(p){ p.reports++; p.hidden = p.reports >= 3; } };
const keys = {profiles: ['user_id'], recovery: ['user_id'], settings: ['user_id'], posts: ['id'], likes: ['post_id', 'user_id'], reports: ['post_id', 'user_id'], blocks: ['user_id', 'blocked'], library_trash: ['user_id', 'stem'], library_meta: ['user_id', 'stem']};
const stemOf = k => k.split('/')[1].replace(/(\.src)?\.[a-z0-9]+$/i, ''), binned = k => db.tables.library_trash.some(t => t.user_id === k.split('/')[0] && t.stem === stemOf(k));
function Q(t){
  const f = []; let op = 'select', payload = null, single = false, order = null, lim = 0, off = 0;
  const q = {
    select(){ return q; }, eq(c, v){ f.push(r => r[c] === v); return q; }, in(c, vs){ f.push(r => vs.includes(r[c])); return q; },
    order(c, o){ order = [c, o && o.ascending === false]; return q; }, limit(n){ lim = n; return q; }, range(a, b){ off = a; lim = b - a + 1; return q; }, gte(c, v){ f.push(r => r[c] >= v); return q; }, neq(c, v){ f.push(r => r[c] !== v); return q; }, maybeSingle(){ single = true; return q; },
    insert(o){ op = 'insert'; payload = o; return q; }, upsert(o){ op = 'upsert'; payload = o; return q; }, delete(){ op = 'delete'; return q; },
    then(res, rej){ try{ res(run()); }catch(e){ rej(e); } }
  };
  function run(){
    if(t === 'library_meta' && db.noMeta) return err("Could not find the table 'public.library_meta' in the schema cache", 'PGRST205');
    const T = db.tables[t], me = uid();
    if(op === 'select'){
      let rows = T.filter(r => f.every(fn => fn(r)));
      if(t === 'posts') rows = rows.filter(r => !r.hidden || r.user_id === me);
      if(['settings', 'likes', 'reports', 'blocks', 'recovery', 'library_trash', 'library_meta'].includes(t)) rows = rows.filter(r => r.user_id === me);
      if(order) rows.sort((a, b) => (a[order[0]] < b[order[0]] ? -1 : 1) * (order[1] ? -1 : 1));
      if(lim || off) rows = rows.slice(off, lim ? off + lim : undefined);
      rows = JSON.parse(JSON.stringify(rows)); if(t === 'settings') rows.forEach(r => { const j = v => v && typeof v === 'object' && !Array.isArray(v) ? Object.fromEntries(Object.keys(v).sort((a, b) => a.length - b.length || (a < b ? -1 : 1)).map(k => [k, j(v[k])])) : v; r.data = j(r.data); });   /* jsonb: names in its own order */
      return {data: single ? (rows[0] || null) : rows, error: null};
    }
    if(!me) return err('not signed in', '42501');
    if(op === 'delete'){
      const gone = T.filter(r => f.every(fn => fn(r)) && r.user_id === me && !r.purged_at);
      db.tables[t] = T.filter(r => !gone.includes(r));
      if(t === 'likes') gone.forEach(l => { const p = db.tables.posts.find(x => x.id === l.post_id); if(p) p.likes = Math.max(0, p.likes - 1); });
      if(t === 'posts') gone.forEach(p => ['likes', 'reports'].forEach(tt => { db.tables[tt] = db.tables[tt].filter(r => r.post_id !== p.id); }));
      return {data: null, error: null};
    }
    if(Array.isArray(payload) && t === 'library_meta'){ if(payload.some(o => o.user_id !== me)) return err('row-level security', '42501'); payload.forEach(o => { const same = T.find(r => r.user_id === me && r.stem === o.stem); if(same) Object.assign(same, o); else T.push({...o}); }); return {data: null, error: null}; }
    if(Array.isArray(payload)){ if(t !== 'library_trash' || payload.some(o => o.user_id !== me)) return err('row-level security', '42501'); payload.forEach(o => { if(!T.some(r => r.user_id === me && r.stem === o.stem)) T.push({user_id: me, stem: o.stem, deleted_at: new Date().toISOString(), purged_at: null}); }); return {data: null, error: null}; }
    const o = Object.assign({}, payload);
    if(o.user_id !== me) return err('row-level security', '42501');
    const k = keys[t], same = T.find(r => k.every(c => r[c] === o[c]));
    if(same){ if(op === 'insert') return err('duplicate key', '23505'); Object.assign(same, o); return {data: null, error: null}; }
    if(t === 'posts'){ if(o.likes || o.reports || o.hidden) return err('rls', '42501'); Object.assign(o, {likes: 0, reports: 0, hidden: false, created_at: new Date().toISOString()}); }
    if(t === 'settings' && !o.updated_at) o.updated_at = new Date().toISOString();
    T.push(o);
    if(t === 'likes'){ const p = db.tables.posts.find(x => x.id === o.post_id); if(p) p.likes++; }
    if(t === 'reports'){ const p = db.tables.posts.find(x => x.id === o.post_id); if(p){ p.reports++; p.hidden = p.reports >= 3; } }
    return {data: null, error: null};
  }
  return q;
}
const client = {
  auth: {
    async signUp({email, password, options}){
      if(db.pw[email]) return err('User already registered');
      if(db.confirmOn) { db.pw[email] = password; return {data: {user: {id: 'x'}, session: null}, error: null}; }
      db.users[email] = db.users[email] || ('u' + (Object.keys(db.users).length + 1)); db.pw[email] = password;
      db.session = {user: {id: db.users[email], email, user_metadata: (options && options.data) || {}}}; return {data: {user: db.session.user, session: db.session}, error: null};
    },
    async signInWithPassword({email, password}){
      if(!db.pw[email] || db.pw[email] !== password) return err('Invalid login credentials');
      db.session = {user: {id: db.users[email], email, user_metadata: {username: email.split('@')[0]}}}; return {data: {user: db.session.user, session: db.session}, error: null};
    },
    async signInWithOtp({email}){ db.otp[email] = '123456'; db.hashes['h' + email.length + 'abc'] = email; return {data: {}, error: null}; },
    async verifyOtp({email, token, token_hash, type}){
      if(token_hash){ email = db.hashes[token_hash]; db.lastType = type; if(!email) return err('Token has expired or is invalid'); delete db.hashes[token_hash]; }
      else if(db.otp[email] !== token) return err('Token has expired or is invalid');
      if(!db.users[email]) db.users[email] = 'u' + (Object.keys(db.users).length + 1);
      db.session = {user: {id: db.users[email], email}}; return {data: {user: db.session.user, session: db.session}, error: null};
    },
    admin: {async signOut(tok, scope){ (db.outs = db.outs || []).push(scope); if(db.session && db.session.access_token === tok) db.session = null; if(db.outWait) await new Promise(r => setTimeout(r, db.outWait)); return {data: null, error: null}; }},
    onAuthStateChange(f){ db.onAuth = f; return {data: {subscription: {unsubscribe(){}}}}; },
    async getSession(){ return {data: {session: db.session}, error: null}; },
    async signOut(){ db.session = null; return {error: null}; }
  },
  from: t => Q(t),
  functions: {async invoke(n){ (db.invoked = db.invoked || []).push(n); return {data: null, error: null}; }},
  async rpc(name, a){ if(name === 'library_space'){ if(db.expired || !uid()) return err('permission denied for function library_space', '42501'); return {data: {used: Object.keys(db.files).filter(k => k.startsWith(uid() + '/') && !binned(k)).reduce((s, k) => s + db.files[k], 0) + db.limit, limit: db.max === undefined ? 10485760 : db.max, min_build: db.minBuild || 0, ...(!db.noMeta && {quality: db.quality || 'sd'})}, error: null}; }
    if(name === 'library_forget'){ let n = 0; db.tables.library_trash.forEach(t => { if(t.user_id === uid() && a.stems.includes(t.stem) && !Object.keys(db.files).some(k => k.startsWith(uid() + '/') && stemOf(k) === t.stem)){ t.purged_at = new Date().toISOString(); n++; } }); return {data: n, error: null}; } if(name === 'cloud_used' && db.expired) return err('permission denied for function cloud_used', '42501'); if(name === 'cloud_used') return {data: Object.keys(db.files).filter(k => k.startsWith(uid() + '/')).reduce((s, k) => s + db.files[k], 0) + db.limit, error: null}; if(name !== 'delete_me' || !uid()) return err('no'); const me = uid(); db.deleted.push(me); for(const t in db.tables) db.tables[t] = db.tables[t].filter(r => r.user_id !== me); return {data: null, error: null}; },
  /* files of both buckets are in db.files; db.buckets says which one (not listed = cloud) */
  storage: {from: b => ({
    async upload(path, blob){ if(!uid() || path.split('/')[0] !== uid()) return err('rls', '42501'); if(b === 'cloud'){ if(db.uploadError) return err(db.uploadError); if(db.uploads >= db.failAfter) return err('network down'); if(!db.files[path]) db.uploads++; } if(db.files[path]) return err('exists', '23505'); db.files[path] = blob.size; db.buckets[path] = b; db.blobs[path] = blob; return {data: {path}, error: null}; },
    async list(dir, o){ o = o || {}; db.lists = (db.lists || 0) + 1; const all = Object.keys(db.files).filter(k => k.startsWith(dir + '/') && (db.buckets[k] || 'cloud') === b).map(k => ({name: k.slice(dir.length + 1), id: k, metadata: {size: db.files[k], eTag: (db.tags[k] = db.tags[k] || 'e' + (++db.n))}})).filter(f => !o.search || f.name.startsWith(o.search)); return {data: all.slice(o.offset || 0, (o.offset || 0) + (o.limit || 100)), error: null}; },
    async copy(a, z){ if(!db.blobs[a] || !(a in db.files)) return err('not found'); if(db.files[z] !== undefined) return err('exists', '23505'); if(z.split('/')[0] !== uid()) return err('rls', '42501'); db.files[z] = db.files[a]; db.blobs[z] = db.blobs[a]; db.buckets[z] = b; return {data: {path: z}, error: null}; },
    async download(p){ return db.blobs[p] ? {data: db.blobs[p], error: null} : err('not found'); },
    async createSignedUrls(ps){ return {data: ps.map(p => ({path: p, signedUrl: 'https://fake.supabase.co/' + p})), error: null}; },
    async remove(paths){ const gone = paths.filter(p => p.split('/')[0] === uid() && p in db.files && (db.buckets[p] || 'cloud') === b); gone.forEach(p => { delete db.files[p]; }); return {data: gone.map(name => ({name})), error: null}; },
    getPublicUrl(p){ return {data: {publicUrl: 'https://fake.supabase.co/storage/v1/object/public/' + b + '/' + p}}; }
  })}
};
db.client = client; db.emit = e => { if(db.onAuth) db.onAuth(e, db.session); };
module.exports = {createClient: () => client, __db: db};
