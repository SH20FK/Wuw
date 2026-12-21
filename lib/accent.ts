function hslToRgb(h: number, s: number, l: number): [number, number, number] {
  const sn = s / 100;
  const ln = l / 100;
  const c = (1 - Math.abs(2 * ln - 1)) * sn;
  const x = c * (1 - Math.abs(((h / 60) % 2) - 1));
  const m = ln - c / 2;
  let r = 0, g = 0, b = 0;
  if (h < 60) [r, g, b] = [c, x, 0];
  else if (h < 120) [r, g, b] = [x, c, 0];
  else if (h < 180) [r, g, b] = [0, c, x];
  else if (h < 240) [r, g, b] = [0, x, c];
  else if (h < 300) [r, g, b] = [x, 0, c];
  else [r, g, b] = [c, 0, x];
  return [Math.round((r + m) * 255), Math.round((g + m) * 255), Math.round((b + m) * 255)];
}

export function accentVars(color: string) {
  let r = 217;
  let g = 119;
  let b = 87;

  if (color.startsWith('rgb')) {
    const parts = color.match(/\d+/g);
    if (parts && parts.length >= 3) {
      r = parseInt(parts[0], 10);
      g = parseInt(parts[1], 10);
      b = parseInt(parts[2], 10);
    }
  } else if (color.startsWith('hsl')) {
    const parts = color.match(/[\d.]+/g);
    if (parts && parts.length >= 3) {
      [r, g, b] = hslToRgb(
        ((parseFloat(parts[0]) % 360) + 360) % 360,
        parseFloat(parts[1]),
        parseFloat(parts[2])
      );
    }
  } else if (color.startsWith('#')) {
    const hex = color.replace('#', '');
    if (hex.length === 6) {
      r = parseInt(hex.substring(0, 2), 16);
      g = parseInt(hex.substring(2, 4), 16);
      b = parseInt(hex.substring(4, 6), 16);
    }
  }

  const sr = Math.floor(r * 0.75);
  const sg = Math.floor(g * 0.65);
  const sb = Math.floor(b * 0.55);

  return {
    accent: color,
    rgb: `${r} ${g} ${b}`,
    glow: `rgba(${r}, ${g}, ${b}, 0.08)`,
    sub: `rgb(${sr}, ${sg}, ${sb})`,
    subRgb: `${sr} ${sg} ${sb}`,
  };
}

export function applyAccent(color: string) {
  if (typeof document === 'undefined') return;
  const { accent, rgb, glow, sub, subRgb } = accentVars(color);
  const style = document.documentElement.style;
  style.setProperty('--color-accent', accent);
  style.setProperty('--accent-rgb', rgb);
  style.setProperty('--color-accent-glow', glow);
  style.setProperty('--color-accent-sub', sub);
  style.setProperty('--accent-sub-rgb', subRgb);
}

export function accentRgba(color: string, alpha: number) {
  const { rgb } = accentVars(color);
  return `rgba(${rgb.split(' ').join(', ')}, ${alpha})`;
}