import { ComponentFixture, TestBed } from '@angular/core/testing';
import { Clio3d } from './clio-3d';
import { COLOR_SETS, FIXED_PAINT, PAINTS, PANELS } from './clio-colors';

describe('Clio3d', () => {
  let fixture: ComponentFixture<Clio3d>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({ imports: [Clio3d] }).compileComponents();
    fixture = TestBed.createComponent(Clio3d);
    await fixture.whenStable();
  });

  it('shows a described still picture while the 3D view is not available', () => {
    const el = fixture.nativeElement as HTMLElement;
    expect(el.querySelector('img')?.getAttribute('alt')).toContain('Clio');
    expect(el.querySelector('canvas')?.getAttribute('aria-hidden')).toBe('true');
  });
});

describe('Clio colours', () => {
  it('paints every panel of every set with a known paint', () => {
    for (const set of Object.values(COLOR_SETS)) {
      expect(Object.keys(set.colors).sort()).toEqual([...PANELS].sort());
      for (const code of Object.values(set.colors)) expect(PAINTS[code]).toBeDefined();
    }
  });

  it('keeps the roof and rear wings in Vert Anglais', () => {
    expect(PAINTS[FIXED_PAINT].name).toBe('Vert Anglais');
  });
});
