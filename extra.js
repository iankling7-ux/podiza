// Se carga después de app.js
const ICONOS = {
  inicio: 'M3 11l9-8 9 8M5 10v11h14V10',
  explorar: 'M10 3a7 7 0 1 0 0 14 7 7 0 0 0 0-14zM15 15l6 6',
  mensajes: 'M4 5h16v12H9l-5 4z',
  avisos: 'M6 16V10a6 6 0 0 1 12 0v6l2 2H4zM10 21h4',
  panel: 'M4 20V10M12 20V4M20 20v-7',
  perfil: 'M12 4a4 4 0 1 0 0 8 4 4 0 0 0 0-8zM4 21c1-8 15-8 16 0',
  crear: 'M12 4v16M4 12h16',
  menu: 'M4 7h16M4 12h16M4 17h16'
};
const icono = k => `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="${ICONOS[k]}"/></svg>`;
const item = (v, k, t, cls = '') => btn('ir', `${icono(k)}<span>${t}</span>`, `data-v="${v}" aria-label="${t}"`, `s ${cls} ${s.v === v ? 'on' : ''}`);

document.body.insertAdjacentHTML('afterbegin', '<nav id="menu" aria-label="Menú"></nav>');
function pintarMenu() {
  $('#menu').innerHTML = `<b class="marca">PODIZA</b>${item('inicio', 'inicio', 'Inicio')}${item('explorar', 'explorar', 'Buscar')}${item('mensajes', 'mensajes', 'Mensajes')}${item('avisos', 'avisos', 'Notificaciones')}${item('panel', 'panel', 'Panel', 'pc')}${item('perfil', 'perfil', 'Perfil', 'pc')}${item('crear', 'crear', 'Publicación', 'pc')}${item('menu', 'menu', 'Más')}`;
}

let canal;
const renderBase = render;
render = async function () {
  const clave = s.v + s.arg, borrador = $('#app [name=msg]')?.value;
  if (s.yo) {
    pintarMenu();
    canal ||= db.channel('mensajes').on('postgres_changes', { event: 'INSERT', schema: 'public', table: 'messages' }, () => { if (s.v === 'mensajes' || s.v === 'chat') render(); }).subscribe();
  }
  await renderBase();
  const campo = $('#app [name=msg]');
  if (campo && borrador && clave === s.v + s.arg) campo.value = borrador;
};

const fecha = d => new Date(d).toLocaleString('es-AR', { day: '2-digit', month: '2-digit', hour: '2-digit', minute: '2-digit', hourCycle: 'h23' });

vistas.menu = () => `<h2>Más</h2>${[['perfil', 'Mi perfil'], ['panel', 'Panel'], ['guardadas', 'Guardadas'], ['ajustes', 'Configuración']].map(([v, t]) => `<div class="card">${btn('ir', t, `data-v="${v}"`)}</div>`).join('')}<div class="card row">${btn('tema', 'Cambiar claro / oscuro')}${btn('salir', 'Cerrar sesión')}</div>`;

vistas.avisos = async () => {
  const yo = s.yo.id;
  const [likes, coms, segs] = (await Promise.all([
    db.from('likes').select('created_at, profiles!likes_user_id_fkey(username), posts!likes_post_id_fkey!inner(id,user_id)').eq('posts.user_id', yo).neq('user_id', yo).order('created_at', { ascending: false }).limit(20),
    db.from('comments').select('created_at, body, profiles!comments_user_id_fkey(username), posts!comments_post_id_fkey!inner(id,user_id)').eq('posts.user_id', yo).neq('user_id', yo).order('created_at', { ascending: false }).limit(20),
    db.from('follows').select('created_at, user_id, profiles!follows_user_id_fkey(username)').eq('followed', yo).order('created_at', { ascending: false }).limit(20)
  ])).map(ok);
  const todos = [
    ...likes.map(x => [x, 'le dio me gusta a tu publicación', 'post', x.posts.id]),
    ...coms.map(x => [x, `comentó: ${x.body}`, 'post', x.posts.id]),
    ...segs.map(x => [x, 'empezó a seguirte', 'perfil', x.user_id])
  ].sort((a, b) => b[0].created_at.localeCompare(a[0].created_at));
  return `<h2>Notificaciones</h2>${todos.map(([x, t, v, id]) => `<div class="card">${btn('ir', `<b>@${esc(x.profiles.username)}</b> ${esc(t)}`, `data-v="${v}" data-id="${id}"`)}<br><small>${fecha(x.created_at)}</small></div>`).join('') || vacio('Todavía no tenés notificaciones.')}`;
};

vistas.mensajes = async () => {
  const msgs = ok(await db.from('messages').select('*, de:profiles!messages_user_id_fkey(id,username,avatar), para:profiles!messages_dest_fkey(id,username,avatar)').order('id', { ascending: false }).limit(200));
  const chats = new Map();
  msgs.forEach(m => { const o = m.user_id === s.yo.id ? m.para : m.de; if (!chats.has(o.id)) chats.set(o.id, [o, m]); });
  return `<h2>Mensajes</h2>${[...chats.values()].map(([o, m]) => `<div class="card row">${av(o)}<div class="grow">${btn('ir', `<b>@${esc(o.username)}</b>`, `data-v="chat" data-id="${o.id}"`)}<br><small>${esc(m.body.slice(0, 60))}</small></div></div>`).join('') || vacio('Sin conversaciones. Buscá a alguien, entrá a su perfil y tocá “Enviar mensaje”.')}${btn('ir', 'Buscar personas', 'data-v="explorar"', '')}`;
};

vistas.chat = async () => {
  const yo = s.yo.id, o = s.arg;
  const [p, r] = await Promise.all([api.perfil(o), db.from('messages').select().or(`and(user_id.eq.${yo},dest.eq.${o}),and(user_id.eq.${o},dest.eq.${yo})`).order('id', { ascending: false }).limit(100)]);
  return `<div class="row">${av(p)}<h2>@${esc(p.username)}</h2></div>${ok(r).reverse().map(m => `<div class="burbuja ${m.user_id === yo ? 'mia' : ''}"><span class="texto">${esc(m.body)}</span><br><small>${fecha(m.created_at)}</small></div>`).join('') || vacio('Escribí el primer mensaje.')}
  <form data-f="mensaje" class="row"><input class="grow" name="msg" maxlength="1000" placeholder="Mensaje" aria-label="Mensaje" autocomplete="off" required><button>Enviar</button></form>`;
};
envios.mensaje = async (f, el) => {
  const body = f.msg.trim();
  if (!body) return;
  await api.alta('messages', { dest: s.arg, body });
  el.reset();
  await render();
};

vistas.panel = async () => {
  const [r, seguidores] = await Promise.all([db.from('posts').select('likes(user_id),comments(id)').eq('user_id', s.yo.id), api.seguidores(s.yo.id)]);
  const mias = ok(r), suma = k => mias.reduce((t, p) => t + p[k].length, 0);
  return `<h2>Panel</h2>${[['Seguidores', seguidores], ['Publicaciones', mias.length], ['Me gusta recibidos', suma('likes')], ['Comentarios recibidos', suma('comments')]].map(([t, n]) => `<div class="card"><h2>${n}</h2><small>${t}</small></div>`).join('')}`;
};

const perfilBase = vistas.perfil;
vistas.perfil = async () => (s.arg && s.arg !== s.yo.id ? btn('ir', 'Enviar mensaje', `data-v="chat" data-id="${s.arg}"`, '') : '') + await perfilBase();

// Por si la sesión cargó antes que este archivo
if (s.yo) render();
