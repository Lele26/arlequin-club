type Rgb = [number, number, number];

/** Lightest of the dark backgrounds of the site (`--gris2`). */
const PAGE_BACKGROUND = '#1F1F1F';
/** WCAG AA minimum for normal text. */
export const MIN_CONTRAST = 4.5;
/** Margin above the minimum, for coloured text shown slightly transparent (`.prose`). */
const TEXT_CONTRAST = 5.5;

const parse = (hex: string): Rgb => [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16)) as Rgb;
const format = (rgb: Rgb): string =>
  '#' + rgb.map((x) => Math.round(x).toString(16).padStart(2, '0')).join('');

function luminance(hex: string): number {
  const [r, g, b] = parse(hex).map((value) => {
    const x = value / 255;
    return x <= 0.04045 ? x / 12.92 : ((x + 0.055) / 1.055) ** 2.4;
  });
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}

/** WCAG contrast ratio between two `#rrggbb` colours. */
export function contrast(a: string, b: string): number {
  const [dark, light] = [luminance(a), luminance(b)].sort((x, y) => x - y);
  return (light + 0.05) / (dark + 0.05);
}

/** Black or white, whichever reads best on this background. */
export function textOn(background: string): string {
  return contrast('#000000', background) >= contrast('#ffffff', background) ? '#000000' : '#ffffff';
}

/** This colour, lightened just enough to be readable as small text on the dark pages. */
export function textFrom(hex: string): string {
  let result = hex;
  for (let mix = 0.05; contrast(result, PAGE_BACKGROUND) < TEXT_CONTRAST; mix += 0.05) {
    result = format(parse(hex).map((x) => x + (255 - x) * mix) as Rgb);
  }
  return result;
}
