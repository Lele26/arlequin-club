import { registerLocaleData } from '@angular/common';
import localeFr from '@angular/common/locales/fr';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { ArticlesService } from '../../shared/articles.service';
import { Home } from './home';

registerLocaleData(localeFr);

describe('Home', () => {
  let component: Home;
  let fixture: ComponentFixture<Home>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [Home],
      providers: [
        provideRouter([]),
        { provide: ArticlesService, useValue: { list: async () => [{ id: 'a', date: '2026-01-02', titre: 'Bonjour', texte: 'Un texte.' }] } },
      ],
    }).compileComponents();

    fixture = TestBed.createComponent(Home);
    component = fixture.componentInstance;
    await fixture.whenStable();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });

  it("affiche le dernier article du blog avec un lien vers tous les articles", async () => {
    fixture.detectChanges();
    await fixture.whenStable();
    fixture.detectChanges();
    const el = fixture.nativeElement as HTMLElement;
    expect(el.querySelectorAll('.blog-carte').length).toBe(1);
    expect(el.querySelector('#blog a[href="/blog/tous?depuis=accueil"]')).toBeTruthy();
  });
});
