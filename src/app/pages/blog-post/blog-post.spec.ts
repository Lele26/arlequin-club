import { registerLocaleData } from '@angular/common';
import localeFr from '@angular/common/locales/fr';
import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { ArticlesService } from '../../shared/articles.service';
import { BlogPost } from './blog-post';

registerLocaleData(localeFr);

describe('BlogPost : lien de retour', () => {
  const rendre = async (depuis?: string) => {
    await TestBed.configureTestingModule({
      imports: [BlogPost],
      providers: [
        provideRouter([]),
        { provide: ArticlesService, useValue: { list: async () => [{ id: 'a', date: '2026-01-02', titre: 'Ancien', texte: 'Texte.' }] } },
      ],
    }).compileComponents();
    const fixture = TestBed.createComponent(BlogPost);
    fixture.componentRef.setInput('id', 'a');
    if (depuis) fixture.componentRef.setInput('depuis', depuis);
    await fixture.whenStable();
    fixture.detectChanges();
    return (fixture.nativeElement as HTMLElement).querySelector('.carte-lien') as HTMLAnchorElement;
  };

  it('depuis le blog : retour au blog', async () => {
    const a = await rendre('blog');
    expect(a.getAttribute('href')).toBe('/blog');
    expect(a.textContent).toContain('retour au blog');
  });

  it("depuis l'accueil : retour à l'accueil", async () => {
    const a = await rendre('accueil');
    expect(a.getAttribute('href')).toBe('/');
    expect(a.textContent).toContain("accueil");
  });

  it('sinon : retour à tous les articles', async () => {
    expect((await rendre()).getAttribute('href')).toBe('/blog/tous');
  });
});
