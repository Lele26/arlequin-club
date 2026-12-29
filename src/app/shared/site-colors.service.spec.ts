import { TestBed } from '@angular/core/testing';
import { contrast, MIN_CONTRAST } from './contrast';
import { PALETTE } from './palette';
import { SiteColors } from './site-colors.service';

describe('SiteColors', () => {
  const cssValue = (name: string) => document.documentElement.style.getPropertyValue(`--${name}`);
  afterEach(() => document.documentElement.removeAttribute('style'));

  it('updates the CSS variable along with the colour', () => {
    const colors = TestBed.inject(SiteColors);
    colors.set('rouge', '#123456');
    expect(colors.current().rouge).toBe('#123456');
    expect(cssValue('rouge')).toBe('#123456');
  });

  it('keeps the text readable whatever the colour', () => {
    const colors = TestBed.inject(SiteColors);
    for (const { hex } of PALETTE) {
      colors.set('jaune', hex);
      expect(contrast(cssValue('on-jaune'), hex)).toBeGreaterThanOrEqual(MIN_CONTRAST);
      expect(contrast(cssValue('text-jaune'), '#1F1F1F')).toBeGreaterThanOrEqual(MIN_CONTRAST);
    }
  });

  it('never gives green to the panels', () => {
    const colors = TestBed.inject(SiteColors);
    const green = colors.current().vert;
    for (let i = 0; i < 100; i++) {
      colors.shuffle((['rouge', 'bleu', 'jaune'] as const)[i % 3]);
      const { rouge, bleu, jaune, vert } = colors.current();
      expect(vert).toBe(green);
      expect([rouge, bleu, jaune]).not.toContain(green);
    }
  });

  it('swaps a colour with another one and keeps the four colours', () => {
    const colors = TestBed.inject(SiteColors);
    const before = colors.current();
    colors.shuffle('jaune');
    const after = colors.current();
    expect(after.jaune).not.toBe(before.jaune);
    expect(Object.values(after).sort()).toEqual(Object.values(before).sort());
    expect(cssValue('jaune')).toBe(after.jaune);
  });
});
