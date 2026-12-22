import {appendFile, readFile, rename, rm, writeFile} from 'node:fs/promises';
import {pathToFileURL} from 'node:url';
import {isDeepStrictEqual} from 'node:util';
import {parseEmMovimentoFeed} from './parse-feed.mjs';

const source = 'https://gaverio.substack.com/feed';
const outputFile = new URL('../em-movimento-feed.json', import.meta.url);
const maxBytes = 4 * 1024 * 1024;

class FeedBodyError extends Error {}

async function readXml(response) {
  if (!response.body) throw new FeedBodyError('Corpo vazio');
  const reader = response.body.getReader();
  const decoder = new TextDecoder('utf-8', {fatal: true});
  let bytes = 0;
  let xml = '';
  try {
    for (;;) {
      const {done, value} = await reader.read();
      if (done) return xml + decoder.decode();
      bytes += value.byteLength;
      if (bytes > maxBytes) throw new FeedBodyError('RSS excedeu o limite de tamanho');
      xml += decoder.decode(value, {stream: true});
    }
  } catch (error) {
    void reader.cancel().catch(() => {});
    throw error;
  } finally {
    reader.releaseLock();
  }
}

function plainText(value) {
  return value.replace(/<!--[\s\S]*?-->|<\/?[a-z][^>]*>/gi, ' ')
    .replace(/[\x00-\x08\x0b\x0c\x0e-\x1f\x7f]/g, '').trim();
}

export async function inspectFeed(request = globalThis.fetch) {
  const result = {status: null, cacheStatus: null, age: null, snapshot: null, problem: null};
  const signal = AbortSignal.timeout(15_000);
  let xml;
  try {
    const response = await request(`${source}?gh=${Date.now()}`, {
      headers: {
        'User-Agent': 'GaverioPesquisa-Feed/1.0 (+https://www.gaveriopesquisa.com.br)',
        Accept: 'application/rss+xml, application/xml',
      },
      redirect: 'error',
      signal,
    });
    result.status = response.status;
    const cacheStatus = response.headers.get('CF-Cache-Status');
    const age = response.headers.get('Age');
    result.cacheStatus = /^[A-Z_]{1,32}$/i.test(cacheStatus ?? '') ? cacheStatus : null;
    result.age = /^\d{1,15}$/.test(age ?? '') ? Number(age) : null;
    if (response.status !== 200) {
      void response.body?.cancel().catch(() => {});
      result.problem = 'A origem retornou HTTP ' + response.status + '.';
      return result;
    }
    xml = await readXml(response);
  } catch (error) {
    if (signal.aborted) result.problem = 'Tempo limite de 15 s atingido.';
    else if (error instanceof FeedBodyError) result.problem = error.message + '.';
    else if (error instanceof TypeError || error?.name === 'AbortError') {
      result.problem = result.status === 200 ? 'Erro na leitura do corpo do RSS.' : 'Falha de conexão ou redirecionamento.';
    } else throw error;
    return result;
  }

  let posts;
  try {
    posts = parseEmMovimentoFeed(xml);
  } catch (error) {
    if (!['Unexpected RSS document', 'Missing RSS channel', 'No valid posts in RSS'].includes(error.message)) throw error;
    result.problem = 'O corpo não é um RSS com textos válidos.';
    return result;
  }
  const validPosts = new Map();
  for (const post of posts) {
    const url = post.url.replace(/\/$/, '');
    const title = plainText(post.title);
    if (title && /^https:\/\/gaverio\.substack\.com\/p\/[a-zA-Z0-9_-]+$/.test(url)) {
      validPosts.set(url, {url, title, description: plainText(post.description), published: post.published});
    }
  }
  if (!validPosts.size) {
    result.problem = 'O RSS não contém textos no formato esperado.';
    return result;
  }
  posts = [...validPosts.values()].sort((a, b) => b.published.localeCompare(a.published) || a.url.localeCompare(b.url));
  result.snapshot = {source, fetchedAt: new Date().toISOString(), sourceStatus: 200, posts};
  return result;
}

export async function writeSnapshot(snapshot, file = outputFile) {
  let previous;
  try {
    previous = JSON.parse(await readFile(file, 'utf8'));
  } catch (error) {
    if (error.code !== 'ENOENT') throw error;
  }
  if (previous && !Array.isArray(previous.posts)) throw new Error('JSON anterior tem formato inesperado.');
  if (previous && isDeepStrictEqual(previous.posts, snapshot.posts)) return false;

  const temporary = new URL(file.href + '.tmp');
  await writeFile(temporary, JSON.stringify(snapshot, null, 2) + '\n', {encoding: 'utf8', flag: 'wx'});
  try {
    await rename(temporary, file);
  } finally {
    await rm(temporary, {force: true});
  }
  return true;
}

export function formatSummary({status, cacheStatus, age, snapshot, problem}, changed) {
  const title = snapshot?.posts[0].title ?? '—';
  const safeTitle = title.replace(/[\x00-\x1f\x7f]/g, ' ')
    .replace(/[^\p{L}\p{N} ]/gu, char => '&#' + char.codePointAt(0) + ';');
  return [
    '## RSS de Em movimento',
    '',
    '- Status HTTP: ' + (status ?? 'sem resposta'),
    '- CF-Cache-Status: ' + (cacheStatus ?? '—'),
    '- Age: ' + (age == null ? '—' : age + ' s'),
    '- Textos válidos: ' + (snapshot?.posts.length ?? 'não disponível'),
    '- Primeiro título: ' + safeTitle,
    '- Resultado: ' + (problem ?? (changed ? 'Lista atualizada.' : 'Lista sem mudanças.')),
    '',
  ].join('\n');
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const result = await inspectFeed();
  const changed = result.snapshot ? await writeSnapshot(result.snapshot) : false;
  // Only attest the checked-out commit when the RSS actually matched its JSON.
  if (process.env.GITHUB_OUTPUT && result.snapshot && !changed) {
    await appendFile(process.env.GITHUB_OUTPUT, 'matched=true\n', 'utf8');
  }
  const summary = formatSummary(result, changed);
  if (process.env.GITHUB_STEP_SUMMARY) {
    await appendFile(process.env.GITHUB_STEP_SUMMARY, summary, 'utf8');
  } else {
    console.log(summary);
  }
}
