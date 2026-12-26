import zlib from 'node:zlib';

/** A .zip as a download button makes it: [[name, text, uncompressed?], …] */
export function zipped(files) {
  const parts = [];
  const list = [];
  let at = 0;
  for (const [name, body, stored] of files) {
    const raw = Buffer.from(body);
    const data = stored ? raw : zlib.deflateRawSync(raw);
    const n = Buffer.from(name);
    const head = Buffer.alloc(30);
    head.writeUInt32LE(0x04034b50, 0); head.writeUInt16LE(stored ? 0 : 8, 8); head.writeUInt32LE(data.length, 18); head.writeUInt32LE(raw.length, 22); head.writeUInt16LE(n.length, 26);
    const dir = Buffer.alloc(46);
    dir.writeUInt32LE(0x02014b50, 0); dir.writeUInt16LE(stored ? 0 : 8, 10); dir.writeUInt32LE(data.length, 20); dir.writeUInt32LE(raw.length, 24); dir.writeUInt16LE(n.length, 28); dir.writeUInt32LE(at, 42);
    parts.push(head, n, data);
    list.push(dir, n);
    at += 30 + n.length + data.length;
  }
  const end = Buffer.alloc(22);
  const size = list.reduce((s, b) => s + b.length, 0);
  end.writeUInt32LE(0x06054b50, 0); end.writeUInt16LE(files.length, 8); end.writeUInt16LE(files.length, 10); end.writeUInt32LE(size, 12); end.writeUInt32LE(at, 16);
  return Buffer.concat([...parts, ...list, end]);
}
