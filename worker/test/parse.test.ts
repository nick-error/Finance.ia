import { test } from 'node:test';
import assert from 'node:assert/strict';
import { sanitizeDraft, sanitizeAccounts } from '../../src/logic/aiDraft';
import worker, { buildPrompt, extractJson, type Env } from '../src/index';

const accounts = [
  { id: 'nubank1', name: 'Cartão Nubank', type: 'fatura' as const },
  { id: 'luz', name: 'Luz', type: 'conta' as const },
];

test('compra parcelada com valor total', () => {
  const d = sanitizeDraft(
    { description: 'Celular', amount: 1200, kind: 'parcelado', valueMode: 'total', installments: 10, current: 1, accountId: 'nubank1' },
    accounts,
  );
  assert.deepEqual(d, { description: 'Celular', amount: 1200, kind: 'parcelado', valueMode: 'total', installments: 10, current: 1, accountId: 'nubank1' });
});

test('conta inventada pela IA é descartada', () => {
  const d = sanitizeDraft({ description: 'Mercado', amount: 80, kind: 'avulso', valueMode: 'parcela', accountId: 'conta-que-nao-existe' }, accounts);
  assert.equal(d?.accountId, undefined);
});

test('valores absurdos ou inválidos são descartados', () => {
  assert.equal(sanitizeDraft({ description: 'X', amount: -5, kind: 'avulso' }, accounts)?.amount, undefined);
  assert.equal(sanitizeDraft({ description: 'X', amount: 1e12, kind: 'avulso' }, accounts)?.amount, undefined);
  assert.equal(sanitizeDraft({ description: 'X', amount: 'abc', kind: 'avulso' }, accounts)?.amount, undefined);
  assert.equal(sanitizeDraft({ description: 'X', amount: 10.005, kind: 'avulso' }, accounts)?.amount, 10.01);
});

test('tipo desconhecido vira à vista e parcelas fora do limite são ignoradas', () => {
  assert.equal(sanitizeDraft({ description: 'X', amount: 10, kind: 'hack' }, accounts)?.kind, 'avulso');
  const d = sanitizeDraft({ description: 'X', amount: 10, kind: 'parcelado', installments: 999, current: 5 }, accounts);
  assert.equal(d?.installments, undefined);
  assert.equal(d?.current, 1);
  const e = sanitizeDraft({ description: 'X', amount: 10, kind: 'parcelado', installments: 10, current: 50 }, accounts);
  assert.equal(e?.current, 1);
});

test('à vista não carrega modo total nem parcelas', () => {
  const d = sanitizeDraft({ description: 'Pizza', amount: 60, kind: 'avulso', valueMode: 'total', installments: 3 }, accounts);
  assert.equal(d?.valueMode, 'parcela');
  assert.equal(d?.installments, undefined);
});

test('descrição limpa e cortada; nada útil vira null', () => {
  const d = sanitizeDraft({ description: '  a\u0000b\n' + 'x'.repeat(200), amount: 1, kind: 'avulso' }, accounts);
  assert.ok(d && d.description.length <= 60 && !/[\u0000\n]/.test(d.description));
  assert.equal(sanitizeDraft({ description: '', amount: null }, accounts), null);
  assert.equal(sanitizeDraft('texto solto', accounts), null);
  assert.equal(sanitizeDraft(null, accounts), null);
});

test('sanitizeAccounts filtra lixo e limita quantidade', () => {
  const many = Array.from({ length: 80 }, (_, i) => ({ id: `a${i}`, name: `Conta ${i}` }));
  assert.equal(sanitizeAccounts(many).length, 50);
  assert.deepEqual(sanitizeAccounts([{ id: '', name: 'x' }, 'lixo', { id: 'ok', name: 'Ok' }]).map((a) => a.id), ['ok']);
  assert.deepEqual(sanitizeAccounts('nada'), []);
});

test('extractJson tolera cercas de código', () => {
  assert.deepEqual(extractJson('```json\n{"a":1}\n```'), { a: 1 });
  assert.equal(extractJson('não é json'), null);
});

