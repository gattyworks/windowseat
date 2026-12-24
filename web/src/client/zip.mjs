// A plain ZIP without compression, because the pictures inside are already small. Five slides then arrive as one file.
const table = Uint32Array.from({ length: 256 }, (_, n) => { for (let k = 0; k < 8; k++) n = n & 1 ? 0xedb88320 ^ (n >>> 1) : n >>> 1; return n; });
const check = (bytes) => { let c = -1; for (const b of bytes) c = table[(c ^ b) & 255] ^ (c >>> 8); return ~c >>> 0; };
export function zip(files) {
  const parts = [], list = []; let at = 0;
  for (const [name, bytes] of files) {
    const label = new TextEncoder().encode(name), sum = check(bytes), head = new DataView(new ArrayBuffer(30)), row = new DataView(new ArrayBuffer(46));
    const facts = (v, o) => { v.setUint16(o, 20, true); v.setUint16(o + 8, 0x21, true); v.setUint32(o + 10, sum, true); v.setUint32(o + 14, bytes.length, true); v.setUint32(o + 18, bytes.length, true); v.setUint16(o + 22, label.length, true); };
    head.setUint32(0, 0x04034b50, true); facts(head, 4); row.setUint32(0, 0x02014b50, true); row.setUint16(4, 20, true); facts(row, 6); row.setUint32(42, at, true);
    parts.push(head, label, bytes); list.push(row, label); at += 30 + label.length + bytes.length;
  }
  const end = new DataView(new ArrayBuffer(22)), size = list.reduce((n, p) => n + p.byteLength, 0);
  end.setUint32(0, 0x06054b50, true); end.setUint16(8, files.length, true); end.setUint16(10, files.length, true); end.setUint32(12, size, true); end.setUint32(16, at, true);
  return new Blob([...parts, ...list, end], { type: "application/zip" });
}
