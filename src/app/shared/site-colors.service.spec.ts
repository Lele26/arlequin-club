import { TestBed } from '@angular/core/testing';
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