test('prompt contém contas e a frase delimitada', () => {
  const p = buildPrompt('gastei 50 no mercado', accounts, '2026-12');
  assert.match(p, /id "nubank1": Cartão Nubank \(fatura\)/);
  assert.match(p, /<frase>gastei 50 no mercado<\/frase>/);
});

const env: Env = { GEMINI_API_KEY: 'k', FIREBASE_PROJECT_ID: 'finance-ia-cb312', GEMINI_MODEL: 'm', ALLOWED_ORIGINS: 'http://localhost:8081' };
const req = (path: string, init?: RequestInit) => new Request(`https://w.example${path}`, init);

test('endpoint: rota, método, preflight e token', async () => {
  assert.equal((await worker.fetch(req('/outra'), env)).status, 404);
  assert.equal((await worker.fetch(req('/parse'), env)).status, 405);

  const pre = await worker.fetch(req('/parse', { method: 'OPTIONS', headers: { Origin: 'http://localhost:8081' } }), env);
  assert.equal(pre.status, 204);
  assert.equal(pre.headers.get('Access-Control-Allow-Origin'), 'http://localhost:8081');
  const evil = await worker.fetch(req('/parse', { method: 'OPTIONS', headers: { Origin: 'https://evil.example' } }), env);
  assert.equal(evil.headers.get('Access-Control-Allow-Origin'), null);

  assert.equal((await worker.fetch(req('/parse', { method: 'POST', body: '{}' }), env)).status, 401);
  const forged = await worker.fetch(
    req('/parse', { method: 'POST', headers: { Authorization: 'Bearer eyJhbGciOiJub25lIn0.eyJzdWIiOiJ4In0.' }, body: '{}' }),
    env,
  );
  assert.equal(forged.status, 401);
});

test('extractJson acha o objeto no meio de texto', () => {
  assert.deepEqual(extractJson('Claro! {"description":"X","kind":"avulso"} pronto'), { description: 'X', kind: 'avulso' });
});

test('endpoint: Gemini recusa o formato estruturado e o Worker tenta em modo texto', async () => {
  const calls: unknown[] = [];
  const realFetch = globalThis.fetch;
  globalThis.fetch = (async (_url: unknown, init?: RequestInit) => {
    const body = JSON.parse(String(init?.body));
    calls.push(body.generationConfig.responseFormat ?? 'texto');
    if (body.generationConfig.responseFormat) return new Response('{"error":"bad"}', { status: 400 });
    return new Response(JSON.stringify({ candidates: [{ content: { parts: [{ text: '{"description":"Mercado","amount":80,"kind":"avulso","valueMode":"parcela"}' }] } }] }));
  }) as typeof fetch;
  try {
    const { callGeminiForTest } = await import('../src/index');
    const out = await callGeminiForTest('p', env);
    assert.deepEqual(out, { description: 'Mercado', amount: 80, kind: 'avulso', valueMode: 'parcela' });
    assert.equal(calls.length, 2);
    assert.equal(calls[1], 'texto');
  } finally {
    globalThis.fetch = realFetch;
  }
});

test('endpoint: modelo principal sobrecarregado (503) cai no modelo reserva', async () => {
  const urls: string[] = [];
  const realFetch = globalThis.fetch;
  globalThis.fetch = (async (url: unknown) => {
    urls.push(String(url));
    if (String(url).includes('principal')) return new Response('{"error":"busy"}', { status: 503 });
    return new Response(JSON.stringify({ candidates: [{ content: { parts: [{ text: '{"description":"Pizza","amount":60,"kind":"avulso","valueMode":"parcela"}' }] } }] }));
  }) as typeof fetch;
  try {
    const { callGeminiForTest } = await import('../src/index');
    const out = await callGeminiForTest('p', { ...env, GEMINI_MODEL: 'principal', GEMINI_FALLBACK_MODEL: 'reserva' });
    assert.deepEqual(out, { description: 'Pizza', amount: 60, kind: 'avulso', valueMode: 'parcela' });
    assert.equal(urls.filter((u) => u.includes('principal')).length, 2); // tentou de novo antes de trocar
    assert.ok(urls.at(-1)!.includes('reserva'));
  } finally {
    globalThis.fetch = realFetch;
  }
});
