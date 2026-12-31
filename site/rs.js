// Sharpens the avatar pictures off the main thread, so the contact page never freezes.
// Same Lanczos-3 resampling the page used to do itself.
const C = {};
const L = x => {
  x = Math.abs(x);
  if (x < 1e-6) return 1;
  if (x >= 3) return 0;
  const p = Math.PI * x;
  return 3 * Math.sin(p) * Math.sin(p / 3) / (p * p);
};
onmessage = ({ data: { id, q, k, s, img } }) => {
  if (img) {
    const d = img.data, f = new Float32Array(d.length);
    for (let i = 0; i < d.length; i += 4) {
      const a = d[i + 3] / 255;
      f[i] = d[i] * a; f[i + 1] = d[i + 1] * a; f[i + 2] = d[i + 2] * a; f[i + 3] = d[i + 3];
    }
    C[k] = { f, w: img.width, h: img.height };
  }
  const { f: B, w: S, h: T } = C[k];
  const b = Math.ceil(S * s), m = Math.ceil(T * s), R = Math.max(1, 1 / s);
  const taps = (n, len) => Array.from({ length: len }, (_, i) => {
    const x = (i + 0.5) / s - 0.5, lo = Math.ceil(x - 3 * R), hi = Math.floor(x + 3 * R), t = [];
    let sum = 0;
    for (let j = lo; j <= hi; j++) { const w = L((j - x) / R); t.push([Math.min(n - 1, Math.max(0, j)), w]); sum += w; }
    return t.map(([j, w]) => [j, w / sum]);
  });
  const I = new Float32Array(b * T * 4), O = taps(S, b), U = taps(T, m);
  for (let x = 0; x < b; x++)
    for (const [j, w] of O[x])
      for (let y = 0, src = j * 4, dst = x * 4; y < T; y++, src += S * 4, dst += b * 4) {
        I[dst] += B[src] * w; I[dst + 1] += B[src + 1] * w; I[dst + 2] += B[src + 2] * w; I[dst + 3] += B[src + 3] * w;
      }
  const Y = b * 4, F = new Float32Array(Y), out = new Uint8ClampedArray(b * m * 4);
  for (let y = 0; y < m; y++) {
    F.fill(0);
    for (const [j, w] of U[y]) { const r = j * Y; for (let x = 0; x < Y; x++) F[x] += I[r + x] * w; }
    for (let x = 0, o = y * Y; x < Y; x += 4) {
      const a = Math.min(255, Math.max(0, F[x + 3])), k2 = a > 0.5 ? 255 / a : 0;
      out[o + x] = F[x] * k2; out[o + x + 1] = F[x + 1] * k2; out[o + x + 2] = F[x + 2] * k2; out[o + x + 3] = a;
    }
  }
  postMessage({ id, q, k, b, h: m, buf: out.buffer }, [out.buffer]);
};
