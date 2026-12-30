import { ComponentFixture, TestBed } from '@angular/core/testing';
import { Clio3d } from './clio-3d';
import { panelColors } from './clio-colors';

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

describe('panelColors', () => {
  it('gives each panel its site colour', () => {
    const site = { rouge: '#000001', bleu: '#000002', jaune: '#000003', vert: '#000004' };
    expect(panelColors(site)).toEqual({
      bonnet: site.jaune,
      frontWings: site.bleu,
      frontDoors: site.rouge,
      rearDoors: site.jaune,
      tailgate: site.bleu,
      frontBumper: site.rouge,
      rearBumper: site.rouge,
    });
  });
});
