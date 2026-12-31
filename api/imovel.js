// Serverless (Vercel): entrega /imovel/<slug> com título, descrição e OG próprios do imóvel.
// Lê o imóvel no Supabase (camada pública) e injeta as meta tags no index.html.
const SB = 'https://scqfocxrluljnhbdqpqw.supabase.co';
const KEY = 'sb_publishable_SU0741bGKpFF5f1xscRlWg__L7gmaOF';
const ORIGIN = 'https://seuimovelemcanarana.com.br';

const esc = (s) => String(s == null ? '' : s)
  .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');

export default async function handler(req, res) {
  const raw = (req.query && req.query.slug) ? String(req.query.slug) : '';
  const slug = raw.replace(/\/+$/, '').replace(/[^a-z0-9-]/gi, '').toLowerCase();

  // HTML base do site (o próprio index publicado)
  let html = '';
  try {
    const r = await fetch(ORIGIN + '/index.html', { headers: { 'user-agent': 'imovel-seo' } });
    html = await r.text();
  } catch (e) {
    res.setHeader('location', '/'); res.status(302).end(); return;
  }

  let d = null;
  if (slug) {
    try {
      const u = `${SB}/rest/v1/imoveis?slug=eq.${encodeURIComponent(slug)}&status=eq.site&select=dados&limit=1`;
      const r = await fetch(u, { headers: { apikey: KEY, authorization: 'Bearer ' + KEY } });
      const rows = await r.json();
      if (Array.isArray(rows) && rows[0] && rows[0].dados) d = rows[0].dados;
    } catch (e) { /* mantém meta genérica */ }
  }

  if (d) {
    const nome = esc(d.n || 'Imóvel');
    const bairro = d.b ? esc(d.b) + ', ' : '';
    const tipo = d.t === 'alugar' ? 'para alugar' : d.t === 'comprar' ? 'à venda' : d.t === 'terreno' ? 'terreno' : '';
    const title = `${nome} — ${bairro}Canarana/MT | Isabel e Flávia Corretoras`;
    let desc = (d.r || '').toString().trim();
    if (desc.length > 160) desc = desc.slice(0, 157).trim() + '...';
    if (!desc) desc = `${nome} ${tipo} em ${bairro}Canarana, MT. Fale com as corretoras no WhatsApp.`;
    desc = esc(desc);
    const url = `${ORIGIN}/imovel/${slug}`;
    // Imagem de prévia: 1ª foto se for URL completa de imagem; senão a imagem padrão do site
    let img = ORIGIN + '/og.jpg';
    try {
      const f0 = d.fo && d.fo[0] && d.fo[0][0];
      if (f0 && /^https?:\/\//i.test(f0) && !/\.(mp4|mov|webm)$/i.test(f0)) img = f0;
    } catch (e) {}

    html = html
      .replace(/<title>[\s\S]*?<\/title>/, `<title>${title}</title>`)
      .replace(/<meta name="description"[^>]*>/, `<meta name="description" content="${desc}">`)
      .replace(/<link rel="canonical"[^>]*>/, `<link rel="canonical" href="${url}">`)
      .replace(/<meta property="og:title"[^>]*>/, `<meta property="og:title" content="${esc(nome)} — ${bairro}Canarana/MT">`)
      .replace(/<meta property="og:description"[^>]*>/, `<meta property="og:description" content="${desc}">`)
      .replace(/<meta property="og:url"[^>]*>/, `<meta property="og:url" content="${url}">`)
      .replace(/<meta property="og:image"[^>]*>/, `<meta property="og:image" content="${esc(img)}">`);
  }

  res.setHeader('content-type', 'text/html; charset=utf-8');
  res.setHeader('cache-control', 'public, max-age=0, s-maxage=600, stale-while-revalidate=86400');
  res.status(200).send(html);
}
