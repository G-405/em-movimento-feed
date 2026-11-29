// Origem: homepage, publication/em-movimento-feed.mjs, commit 34ddff2.
const emMovimentoOrigin = 'https://gaverio.substack.com';
const emMovimentoLimit = 30;

function emMovimentoXmlText(value) {
  const entities = {amp: '&', lt: '<', gt: '>', quot: '"', apos: "'", nbsp: ' '};
  const cdata = value.trim().match(/^<!\[CDATA\[([\s\S]*)\]\]>$/);
  return (cdata ? cdata[1] : value).replace(/&(#x[\da-f]+|#\d+|amp|lt|gt|quot|apos|nbsp);/gi, (entity, name) => {
    if (name[0] !== '#') return entities[name.toLowerCase()];
    const code = name[1]?.toLowerCase() === 'x' ? Number.parseInt(name.slice(2), 16) : Number(name.slice(1));
    return code > 0 && code <= 0x10ffff ? String.fromCodePoint(code) : entity;
  }).trim();
}

export function parseEmMovimentoFeed(xml) {
  // Extract only the plain-text fields exposed by this public RSS feed.
  // Tokenize CDATA and comments before matching tags so their contents stay literal.
  if (/<!DOCTYPE|<!ENTITY/i.test(xml) || !/<\/rss>\s*$/i.test(xml)) throw new Error('Unexpected RSS document');
  const literals = [];
  const content = xml.replace(/<!--[\s\S]*?-->/g, '').replace(/<!\[CDATA\[[\s\S]*?\]\]>/g, literal => {
    return `\u0000${literals.push(literal) - 1}\u0000`;
  });
  const channel = content.match(/<channel(?:\s[^>]*)?>([\s\S]*?)<\/channel>/i)?.[1];
  if (!channel) throw new Error('Missing RSS channel');
  const posts = new Map();
  for (const [, item] of channel.matchAll(/<item(?:\s[^>]*)?>([\s\S]*?)<\/item>/gi)) {
    const field = name => emMovimentoXmlText((item.match(new RegExp(`<${name}(?:\\s[^>]*)?>([\\s\\S]*?)</${name}>`, 'i'))?.[1] ?? '')
      .replace(/\u0000(\d+)\u0000/g, (_, key) => literals[key]));
    const title = field('title').slice(0, 400);
    const published = new Date(field('pubDate'));
    let url;
    try { url = new URL(field('link')); } catch { continue; }
    if (!title || !Number.isFinite(published.getTime()) || url.origin !== emMovimentoOrigin || url.username || url.password || !/^\/p\/[^/]+\/?$/.test(url.pathname)) continue;
    url.hash = '';
    url.search = '';
    posts.set(url.href, {url: url.href, title, description: field('description').slice(0, 800), published: published.toISOString()});
  }
  if (!posts.size) throw new Error('No valid posts in RSS');
  return [...posts.values()].sort((a, b) => b.published.localeCompare(a.published)).slice(0, emMovimentoLimit);
}
