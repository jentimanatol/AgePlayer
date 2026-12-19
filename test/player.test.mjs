// Runs locally with generated data. No video files or stored passwords are needed.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { createHash, randomBytes } from 'node:crypto';
import { Encrypter, armor } from 'age-encryption';

const read = name => readFileSync(new URL('../' + name, import.meta.url), 'utf8').replaceAll('\r\n', '\n');
const page = read('AgePlayer.html');

test('the local page has no remote script and the inline script matches its policy', () => {
  const js = page.match(/<script>([\s\S]*?)<\/script>/)[1];
  const hash = createHash('sha256').update(js).digest('base64');
  assert.ok(page.includes("script-src 'sha256-" + hash + "'"));
  assert.ok(page.includes("connect-src 'none'"));
  assert.ok(page.includes("form-action 'none'"));
  assert.doesNotMatch(page, /<script[^>]+src=/i);
  assert.match(page, /id="password" type="password" disabled/);
});

test('the downloadable copy carries the project license and all component notices', () => {
  const block = page.match(/<pre>([\s\S]*?)<\/pre>/)[1]
    .replaceAll('&lt;', '<').replaceAll('&gt;', '>').replaceAll('&amp;', '&');
  assert.ok(block.includes(read('LICENSE').trim()));
  const notices = read('THIRD_PARTY_NOTICES.txt');
  assert.ok(block.includes(notices.trim()));
  for (const module of ['age-encryption', '@noble/ciphers', '@noble/hashes', '@noble/curves',
                         '@noble/post-quantum', '@scure/base', '@fontsource-variable/manrope']) {
    assert.ok(notices.includes(module + ' '), module);
  }
});

// Stand in for the browser's message channel while exercising the real worker.
test('decryption and authentication', { timeout: 120000 }, async t => {
  const messages = [];
  globalThis.self = { postMessage: message => messages.push(message) };
  t.after(() => { delete globalThis.self; });
  await import('../src/decrypt-worker.js');

  // Cross multiple age stream chunks, and check that spaces and Unicode survive.
  const input = randomBytes(150013);
  const password = ' ✓ ' + randomBytes(24).toString('hex') + ' ';
  const enc = new Encrypter();
  enc.setPassphrase(password);
  const encrypted = await enc.encrypt(input);

  async function run(bytes, phrase, armored = false) {
    messages.length = 0;
    const data = {
      file: new File([bytes], 'sample.mp4.age'),
      password: phrase,
      mime: 'video/mp4',
      armored
    };
    await self.onmessage({ data });
    assert.equal(data.password, '');
    assert.equal(messages.filter(m => m.kind !== 'checking').length, 1);
    return messages.at(-1);
  }
  async function checkOutput(result) {
    assert.equal(result.kind, 'ready');
    assert.equal(result.blob.type, 'video/mp4');
    assert.deepEqual(Buffer.from(await result.blob.arrayBuffer()), input);
  }

  await t.test('opens a passphrase-protected age stream', async () => {
    await checkOutput(await run(encrypted, password));
  });
  await t.test('opens armored data with Windows line endings', async () => {
    const text = armor.encode(encrypted).replaceAll('\n', '\r\n');
    await checkOutput(await run(text, password, true));
  });
  await t.test('rejects the wrong password without releasing any media', async () => {
    assert.deepEqual(await run(encrypted, password.trim()), { kind: 'error', code: 'password' });
  });
  await t.test('rejects a damaged final chunk without releasing partial media', async () => {
    const bad = encrypted.slice();
    bad[bad.length - 1] ^= 1;
    assert.deepEqual(await run(bad, password), { kind: 'error', code: 'damaged' });
  });
});
