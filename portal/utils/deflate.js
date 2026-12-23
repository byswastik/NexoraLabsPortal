/**
 * Packs and unpacks raw deflate, the form game files travel in. Browsers do it themselves, but an
 * iPhone before iOS 16.4 cannot, and Chrome before 103 knows other forms only. Those get the small
 * library that already lies in /vendor, loaded the first time it is needed.
 */
const FALLBACK = '/vendor/three-addons/libs/fflate.module.js';
const library = () => import(/* @vite-ignore */ FALLBACK);

function native(kind) {
  try { return new globalThis[kind]('deflate-raw'); } catch (_) { return null; }
}

function joined(chunks, total) {
  const all = new Uint8Array(total);
  let at = 0;
  for (const c of chunks) {
    all.set(c, at);
    at += c.byteLength;
  }
  return all;
}

export async function packDeflate(bytes) {
  const cs = native('CompressionStream');
  if (!cs) return (await library()).deflateSync(bytes);
  const writer = cs.writable.getWriter();
  const [buf] = await Promise.all([new Response(cs.readable).arrayBuffer(), writer.write(bytes), writer.close()]);
  return new Uint8Array(buf);
}

/** Throws on broken data, and as soon as more than `maxBytes` come out. */
export async function unpackDeflate(bytes, maxBytes) {
  const chunks = [];
  let total = 0;
  const take = (part) => {
    total += part.byteLength;
    if (total > maxBytes) throw new Error('The file is larger than allowed.');
    chunks.push(part);
  };
  const ds = native('DecompressionStream');
  if (!ds) {
    const { Inflate } = await library();
    const step = 16 * 1024;
    const inflate = new Inflate((part) => take(part));
    for (let i = 0; i < bytes.byteLength; i += step) inflate.push(bytes.slice(i, i + step), i + step >= bytes.byteLength);
    return joined(chunks, total);
  }
  const writer = ds.writable.getWriter();
  writer.write(bytes).then(() => writer.close()).catch(() => {});
  const reader = ds.readable.getReader();
  for (;;) {
    const { done, value } = await reader.read();
    if (done) return joined(chunks, total);
    try {
      take(value);
    } catch (err) {
      await reader.cancel().catch(() => {});
      throw err;
    }
  }
}
