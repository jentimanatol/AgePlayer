// This dedicated worker exists only for one unlock attempt. Cryptography is
// handled by the upstream age implementation, including authentication.
import {Decrypter, armor} from 'age-encryption';

const BEGIN = '-----BEGIN AGE ENCRYPTED FILE-----';
const END = '-----END AGE ENCRYPTED FILE-----';

// Feed complete lines, in bounded batches, to the library's armor decoder.
// Avoid converting a long, text-armored recording into one enormous string.
function armorDecoder() {
  let tail = '', started = false, ended = false, short = false;
  function read(text, controller, last) {
    const lines = (tail + text).split(/\r?\n/);
    tail = last ? '' : lines.pop();
    if (tail.length > 1024) throw Error('bad armor');
    let batch = [];
    for (let line of lines) {
      if (!started) {
        if (!line.trim()) continue;
        if (line.trimStart() !== BEGIN) throw Error('bad armor');
        started = true;
      } else if (ended) {
        if (line.trim()) throw Error('bad armor');
      } else if (line.trimEnd() === END) {
        ended = true;
      } else {
        if (short || !line.length || line.length > 64) throw Error('bad armor');
        short = line.length < 64 || line.endsWith('=');
        batch.push(line);
      }
    }
    if (batch.length) {
      controller.enqueue(armor.decode([BEGIN,...batch,END].join('\n')));
    }
    if (last && !ended) throw Error('bad armor');
  }
  return new TransformStream({
    transform(part, c) { read(part, c, false); },
    flush(c) { read('', c, true); }
  });
}

self.onmessage = async ({data}) => {
  let step = 'header', lastTime = 0, readCount = 0, plainSize = 0;
  try {
    const {file, armored, mime} = data;
    let source = file.stream().pipeThrough(new TransformStream({
      transform(chunk, c) { readCount += chunk.byteLength; c.enqueue(chunk); }
    }));
    if (armored) {
      source = source.pipeThrough(new TextDecoderStream('utf-8', {fatal:true}))
                     .pipeThrough(armorDecoder());
    }

    let reader = new Decrypter();
    reader.addPassphrase(data.password);
    data.password = '';
    const plain = await reader.decrypt(source);
    reader = null;
    step = 'payload';
    const expected = armored ? null : plain.size(file.size);
    self.postMessage({kind:'checking', percent:0});
    const measured = plain.pipeThrough(new TransformStream({
      transform(chunk, c) {
        plainSize += chunk.byteLength;
        const now = performance.now();
        if (now - lastTime > 115) {
          const ratio = expected ? plainSize / expected : readCount / file.size;
          self.postMessage({kind:'checking', percent:Math.min(99, Math.floor(ratio*100))});
          lastTime = now;
        }
        c.enqueue(chunk);
      }
    }));

    // A local Response consumes the stream. It does not issue a request.
    // No video source is created until the final authentication tag passes.
    const blob = await new Response(measured, {headers:{'Content-Type':mime}}).blob();
    if (blob.size !== plainSize || (expected !== null && blob.size !== expected)) {
      throw Error('incomplete file');
    }
    if (!blob.size) throw Error('empty video');
    self.postMessage({kind:'ready', blob});
  } catch (err) {
    const message = String(err?.message || '');
    let code = step === 'payload' ? 'damaged' : 'format';
    if (message.includes('no identity matched')) code = 'password';
    if (/work factor|memory|array buffer|allocation|array length/i.test(message)) code = 'memory';
    if (['NotAllowedError','NotFoundError','NotReadableError'].includes(err?.name)) code = 'access';
    if (message.includes('empty video')) code = 'empty';
    if (message.includes('HMAC')) code = 'damaged';
    self.postMessage({kind:'error',code});
  }
};
