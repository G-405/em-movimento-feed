import {appendFile} from 'node:fs/promises';
import {pathToFileURL} from 'node:url';
import {parseEmMovimentoFeed} from './parse-feed.mjs';

const source = 'https://gaverio.substack.com/feed';
const maxBytes = 4 * 1024 * 1024;

async function readXml(response) {
  const reader = response.body.getReader();
  const decoder = new TextDecoder('utf-8', {fatal: true});
  let bytes = 0;
  let xml = '';
  try {
    for (;;) {
      const {done, value} = await reader.read();
      if (done) return xml + decoder.decode();
      bytes += value.byteLength;
      if (bytes > maxBytes) throw new Error('RSS excedeu o limite de tamanho.');
      xml += decoder.decode(value, {stream: true});
    }
  } catch (error) {
    await reader.cancel().catch(() => {});
    throw error;
  } finally {
    reader.releaseLock();
  }
}

export async function inspectFeed(request = globalThis.fetch) {
  const result = {status: null, cacheStatus: null, age: null, snapshot: null, problem: null};
  const signal = AbortSignal.timeout(15_000);
  try {
    const response = await request(source, {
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
      await response.body?.cancel().catch(() => {});
      result.problem = 'A origem não retornou HTTP 200.';
      return result;
    }
    const posts = parseEmMovimentoFeed(await readXml(response));
    result.snapshot = {source, fetchedAt: new Date().toISOString(), sourceStatus: 200, posts};
  } catch {
    result.problem = signal.aborted ? 'Tempo limite de 15 s atingido.'
      : result.status === 200 ? 'O corpo não pôde ser lido como RSS com textos válidos.'
      : 'Falha de conexão ou redirecionamento da origem.';
  }
  return result;
}

export function formatSummary({status, cacheStatus, age, snapshot, problem}) {
  const title = snapshot?.posts[0].title ?? '—';
  const safeTitle = title.replace(/[\x00-\x1f\x7f]/g, ' ')
    .replace(/[^\p{L}\p{N} ]/gu, char => `&#${char.codePointAt(0)};`);
  return [
    '## Teste do RSS de Em movimento',
    '',
    `- Status HTTP: ${status ?? 'sem resposta'}`,
    `- CF-Cache-Status: ${cacheStatus ?? '—'}`,
    `- Age: ${age == null ? '—' : `${age} s`}`,
    `- Textos válidos: ${snapshot?.posts.length ?? 'não disponível'}`,
    `- Primeiro título: ${safeTitle}`,
    ...(problem ? [`- Resultado: ${problem}`] : []),
    '',
  ].join('\n');
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const result = await inspectFeed();
  const summary = formatSummary(result);
  if (process.env.GITHUB_STEP_SUMMARY) {
    await appendFile(process.env.GITHUB_STEP_SUMMARY, summary, 'utf8');
  } else {
    console.log(summary);
  }
  if (result.problem) process.exitCode = 1;
}