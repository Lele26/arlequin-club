import { registerLocaleData } from '@angular/common';
import localeFr from '@angular/common/locales/fr';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { ArticlesService } from '../../shared/articles.service';
import { Blog } from './blog';

registerLocaleData(localeFr);

describe('Blog', () => {
  let fixture: ComponentFixture<Blog>;

  const articles = [
    { id: 'b', date: '2026-06-01', titre: 'Récent', texte: 'Un **gras**.\n\nDeux.' },
    { id: 'a', date: '2026-01-02', titre: 'Ancien', texte: 'Texte.' },
  ];

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [Blog],
      providers: [provideRouter([]), { provide: ArticlesService, useValue: { list: async () => articles } }],
    }).compileComponents();
    fixture = TestBed.createComponent(Blog);
    await fixture.whenStable();
    fixture.detectChanges();
  });

  it('met le plus récent à la une et les autres en cartes', () => {
    const el = fixture.nativeElement as HTMLElement;
    expect(el.querySelectorAll('.post').length).toBe(1);
    expect(el.querySelectorAll('.post')[0].querySelectorAll('.prose p').length).toBe(2);
    expect(el.querySelectorAll('.carte').length).toBe(1);
    expect(el.querySelector('.prose strong')?.textContent).toBe('gras');
  });
});
