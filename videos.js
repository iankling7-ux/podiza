// Reels. Se carga después de extra.js
const esVideo = path => /\.(mp4|webm)$/.test(path || '');
document.head.insertAdjacentHTML('beforeend', '<style>video.foto{max-height:75vh;background:#000}</style>');

// Las publicaciones con video muestran un reproductor
const tarjetaBase = tarjeta;
tarjeta = p => esVideo(p.image)
  ? tarjetaBase(p).replace(/<img class="foto"[^>]*>/, () => `<video class="foto" src="${esc(api.url(p.image))}" controls loop playsinline preload="metadata"></video>`)
  : tarjetaBase(p);

// Subida de videos (las imágenes siguen igual)
const subirBase = api.subir;
api.subir = async (file, yo) => {
  if (!file.type.startsWith('video/')) return subirBase(file, yo);
  if (!/^video\/(mp4|webm)$/.test(file.type) || file.size > 20 * 1024 * 1024) throw new Error('El video tiene que ser MP4 o WEBM y pesar hasta 20 MB.');
  const path = `${yo}/${crypto.randomUUID()}.${file.type.split('/')[1]}`;
  aviso('Subiendo video…');
  ok(await db.storage.from('media').upload(path, file));
  return path;
};

// La foto de perfil no puede ser un video
const editarBase = envios.editar;
envios.editar = f => {
  if (f.file.size && !f.file.type.startsWith('image/')) throw new Error('La foto de perfil tiene que ser una imagen.');
  return editarBase(f);
};

const crearBase = vistas.crear;
vistas.crear = () => crearBase().replace('accept="image/*"', 'accept="image/*,video/mp4,video/webm"').replace('aria-label="Imagen"', 'aria-label="Imagen o video"') + '<small>Imágenes hasta 5 MB. Videos MP4 o WEBM hasta 20 MB.</small>';

vistas.reels = async () => {
  const videos = ok(await posts().or('image.ilike.%.mp4,image.ilike.%.webm').limit(20));
  return `<h2>Reels</h2>${btn('ir', 'Subir video', 'data-v="crear"', '')}${videos.map(tarjeta).join('') || vacio('Todavía no hay videos. ¡Subí el primero!')}`;
};

ICONOS.reels = 'M4 4h16v16H4zM10 8l6 4-6 4z';
const menuBase = pintarMenu;
pintarMenu = () => {
  menuBase();
  $('#menu [data-v="inicio"]').insertAdjacentHTML('afterend', item('reels', 'reels', 'Reels'));
};

if (s.yo) render();
