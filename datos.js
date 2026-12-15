const db = supabase.createClient(SUPABASE_URL, SUPABASE_KEY);
const ok = r => { if (r.error) throw r.error; return r.data; };
const base = () => location.origin + location.pathname;
const SEL = '*, profiles!posts_user_id_fkey(username,avatar), likes(user_id), saves(user_id), comments(id,parent_id,body,user_id,profiles!comments_user_id_fkey(username))';
const posts = () => db.from('posts').select(SEL).order('created_at', { ascending: false });

const api = {
  registrar: async (email, password, username) => ok(await db.auth.signUp({ email, password, options: { data: { username }, emailRedirectTo: base() } })),
  entrar: async (email, password) => ok(await db.auth.signInWithPassword({ email, password })),
  salir: async () => ok(await db.auth.signOut()),
  recuperar: async email => ok(await db.auth.resetPasswordForEmail(email, { redirectTo: base() })),
  clave: async password => ok(await db.auth.updateUser({ password })),

  perfil: async id => ok(await db.from('profiles').select().eq('id', id).single()),
  editar: async (id, datos) => ok(await db.from('profiles').update(datos).eq('id', id)),
  buscar: async q => ok(await db.from('profiles').select().ilike('username', `%${q}%`).limit(20)),
  sigo: async yo => ok(await db.from('follows').select('followed').eq('user_id', yo)).map(f => f.followed),
  seguidores: async id => (await db.from('follows').select('*', { count: 'exact', head: true }).eq('followed', id)).count || 0,

  feed: async (desde, autores) => {
    let q = posts().range(desde, desde + 19);
    if (autores) q = q.in('user_id', autores);
    return ok(await q);
  },
  recientes: async () => ok(await posts().limit(100)),
  post: async id => ok(await posts().eq('id', id)),
  guardados: async yo => {
    const ids = ok(await db.from('saves').select('post_id').eq('user_id', yo)).map(s => s.post_id);
    return ids.length ? ok(await posts().in('id', ids)) : [];
  },

  subir: async (file, yo) => {
    if (!/^image\/(jpeg|png|webp|gif)$/.test(file.type) || file.size > 5e6) throw new Error('Usá una imagen JPG, PNG, WEBP o GIF de hasta 5 MB.');
    const path = `${yo}/${crypto.randomUUID()}.${file.type.split('/')[1]}`;
    ok(await db.storage.from('media').upload(path, file));
    return path;
  },
  url: path => db.storage.from('media').getPublicUrl(path).data.publicUrl,

  alta: async (tabla, fila) => ok(await db.from(tabla).insert(fila)),
  baja: async (tabla, filtro) => ok(await db.from(tabla).delete().match(filtro)),
  borrarImagen: async path => ok(await db.storage.from('media').remove([path]))
};
