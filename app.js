const $ = s => document.querySelector(s);
const s = { yo: null, v: 'login', arg: null, filtro: 'para', limite: 20, sigo: [], n: 0, recupera: false };
const link = new URLSearchParams(location.search).get('p');
const esc = t => String(t ?? '').replace(/[&<>"']/g, c => `&#${c.charCodeAt(0)};`);
const av = p => p.avatar ? `<img class="av" src="${esc(api.url(p.avatar))}" alt="">` : `<span class="av">${esc(p.username[0].toUpperCase())}</span>`;
const aviso = t => { $('#aviso').textContent = t; setTimeout(() => $('#aviso').textContent = '', 4000); };
const btn = (a, texto, extra = '', cls = 's') => `<button type="button" class="${cls}" data-a="${a}" ${extra}>${texto}</button>`;
const inp = (name, type, ph, extra = 'required') => `<input name="${name}" type="${type}" placeholder="${ph}" aria-label="${ph}" ${extra}>`;
const form = (f, contenido, boton) => `<form data-f="${f}">${contenido}<button>${boton}</button></form>`;
const usuarioRe = 'pattern="[a-z0-9_.]{3,20}" title="3 a 20: minúsculas, números, punto o guion bajo" required';
const vacio = t => `<div class="card"><p>${t}</p></div>`;

function comentario(c, p) {
  return `<div class="${c.parent_id ? 'resp' : ''}"><p class="texto"><b>@${esc(c.profiles.username)}</b> ${esc(c.body)}</p>
  ${btn('reply', 'Responder', `data-id="${p.id}" data-c="${c.parent_id || c.id}" data-u="${esc(c.profiles.username)}"`)}
  ${c.user_id === s.yo.id ? btn('delcom', 'Borrar', `data-id="${c.id}"`) : ''}</div>`;
}
function tarjeta(p) {
  const like = p.likes.some(l => l.user_id === s.yo.id), saved = p.saves.length > 0;
  const com = [...p.comments].sort((a, b) => a.id - b.id);
  const hilo = com.filter(c => !c.parent_id).map(c => comentario(c, p) + com.filter(r => r.parent_id === c.id).map(r => comentario(r, p)).join('')).join('');
  return `<article class="card"><div class="row">${av(p.profiles)}<div class="grow">${btn('ir', `<b>@${esc(p.profiles.username)}</b>`, `data-v="perfil" data-id="${p.user_id}"`)}<br><small>${new Date(p.created_at).toLocaleString('es-AR')}</small></div>
  <details><summary aria-label="Opciones">⋯</summary>${btn('share', 'Copiar enlace', `data-id="${p.id}"`)}${p.user_id === s.yo.id ? btn('del', 'Eliminar', `data-id="${p.id}" data-img="${esc(p.image || '')}"`) : ''}</details></div>
  <p class="texto">${esc(p.body)}</p>${p.image ? `<img class="foto" loading="lazy" src="${esc(api.url(p.image))}" alt="Imagen de la publicación">` : ''}
  <div class="row">${btn('like', `${like ? '💜' : '🤍'} ${p.likes.length}`, `data-id="${p.id}" data-on="${like ? 1 : ''}"`)}<span>💬 ${com.length}</span>${btn('share', 'Compartir', `data-id="${p.id}"`)}${btn('save', saved ? 'Guardada' : 'Guardar', `data-id="${p.id}" data-on="${saved ? 1 : ''}"`, saved ? 's on' : 's')}</div>
  <details ${s.v === 'post' ? 'open' : ''} data-post="${p.id}"><summary>Comentarios</summary>${hilo}
  <form data-f="comentar" data-id="${p.id}" class="row"><input class="grow" name="body" maxlength="500" placeholder="Comentar" aria-label="Comentar" required><button>Enviar</button></form></details></article>`;
}
const persona = p => `<div class="card row">${av(p)}<div class="grow">${btn('ir', `@${esc(p.username)}`, `data-v="perfil" data-id="${p.id}"`)}</div>${p.id === s.yo.id ? '' : btnSeguir(p.id)}</div>`;
const btnSeguir = id => { const si = s.sigo.includes(id); return btn('follow', si ? 'Dejar de seguir' : 'Seguir', `data-id="${id}" data-on="${si ? 1 : ''}"`, ''); };

const vistas = {
  login: () => `<h1>PODIZA</h1><p>Tu mundo. Tu gente. Tu momento.</p>${form('entrar', inp('email', 'email', 'Correo') + inp('password', 'password', 'Contraseña'), 'Iniciar sesión')}${btn('ir', 'Crear cuenta', 'data-v="registro"')}${btn('ir', 'Olvidé mi contraseña', 'data-v="recuperar"')}`,
  registro: () => `<h2>Crear cuenta</h2>${form('registrar', inp('username', 'text', 'Usuario', usuarioRe) + inp('email', 'email', 'Correo') + inp('password', 'password', 'Contraseña (mínimo 8)', 'minlength="8" required'), 'Registrarme')}${btn('ir', 'Ya tengo cuenta', 'data-v="login"')}`,
  recuperar: () => `<h2>Recuperar contraseña</h2>${form('recuperar', inp('email', 'email', 'Correo'), 'Enviar enlace')}${btn('ir', 'Volver', 'data-v="login"')}`,
  nueva: () => `<h2>Nueva contraseña</h2>${form('clave', inp('password', 'password', 'Contraseña nueva', 'minlength="8" required'), 'Guardar')}`,

  inicio: async () => {
    let lista, mas = false;
    if (s.filtro === 'tend') {
      const peso = p => p.likes.length * 2 + p.comments.length;
      lista = (await api.recientes()).sort((a, b) => peso(b) - peso(a)).slice(0, 20);
    } else {
      const autores = s.filtro === 'sigo' ? s.sigo : null;
      lista = [];
      if (!autores || autores.length) for (let d = 0; d < s.limite; d += 20) {
        const tanda = await api.feed(d, autores);
        lista.push(...tanda); mas = tanda.length === 20;
        if (!mas) break;
      }
    }
    const tabs = [['para', 'Para ti'], ['sigo', 'Siguiendo'], ['tend', 'Tendencias']].map(([k, n]) => btn('filtro', n, `data-v="${k}"`, s.filtro === k ? 's on' : 's')).join('');
    return `<h2>PODIZA</h2><div class="row">${tabs}</div>${lista.map(tarjeta).join('') || vacio('Todavía no hay publicaciones acá.')}${mas ? btn('mas', 'Ver más', '', '') : ''}`;
  },
  explorar: async () => `<h2>Explorar</h2>${form('buscar', inp('q', 'search', 'Buscar usuario', `value="${esc(s.arg || '')}"`), 'Buscar')}${(await api.buscar(s.arg || '')).map(persona).join('') || vacio('No encontramos a nadie.')}`,
  crear: () => `<h2>Crear publicación</h2>${form('crear', '<textarea name="body" rows="4" maxlength="2000" placeholder="¿Qué está pasando?" aria-label="Texto"></textarea><input name="file" type="file" accept="image/*" aria-label="Imagen">', 'Publicar')}`,
  perfil: async () => {
    const id = s.arg || s.yo.id, propio = id === s.yo.id;
    const [p, n, seguidos, todos] = await Promise.all([api.perfil(id), api.seguidores(id), api.sigo(id), api.feed(0, [id])]);
    return `<div class="card"><div class="row">${av(p)}<h2 class="grow">@${esc(p.username)}</h2>${propio ? btn('ir', 'Editar', 'data-v="ajustes"', '') : btnSeguir(id)}</div><p class="texto">${esc(p.bio)}</p><small>${n} seguidores · ${seguidos.length} seguidos</small>${propio ? '<br>' + btn('ir', 'Ver guardadas', 'data-v="guardadas"') : ''}</div>${todos.map(tarjeta).join('') || vacio('Sin publicaciones todavía.')}`;
  },
  guardadas: async () => `<h2>Guardadas</h2>${(await api.guardados(s.yo.id)).map(tarjeta).join('') || vacio('No guardaste nada todavía.')}`,
  post: async () => (await api.post(s.arg)).map(tarjeta).join('') || vacio('Esta publicación ya no existe.'),
  ajustes: () => `<h2>Configuración</h2>${form('editar', inp('username', 'text', 'Usuario', usuarioRe + ` value="${esc(s.yo.username)}"`) + `<textarea name="bio" maxlength="160" placeholder="Biografía" aria-label="Biografía">${esc(s.yo.bio)}</textarea><label>Foto de perfil<input name="file" type="file" accept="image/*"></label>`, 'Guardar cambios')}<div class="row">${btn('tema', 'Cambiar claro / oscuro')}${btn('salir', 'Cerrar sesión')}</div>`
};

async function lateral() {
  const [gente, rec] = await Promise.all([api.buscar(''), api.recientes()]);
  const tags = {};
  rec.forEach(p => (p.body.match(/#[\p{L}\p{N}_]+/gu) || []).forEach(t => tags[t] = (tags[t] || 0) + 1));
  $('#lado').innerHTML = `<b>Para seguir</b>${gente.filter(p => p.id !== s.yo.id && !s.sigo.includes(p.id)).slice(0, 4).map(persona).join('') || vacio('Sin sugerencias.')}<b>Tendencias</b>${vacio(Object.entries(tags).sort((a, b) => b[1] - a[1]).slice(0, 5).map(([t, n]) => `${esc(t)} (${n})`).join('<br>') || 'Todavía no hay hashtags.')}`;
}
async function render() {
  const n = ++s.n;
  const abiertos = [...document.querySelectorAll('details[data-post][open]')].map(d => d.dataset.post);
  try {
    if (s.yo) s.sigo = await api.sigo(s.yo.id);
    const html = await vistas[s.v]();
    if (n !== s.n) return;
    $('#app').innerHTML = html;
    abiertos.forEach(id => $(`details[data-post="${id}"]`)?.setAttribute('open', ''));
    const dentro = !!s.yo && s.v !== 'nueva';
    document.body.classList.toggle('in', dentro);
    $('#nav').hidden = $('#fab').hidden = $('#lado').hidden = !dentro;
    if (dentro) {
      $('#nav').innerHTML = [['inicio', '🏠', 'Inicio'], ['explorar', '🔍', 'Explorar'], ['perfil', '👤', 'Perfil'], ['ajustes', '⚙️', 'Ajustes']].map(([v, i, t]) => btn('ir', `${i} ${t}`, `data-v="${v}"`, s.v === v ? 's on' : 's')).join('');
      await lateral();
    }
  } catch (e) { $('#app').innerHTML = vacio(esc(e.message)) + btn('ir', 'Reintentar', `data-v="${s.yo ? 'inicio' : 'login'}"`, ''); }
}
const ir = (v, arg = null) => { s.v = v; s.arg = arg; scrollTo(0, 0); return render(); };
const tema = t => { document.documentElement.dataset.theme = t; try { localStorage.setItem('tema', t); } catch {} };

const acciones = {
  ir: d => ir(d.v, d.id || null),
  filtro: d => { s.filtro = d.v; s.limite = 20; return render(); },
  mas: () => { s.limite += 20; return render(); },
  like: async d => { d.on ? await api.baja('likes', { post_id: d.id, user_id: s.yo.id }) : await api.alta('likes', { post_id: d.id }); await render(); },
  save: async d => { d.on ? await api.baja('saves', { post_id: d.id, user_id: s.yo.id }) : await api.alta('saves', { post_id: d.id }); await render(); },
  follow: async d => { d.on ? await api.baja('follows', { followed: d.id, user_id: s.yo.id }) : await api.alta('follows', { followed: d.id }); await render(); },
  share: async d => {
    const url = `${base()}?p=${d.id}`;
    if (navigator.share) await navigator.share({ title: 'PODIZA', url }).catch(() => {});
    else { await navigator.clipboard.writeText(url); aviso('Enlace copiado'); }
  },
  del: async (d, b) => {
    if (!d.ok) { b.dataset.ok = 1; b.textContent = 'Tocá de nuevo para eliminar'; return; }
    await api.baja('posts', { id: d.id });
    if (d.img) await api.borrarImagen(d.img);
    await render();
  },
  delcom: async d => { await api.baja('comments', { id: d.id }); await render(); },
  reply: d => { const f = $(`form[data-f="comentar"][data-id="${d.id}"]`); f.dataset.padre = d.c; f.body.value = `@${d.u} `; f.body.focus(); },
  tema: () => tema(document.documentElement.dataset.theme === 'dark' ? 'light' : 'dark'),
  salir: () => api.salir()
};
const envios = {
  entrar: f => api.entrar(f.email, f.password),
  registrar: async f => { const r = await api.registrar(f.email, f.password, f.username); if (!r.session) { await ir('login'); aviso('Revisá tu correo para confirmar la cuenta.'); } },
  recuperar: async f => { await api.recuperar(f.email); aviso('Si el correo existe, te llega un enlace.'); },
  clave: async f => { await api.clave(f.password); s.recupera = false; await ir('inicio'); },
  buscar: f => ir('explorar', f.q.toLowerCase().replace(/[^a-z0-9_.]/g, '')),
  crear: async f => {
    const body = f.body.trim();
    if (!body && !f.file.size) throw new Error('Escribí algo o elegí una imagen.');
    const image = f.file.size ? await api.subir(f.file, s.yo.id) : null;
    await api.alta('posts', { body, image });
    await ir('inicio');
  },
  comentar: async (f, el) => { await api.alta('comments', { post_id: el.dataset.id, parent_id: el.dataset.padre || null, body: f.body.trim() }); el.reset(); await render(); },
  editar: async f => {
    const datos = { username: f.username, bio: f.bio };
    if (f.file.size) datos.avatar = await api.subir(f.file, s.yo.id);
    await api.editar(s.yo.id, datos);
    s.yo = await api.perfil(s.yo.id);
    await ir('perfil'); aviso('Perfil actualizado');
  }
};
const fallo = e => aviso(e.code === '23505' ? 'Ese usuario ya existe.' : /Database error/.test(e.message) ? 'Ese usuario ya existe o no es válido.' : e.message);

document.addEventListener('click', async e => {
  const b = e.target.closest('[data-a]');
  if (!b || b.disabled) return;
  b.disabled = true;
  try { await acciones[b.dataset.a](b.dataset, b); } catch (err) { fallo(err); }
  b.disabled = false;
});
document.addEventListener('submit', async e => {
  e.preventDefault();
  const el = e.target, b = el.querySelector('button:not([type=button])');
  b.disabled = true;
  try { await envios[el.dataset.f](Object.fromEntries(new FormData(el)), el); } catch (err) { fallo(err); }
  b.disabled = false;
});

let inicial = matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light';
try { inicial = localStorage.getItem('tema') || inicial; } catch {}
tema(inicial);

db.auth.onAuthStateChange((evento, sesion) => setTimeout(async () => {
  try {
    if (evento === 'PASSWORD_RECOVERY') s.recupera = true;
    if (!sesion) { s.yo = null; return ir('login'); }
    if (s.yo?.id === sesion.user.id && evento !== 'PASSWORD_RECOVERY') return;
    s.yo = await api.perfil(sesion.user.id);
    if (s.recupera) return ir('nueva');
    return link ? ir('post', link) : ir('inicio');
  } catch (e) { fallo(e); }
}));
