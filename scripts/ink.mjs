// Colours, repeatable randomness and text shapes shared by every picture.
import { readFileSync } from 'node:fs';

export const PAPER = '#f4ecdc';
export const INK = '#111';
export const RED = '#c8102e';
export const SUN = '#d7192f';
export const MUTED = '#a89f91';

// A fixed seed keeps the painting identical from one day to the next.
let seed = 7;
export const random = (min, max) => {
  seed = (seed * 16807) % 2147483647;
  return min + ((max - min) * seed) / 2147483647;
};
export const n = (value) => +value.toFixed(1);

// Text is drawn as shapes, so it looks the same on every device.
const glyphs = JSON.parse(readFileSync(new URL('./glyphs.json', import.meta.url), 'utf8'));
export const textWidth = (font, size, value) =>
  [...value].reduce((sum, char) => sum + glyphs[font][char][0], 0) * (size / 100);

export function text(font, size, x, y, value, fill, anchor = 'start') {
  const shift = { start: 0, middle: 0.5, end: 1 }[anchor];
  let pen = 0;
  const shapes = [...value].map((char) => {
    const [advance, path] = glyphs[font][char];
    const shape = path ? `<path transform="translate(${n(pen)})" d="${path}"/>` : '';
    pen += advance;
    return shape;
  });
  const left = x - textWidth(font, size, value) * shift;
  return `<g fill="${fill}" transform="translate(${n(left)} ${y}) scale(${size / 100})">${shapes.join('')}</g>`;
}

