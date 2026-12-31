// Serverless (Vercel): gera o sitemap.xml automaticamente — home, cartões e cada imóvel no site.
const SB = 'https://scqfocxrluljnhbdqpqw.supabase.co';
const KEY = 'sb_publishable_SU0741bGKpFF5f1xscRlWg__L7gmaOF';
const ORIGIN = 'https://seuimovelemcanarana.com.br';

export default async function handler(req, res) {
  const today = new Date().toISOString().slice(0, 10);
  const urls = [
    { loc: ORIGIN + '/', cf: 'daily', pr: '1.0', lm: today },
    { loc: ORIGIN + '/isabel', cf: 'monthly', pr: '0.7', lm: today },
    { loc: ORIGIN + '/flavia', cf: 'monthly', pr: '0.7', lm: today },
  ];
  try {
    const u = `${SB}/rest/v1/imoveis?status=eq.site&select=slug,criado_em`;
    const r = await fetch(u, { headers: { apikey: KEY, authorization: 'Bearer ' + KEY } });
    const rows = await r.json();
    if (Array.isArray(rows)) {
      for (const x of rows) {
        if (x && x.slug) {
          const slug = String(x.slug).replace(/[^a-z0-9-]/gi, '').toLowerCase();
          if (slug) urls.push({ loc: ORIGIN + '/imovel/' + slug, cf: 'weekly', pr: '0.8', lm: (x.criado_em || today).slice(0, 10) });
        }
      }
    }
  } catch (e) { /* mantém só home + cartões se o banco falhar */ }

  const xml = '<?xml version="1.0" encoding="UTF-8"?>\n'
    + '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n'
    + urls.map(u => `  <url><loc>${u.loc}</loc><lastmod>${u.lm}</lastmod><changefreq>${u.cf}</changefreq><priority>${u.pr}</priority></url>`).join('\n')
    + '\n</urlset>\n';

  res.setHeader('content-type', 'application/xml; charset=utf-8');
  res.setHeader('cache-control', 'public, max-age=0, s-maxage=3600, stale-while-revalidate=86400');
  res.status(200).send(xml);
}
