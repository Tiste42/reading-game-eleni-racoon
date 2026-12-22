/**
 * Builds the "held" letter sounds used while a finger slides across a word.
 *
 *   node scripts/build-stretch-audio.mjs
 *
 * Input:  public/audio/phonemes/*.mp3  (the approved human recordings, read only)
 * Output: public/audio/stretch/*.mp3   (the same voice, silence removed)
 *         src/content/phonemeTiming.ts (where the voice sits in each original)
 *
 * Sounds that can be held (s, m, a ...) are time-stretched so they last while the
 * finger travels. Stop sounds (t, p, b ...) are only trimmed: stretching a stop
 * would teach an extra vowel. Nothing is synthesised.
 */
import { execFileSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';

const SRC = path.join('public', 'audio', 'phonemes');
const OUT = path.join('public', 'audio', 'stretch');
const RATE = 22050;
const FRAME = Math.round(RATE * 0.01);

const VOWELS = new Set(['a', 'e', 'i', 'o', 'u']);
const HELD = new Set([...VOWELS, 's', 'm', 'n', 'f', 'l', 'r', 'v', 'z', 'sh', 'th', 'th-voiced']);

function levels(file) {
  // The recordings start with a ~100 Hz microphone bump; filter it out before
  // looking for the voice.
  const raw = execFileSync('ffmpeg', [
    '-v', 'error', '-i', file, '-af', 'highpass=f=190,highpass=f=190,highpass=f=190',
    '-f', 's16le', '-ac', '1', '-ar', String(RATE), '-',
  ], { maxBuffer: 1e8 });
  const frames = [];
  for (let i = 0; i + FRAME <= raw.length / 2; i += FRAME) {
    let sum = 0;
    for (let j = 0; j < FRAME; j += 1) {
      const v = raw.readInt16LE((i + j) * 2) / 32768;
      sum += v * v;
    }
    frames.push(10 * Math.log10(sum / FRAME + 1e-10));
  }
  return frames;
}

/** The loud region around the peak, tolerating brief dips inside a sound. */
function voicedRegion(frames, drop) {
  const peak = frames.indexOf(Math.max(...frames));
  const floor = frames[peak] - drop;
  const walk = (step) => {
    let edge = peak;
    let quiet = 0;
    for (let i = peak; i >= 0 && i < frames.length; i += step) {
      if (frames[i] >= floor) { edge = i; quiet = 0; } else if ((quiet += 1) > 5) break;
    }
    return edge;
  };
  return { start: walk(-1) * 0.01, end: (walk(1) + 1) * 0.01 };
}

const FULL = 44100;

function readVoice(file, start, length) {
  const raw = execFileSync('ffmpeg', [
    '-v', 'error', '-i', file,
    '-af', `highpass=f=90,atrim=start=${start.toFixed(3)}:duration=${length.toFixed(3)}`,
    '-f', 'f32le', '-ac', '1', '-ar', String(FULL), '-',
  ], { maxBuffer: 1e8 });
  return new Float32Array(raw.buffer.slice(raw.byteOffset, raw.byteOffset + raw.byteLength));
}

/**
 * WSOLA: walk slowly through the recording, and splice each new window where its
 * waveform best continues the previous one, so pitch and mouth shape are kept.
 */
function stretch(input, seconds) {
  const size = Math.min(Math.round(FULL * 0.034), Math.floor(input.length / 2.2)) & ~1;
  const hop = size / 2;
  const total = Math.round(seconds * FULL);
  const search = Math.min(Math.round(FULL * 0.009), Math.floor((input.length - size) / 3));
  const window = Float32Array.from({ length: size }, (_, i) => 0.5 - 0.5 * Math.cos((2 * Math.PI * i) / size));
  const output = new Float32Array(total + size);
  const lastStart = input.length - size;
  const frames = Math.ceil(total / hop);
  let previous = 0;
  for (let k = 0; k < frames; k += 1) {
    // Ping-pong between the ends when the sound is very short, which avoids an
    // audible restart; long sounds simply play through once, slowly.
    const nominal = Math.round((k / Math.max(1, frames - 1)) * lastStart);
    let best = Math.min(Math.max(nominal, 0), lastStart);
    if (k > 0) {
      const target = Math.min(previous + hop, input.length - hop);
      let score = -Infinity;
      for (let at = Math.max(0, nominal - search); at <= Math.min(lastStart, nominal + search); at += 1) {
        let dot = 0; let energy = 1e-9;
        for (let i = 0; i < hop; i += 2) {
          dot += input[at + i] * input[target + i];
          energy += input[at + i] * input[at + i];
        }
        const value = dot / Math.sqrt(energy);
        if (value > score) { score = value; best = at; }
      }
    }
    for (let i = 0; i < size; i += 1) output[k * hop + i] += input[best + i] * window[i];
    previous = best;
  }
  return output.slice(0, total);
}

/** Even out slow level changes so a held sound does not fade under the finger. */
function level(samples, amount) {
  const block = Math.round(FULL * 0.04);
  const loud = [];
  for (let i = 0; i < samples.length; i += block) {
    let sum = 0; let n = 0;
    for (let j = i; j < Math.min(samples.length, i + block); j += 1) { sum += samples[j] ** 2; n += 1; }
    loud.push(Math.sqrt(sum / n) + 1e-6);
  }
  const mean = loud.reduce((x, y) => x + y, 0) / loud.length;
  return samples.map((v, i) => {
    const at = i / block - 0.5;
    const left = Math.max(0, Math.min(loud.length - 1, Math.floor(at)));
    const right = Math.min(loud.length - 1, left + 1);
    const local = loud[left] + (loud[right] - loud[left]) * Math.max(0, Math.min(1, at - left));
    return v * Math.min(3, Math.pow(mean / local, amount));
  });
}

function fade(samples, inSeconds, outSeconds) {
  const a = Math.round(inSeconds * FULL); const b = Math.round(outSeconds * FULL);
  for (let i = 0; i < a && i < samples.length; i += 1) samples[i] *= i / a;
  for (let i = 0; i < b && i < samples.length; i += 1) samples[samples.length - 1 - i] *= i / b;
  return samples;
}

fs.mkdirSync(OUT, { recursive: true });
const timing = {};
for (const file of fs.readdirSync(SRC).filter((name) => name.endsWith('.mp3')).sort()) {
  const id = path.basename(file, '.mp3');
  const source = path.join(SRC, file);
  const frames = levels(source);
  const wide = voicedRegion(frames, 24);
  timing[id] = [Math.max(0, wide.start - 0.03), wide.end + 0.12].map((v) => Math.round(v * 1000) / 1000);

  const held = HELD.has(id);
  const core = held ? voicedRegion(frames, VOWELS.has(id) ? 9 : 11) : wide;
  const start = Math.max(0, core.start - (held ? 0 : 0.012));
  const length = Math.max(0.06, core.end - start);
  let voice = readVoice(source, start, length);
  if (held) voice = level(stretch(voice, 1.05), 0.8);
  fade(voice, held ? 0.03 : 0.004, held ? 0.16 : 0.05);

  let sum = 0; let peak = 0;
  for (const v of voice) { sum += v * v; peak = Math.max(peak, Math.abs(v)); }
  const rms = Math.sqrt(sum / voice.length);
  // Match loudness across sounds, but never clip.
  const gain = Math.min((held ? 0.16 : 0.2) / rms, 0.9 / peak);
  const scaled = Float32Array.from(voice, (v) => v * gain);
  execFileSync('ffmpeg', ['-y', '-v', 'error', '-f', 'f32le', '-ac', '1', '-ar', String(FULL), '-i', '-', '-b:a', '96k', path.join(OUT, file)], { input: Buffer.from(scaled.buffer) });
  console.log(id.padEnd(10), `voice ${wide.start.toFixed(2)}-${wide.end.toFixed(2)}s`, `core ${length.toFixed(2)}s`, held ? 'held ' : 'burst', `${(voice.length / FULL).toFixed(2)}s`, `gain ${gain.toFixed(2)}`);
}

fs.writeFileSync(path.join('src', 'content', 'phonemeTiming.ts'), `// Generated by scripts/build-stretch-audio.mjs. Do not edit by hand.
/** Where the voice starts and ends (seconds) inside each original recording. */
export const PHONEME_WINDOW: Record<string, readonly [number, number]> = {
${Object.entries(timing).map(([id, [a, b]]) => `  '${id}': [${a}, ${b}],`).join('\n')}
};

/** Sounds that can be held without adding an extra vowel. */
export const HELD_PHONEMES: ReadonlySet<string> = new Set(${`[${[...HELD].map((id) => `'${id}'`).join(', ')}]`});
`);
