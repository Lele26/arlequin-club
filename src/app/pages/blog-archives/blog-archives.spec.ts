import { registerLocaleData } from '@angular/common';
import localeFr from '@angular/common/locales/fr';
import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { ArticlesService } from '../../shared/articles.service';
import { BlogArchives } from './blog-archives';

describe('BlogArchives', () => {
  it('liste tous les articles avec un lien « lire la suite »', async () => {
    registerLocaleData(localeFr);
    await TestBed.configureTestingModule({
      imports: [BlogArchives],
      providers: [
        provideRouter([]),
        {
          provide: ArticlesService,
          useValue: {
            list: async () => [
              { id: 'b', date: '2026-06-01', titre: 'Récent', texte: 'Un.' },
              { id: 'a', date: '2026-01-02', titre: 'Ancien', texte: 'Deux.' },
            ],
          },
        },
      ],
    }).compileComponents();
    const fixture = TestBed.createComponent(BlogArchives);
    await fixture.whenStable();
    fixture.detectChanges();
    const el = fixture.nativeElement as HTMLElement;
    expect(el.querySelectorAll('.carte').length).toBe(2);
    expect(el.querySelectorAll('.carte-lien').length).toBeGreaterThanOrEqual(2);
  });

  it("le retour mène à l'accueil si on vient de l'accueil", async () => {
    registerLocaleData(localeFr);
    await TestBed.configureTestingModule({
      imports: [BlogArchives],
      providers: [provideRouter([]), { provide: ArticlesService, useValue: { list: async () => [] } }],
    }).compileComponents();
    const fixture = TestBed.createComponent(BlogArchives);
    fixture.componentRef.setInput('depuis', 'accueil');
    await fixture.whenStable();
    fixture.detectChanges();
    expect((fixture.nativeElement as HTMLElement).querySelector('.carte-lien')?.getAttribute('href')).toBe('/');
  });
});
