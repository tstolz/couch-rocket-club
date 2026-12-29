// QR Model 2, version 2-L, byte mode, mask 0. A LAN IPv4 URL is at most 32 bytes.
const SIZE = 25;
const DATA_WORDS = 34;
const PARITY_WORDS = 10;
const FORMAT = 0x77c4;

function multiply(a, b) {
  let product = 0;
  while (b) {
    if (b & 1) product ^= a;
    b >>>= 1;
    a <<= 1;
    if (a & 256) a ^= 0x11d;
  }
  return product;
}

function codewords(bytes) {
  const bits = [];
  const append = (value, length) => {
    for (let i = length - 1; i >= 0; i--) bits.push((value >>> i) & 1);
  };
  append(4, 4);
  append(bytes.length, 8);
  bytes.forEach(byte => append(byte, 8));
  append(0, Math.min(4, DATA_WORDS * 8 - bits.length));
  while (bits.length % 8) bits.push(0);
  const words = [];
  for (let i = 0; i < bits.length; i += 8) {
    words.push(bits.slice(i, i + 8).reduce((sum, bit) => sum * 2 + bit, 0));
  }
  for (let i = 0; words.length < DATA_WORDS; i++) words.push(i % 2 ? 0x11 : 0xec);
  let generator = [1];
  for (let i = 0, root = 1; i < PARITY_WORDS; i++, root = multiply(root, 2)) {
    const grown = Array(generator.length + 1).fill(0);
    for (const [j, coefficient] of generator.entries()) {
      grown[j] ^= coefficient;
      grown[j + 1] ^= multiply(coefficient, root);
    }
    generator = grown;
  }
  const remainder = [...words, ...Array(PARITY_WORDS).fill(0)];
  for (let i = 0; i < DATA_WORDS; i++) {
    const head = remainder[i];
    for (const [j, coefficient] of generator.entries()) remainder[i + j] ^= multiply(head, coefficient);
  }
  return words.concat(remainder.slice(DATA_WORDS));
}

function modules(bytes) {
  const code = codewords(bytes);
  const map = Array.from({length: SIZE}, () => Array(SIZE).fill(null));
  const set = (x, y, color) => {
    if (x >= 0 && x < SIZE && y >= 0 && y < SIZE) map[y][x] = Number(color);
  };
  for (const [x, y] of [[3, 3], [SIZE - 4, 3], [3, SIZE - 4]]) {
    for (let dy = -4; dy <= 4; dy++) {
      for (let dx = -4; dx <= 4; dx++) {
        const d = Math.max(Math.abs(dx), Math.abs(dy));
        set(x + dx, y + dy, d !== 2 && d !== 4);
      }
    }
  }
  for (let i = 8; i < SIZE - 8; i++) {
    set(i, 6, i % 2 === 0);
    set(6, i, i % 2 === 0);
  }
  for (let dy = -2; dy <= 2; dy++) {
    for (let dx = -2; dx <= 2; dx++) {
      set(18 + dx, 18 + dy, Math.max(Math.abs(dx), Math.abs(dy)) !== 1);
    }
  }
  const bit = i => (FORMAT >>> i) & 1;
  for (let i = 0; i < 6; i++) set(8, i, bit(i));
  set(8, 7, bit(6));
  set(8, 8, bit(7));
  set(7, 8, bit(8));
  for (let i = 9; i < 15; i++) set(14 - i, 8, bit(i));
  for (let i = 0; i < 8; i++) set(SIZE - 1 - i, 8, bit(i));
  for (let i = 8; i < 15; i++) set(8, SIZE - 15 + i, bit(i));
  set(8, SIZE - 8, 1);

  let cursor = 0, upward = true;
  for (let right = SIZE - 1; right > 0; right -= 2) {
    if (right === 6) right--;
    for (let i = 0; i < SIZE; i++) {
      const y = upward ? SIZE - 1 - i : i;
      for (const x of [right, right - 1]) {
        if (map[y][x] !== null) continue;
        const data = (code[cursor >>> 3] >>> (7 - cursor % 8)) & 1;
        set(x, y, data ^ Number((x + y) % 2 === 0));
        cursor++;
      }
    }
    upward = !upward;
  }
  return map;
}

export function paintQR(canvas, url) {
  const bytes = new TextEncoder().encode(url);
  if (bytes.length > 32) { canvas.hidden = true; return; }
  const unit = 5, margin = 4;
  canvas.width = canvas.height = (SIZE + margin * 2) * unit;
  const ctx = canvas.getContext('2d');
  ctx.fillStyle = '#fff';
  ctx.fillRect(0, 0, canvas.width, canvas.height);
  ctx.fillStyle = '#15101c';
  for (const [y, row] of modules(bytes).entries()) {
    for (const [x, pixel] of row.entries()) {
      if (pixel) ctx.fillRect((x + margin) * unit, (y + margin) * unit, unit, unit);
    }
  }
  canvas.hidden = false;
}

