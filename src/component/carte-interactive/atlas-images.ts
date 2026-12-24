import { AtlasState } from './atlas.models';
import { mapPublic, placePublic, publicFacts } from './atlas-state';
/** Plans convertis de PNG en WebP : les anciennes sauvegardes pointent encore vers le .png */
const PLANS_WEBP = /^assets\/(rdc|etage|sous-sol|crypte|dahrasha)\.png$/;
export function assetUrl(ref: string): string {
  if (PLANS_WEBP.test(ref)) ref = ref.replace(/\.png$/, '.webp');
  return ref.startsWith('assets/') ? 'assets/atlas/' + ref : ref;
}
export function fileData(file: Blob): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result));
    reader.onerror = reject;
    reader.readAsDataURL(file);
  });
}
export async function compressedImage(file: Blob): Promise<string> {
  if (
    !/^image\/(png|jpeg|webp)$/.test(file.type) ||
    file.size > 35 * 1024 * 1024
  )
    throw Error('Choisis une image PNG, JPEG ou WebP de moins de 35 Mo.');
  const bmp = await createImageBitmap(file),
    scale = Math.min(1, 3072 / Math.max(bmp.width, bmp.height));
  const canvas = document.createElement('canvas');
  canvas.width = Math.max(1, Math.round(bmp.width * scale));
  canvas.height = Math.max(1, Math.round(bmp.height * scale));
  canvas.getContext('2d')!.drawImage(bmp, 0, 0, canvas.width, canvas.height);
  bmp.close();
  const blob = await new Promise<Blob | null>((resolve) =>
    canvas.toBlob(resolve, 'image/webp', 0.88),
  );
  if (!blob || blob.size > 5 * 1024 * 1024)
    throw Error('Image trop lourde après compression.');
  return fileData(blob);
}
export function download(blob: Blob, name: string) {
  const url = URL.createObjectURL(blob),
    a = document.createElement('a');
  a.href = url;
  a.download = name;
  a.click();
  setTimeout(() => URL.revokeObjectURL(url), 15000);
}
const esc = (v: string) =>
  v.replace(
    /[&<>"']/g,
    (c) =>
      ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[
        c
      ]!,
  );
// Export autonome filtré : pas de code d’édition, ni de données secrètes dans le fichier.
export async function playerHtml(
  s: AtlasState,
  resolve: (ref: string) => Promise<string>,
): Promise<string> {
  const sections: string[] = [],
    seen = new Set<string>();
  async function visit(id: string) {
    if (seen.has(id) || !mapPublic(s, id)) return;
    seen.add(id);
    const m = s.maps[id];
    let image = await resolve(m.image);
    if (!image.startsWith('data:')) {
      const r = await fetch(image);
      if (!r.ok) throw Error('Image inaccessible : ' + m.name);
      image = await fileData(await r.blob());
    }
    const levels = (m.levels || []).filter((l) => mapPublic(s, l)),
      places = m.places.filter((p) => placePublic(s, p));
    const marks = places
      .map(
        (p, i) =>
          '<a class="marker" style="left:' +
          p.x * 100 +
          '%;top:' +
          p.y * 100 +
          '%;width:' +
          p.w * 100 +
          '%;height:' +
          p.h * 100 +
          '%" href="#' +
          id +
          '-place-' +
          i +
          '" aria-label="' +
          esc(p.name) +
          '"></a>',
      )
      .join('');
    const facts = places
      .map(
        (p, i) =>
          '<article id="' +
          id +
          '-place-' +
          i +
          '"><h3>' +
          esc(p.name) +
          '</h3><p>' +
          esc(p.type) +
          '</p><p>' +
          esc(p.description) +
          '</p>' +
          publicFacts(s, p)
            .map((f) => '<p>' + esc(f.label) + ' : ' + esc(f.value) + '</p>')
            .join('') +
          (p.child && !p.hideLink && mapPublic(s, p.child)
            ? '<a href="#' + p.child + '">Ouvrir la carte détaillée</a>'
            : '') +
          '</article>',
      )
      .join('');
    sections.push(
      '<section id="' +
        id +
        '"><h2>' +
        esc(m.name) +
        '</h2><a href="#world">Carte du monde</a> ' +
        levels
          .map((l) => '<a href="#' + l + '">' + esc(s.maps[l].name) + '</a>')
          .join(' ') +
        '<div class="image"><img alt="' +
        esc(m.name) +
        '" src="' +
        image +
        '">' +
        marks +
        (id === 'world' && s.party
          ? '<span class="party" style="left:' +
            s.party.x * 100 +
            '%;top:' +
            s.party.y * 100 +
            '%">◆ Groupe</span>'
          : '') +
        '</div>' +
        facts +
        '</section>',
    );
    for (const l of levels) await visit(l);
    for (const p of places) if (p.child && !p.hideLink) await visit(p.child);
  }
  await visit('world');
  return (
    '<!doctype html><html lang="fr"><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><title>Atlas joueur</title><style>body{background:#172324;color:#eee;font:16px system-ui;margin:1rem}a{color:#ddbc7c}section{margin-bottom:3rem}.image{position:relative;overflow:auto;width:100%;line-height:0}.image img{width:100%;height:auto}.marker{position:absolute;transform:translate(-50%,-50%);border:1px solid #e6ca82;border-radius:20%;box-sizing:border-box}.marker:hover{background:#e6ca8244}.party{position:absolute;color:#fff;background:#24623b;padding:.5rem;line-height:1}article{padding:.75rem;border-bottom:1px solid #344340}h2,h3{color:#ddbc7c}</style><h1>Atlas du JDR — Joueur</h1>' +
    sections.join('') +
    '</html>'
  );
}

export function makeZip(files: { name: string; bytes: Uint8Array }[]) {
  const enc = new TextEncoder(),
    locals: Uint8Array[] = [],
    centrals: Uint8Array[] = [];
  let offset = 0,
    centralSize = 0;
  const crc = (data: Uint8Array) => {
    let v = 0xffffffff;
    for (const b of data) {
      v ^= b;
      for (let i = 0; i < 8; i++) v = (v >>> 1) ^ (v & 1 ? 0xedb88320 : 0);
    }
    return (v ^ 0xffffffff) >>> 0;
  };
  for (const file of files) {
    const n = enc.encode(file.name),
      b = file.bytes,
      c = crc(b),
      l = new Uint8Array(30 + n.length),
      v = new DataView(l.buffer);
    v.setUint32(0, 0x04034b50, true);
    v.setUint16(4, 20, true);
    v.setUint16(6, 0x800, true);
    v.setUint32(14, c, true);
    v.setUint32(18, b.length, true);
    v.setUint32(22, b.length, true);
    v.setUint16(26, n.length, true);
    l.set(n, 30);
    const h = new Uint8Array(46 + n.length),
      d = new DataView(h.buffer);
    d.setUint32(0, 0x02014b50, true);
    d.setUint16(4, 20, true);
    d.setUint16(6, 20, true);
    d.setUint16(8, 0x800, true);
    d.setUint32(16, c, true);
    d.setUint32(20, b.length, true);
    d.setUint32(24, b.length, true);
    d.setUint16(28, n.length, true);
    d.setUint32(42, offset, true);
    h.set(n, 46);
    locals.push(l, b);
    centrals.push(h);
    offset += l.length + b.length;
    centralSize += h.length;
  }
  const end = new Uint8Array(22),
    d = new DataView(end.buffer);
  d.setUint32(0, 0x06054b50, true);
  d.setUint16(8, files.length, true);
  d.setUint16(10, files.length, true);
  d.setUint32(12, centralSize, true);
  d.setUint32(16, offset, true);
  return new Blob([...locals, ...centrals, end], { type: 'application/zip' });
}
