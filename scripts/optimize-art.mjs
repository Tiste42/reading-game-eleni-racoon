/**
 * Builds the light, cut-out art the game actually serves.
 *
 *   node scripts/optimize-art.mjs
 *
 * Source art (public/images/generated) is large, opaque PNG. For each picture we
 * remove the plain backdrop that touches the image edge, add a die-cut sticker
 * outline, and write a small WebP to public/images/art. Source files are never
 * modified, so this can be re-run whenever new art is added.
 */
import fs from 'node:fs';
import path from 'node:path';
import sharp from 'sharp';

const SRC = path.join(process.cwd(), 'public', 'images', 'generated');
const OUT = path.join(process.cwd(), 'public', 'images', 'art');

/** True for the near-white or pale-grey checkerboard pixels used as backdrops. */
function isBackdrop(r, g, b, a, floor) {
  if (a < 24) return true;
  const max = Math.max(r, g, b);
  const min = Math.min(r, g, b);
  return min >= floor && max - min <= 14;
}

/** Flood fill inwards from every edge; returns 1 for backdrop, 0 for subject. */
function backdropMask(data, width, height, floor) {
  const mask = new Uint8Array(width * height);
  const stack = [];
  const visit = (x, y) => {
    const i = y * width + x;
    if (mask[i]) return;
    const p = i * 4;
    if (!isBackdrop(data[p], data[p + 1], data[p + 2], data[p + 3], floor)) return;
    mask[i] = 1;
    stack.push(i);
  };
  for (let x = 0; x < width; x += 1) { visit(x, 0); visit(x, height - 1); }
  for (let y = 0; y < height; y += 1) { visit(0, y); visit(width - 1, y); }
  while (stack.length) {
    const i = stack.pop();
    const x = i % width;
    const y = (i / width) | 0;
    if (x > 0) visit(x - 1, y);
    if (x < width - 1) visit(x + 1, y);
    if (y > 0) visit(x, y - 1);
    if (y < height - 1) visit(x, y + 1);
  }
  return mask;
}

async function cutOut(file, { size, outline, floor = 236, work = 768 }) {
  const { data, info } = await sharp(file)
    .resize(work, work, { fit: 'contain', background: { r: 255, g: 255, b: 255, alpha: 0 } })
    .ensureAlpha()
    .raw()
    .toBuffer({ resolveWithObject: true });
  const { width, height } = info;
  const mask = backdropMask(data, width, height, floor);

  const subject = Buffer.alloc(width * height);
  for (let i = 0; i < mask.length; i += 1) subject[i] = mask[i] ? 0 : Math.max(data[i * 4 + 3], 0);

  // Feather by a hair so the cut edge is smooth rather than stair-stepped.
  const soft = await sharp(subject, { raw: { width, height, channels: 1 } })
    .blur(1.1).toColourspace('b-w').raw().toBuffer();
  const rgba = Buffer.from(data);
  for (let i = 0; i < soft.length; i += 1) rgba[i * 4 + 3] = Math.min(soft[i], subject[i] ? 255 : soft[i]);
  const art = await sharp(rgba, { raw: { width, height, channels: 4 } }).png().toBuffer();

  const layers = [];
  if (outline > 0) {
    // Dilate = blur then threshold; the second blur anti-aliases the ring.
    const ring = await sharp(subject, { raw: { width, height, channels: 1 } })
      .blur(outline).threshold(26).blur(1.2).toColourspace('b-w').raw().toBuffer();
    const white = Buffer.alloc(width * height * 4, 255);
    for (let i = 0; i < ring.length; i += 1) white[i * 4 + 3] = ring[i];
    layers.push({ input: await sharp(white, { raw: { width, height, channels: 4 } }).png().toBuffer() });
  }
  layers.push({ input: art });

  const composed = await sharp({
    create: { width, height, channels: 4, background: { r: 0, g: 0, b: 0, alpha: 0 } },
  }).composite(layers).png().toBuffer();

  // Trim to the subject so every picture fills its card consistently.
  const trimmed = await sharp(composed).trim({ background: { r: 0, g: 0, b: 0, alpha: 0 }, threshold: 8 }).png().toBuffer();
  return sharp(trimmed)
    .resize(size, size, { fit: 'contain', background: { r: 0, g: 0, b: 0, alpha: 0 } })
    .webp({ quality: 84, alphaQuality: 92 })
    .toBuffer();
}

async function processFolder(folder, options) {
  const from = path.join(SRC, folder);
  const to = path.join(OUT, folder);
  fs.mkdirSync(to, { recursive: true });
  let before = 0;
  let after = 0;
  const files = fs.readdirSync(from).filter((file) => file.endsWith('.png'));
  for (const file of files) {
    const source = path.join(from, file);
    const output = await options.render(source, file);
    fs.writeFileSync(path.join(to, file.replace(/\.png$/, '.webp')), output);
    before += fs.statSync(source).size;
    after += output.length;
  }
  console.log(`${folder}: ${files.length} files, ${(before / 1e6).toFixed(1)} MB -> ${(after / 1e6).toFixed(2)} MB`);
}

// Pictures whose own body is almost white need a stricter backdrop test.
const STRICT = new Set(['goat.png', 'zebra.png', 'milk.png', 'penguin.png', 'egg.png', 'cot.png', 'tap.png', 'rabbit.png', 'moon.png']);

// These two stand on a grey shadow that should go with the backdrop.
const SHADOWED = new Set(['companion-dragon.png', 'companion-camel.png']);

await processFolder('items', {
  render: (file, name) => cutOut(file, { size: 360, outline: 5, floor: STRICT.has(name) ? 249 : 240 }),
});
await processFolder('companions', { render: (file, name) => cutOut(file, { size: 420, outline: 5, floor: SHADOWED.has(name) ? 186 : 226 }) });
await processFolder('eleni', {
  render: (file) => sharp(file)
    .trim({ background: { r: 0, g: 0, b: 0, alpha: 0 }, threshold: 8 })
    .resize(560, 560, { fit: 'contain', position: 'bottom', background: { r: 0, g: 0, b: 0, alpha: 0 } })
    .webp({ quality: 86, alphaQuality: 92 })
    .toBuffer(),
});
await processFolder('shop', { render: (file) => cutOut(file, { size: 300, outline: 5 }) });
await processFolder('backgrounds', {
  render: async (file, name) => {
    let image = sharp(file);
    if (name === 'bg-morocco.png') {
      // The source has white letterbox bars baked in above and below the street.
      const { width, height } = await image.metadata();
      const top = Math.round(height * 0.2);
      image = sharp(await image.extract({ left: 0, top, width, height: Math.round(height * 0.605) }).png().toBuffer());
    }
    return image.resize({ height: 1200, withoutEnlargement: false }).webp({ quality: 80 }).toBuffer();
  },
});
