const ALPHABET = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/';
const LOOKUP = (() => {
  const table = new Uint8Array(256).fill(255);
  for (let i = 0; i < ALPHABET.length; i += 1) table[ALPHABET.charCodeAt(i)] = i;
  table['-'.charCodeAt(0)] = 62; // url-safe variants
  table['_'.charCodeAt(0)] = 63;
  return table;
})();

/** Decodes a base64 string (with or without data-URL prefix) into an ArrayBuffer. */
export function base64ToArrayBuffer(input) {
  let text = String(input || '');
  const comma = text.indexOf(',');
  if (text.startsWith('data:') && comma !== -1) text = text.slice(comma + 1);
  text = text.replace(/[\s=]/g, '');

  const length = Math.floor((text.length * 3) / 4);
  const bytes = new Uint8Array(length);
  let buffer = 0;
  let bits = 0;
  let index = 0;

  for (let i = 0; i < text.length; i += 1) {
    const value = LOOKUP[text.charCodeAt(i)];
    if (value === 255) throw new Error('Invalid base64 data.');
    buffer = (buffer << 6) | value;
    bits += 6;
    if (bits >= 8) {
      bits -= 8;
      bytes[index] = (buffer >> bits) & 0xff;
      index += 1;
    }
  }
  return bytes.buffer.slice(0, index);
}
