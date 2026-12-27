import { DatePipe } from '@angular/common';
import { Component, computed, inject, input, resource } from '@angular/core';
import { RouterLink } from '@angular/router';
import { AccueilScroll } from '../../shared/accueil-scroll';
import { ArticlesService, imageUrl } from '../../shared/articles.service';
import { extrait, premiereImage } from '../../shared/extrait';

@Component({
  imports: [RouterLink, DatePipe],
  selector: 'app-blog-archives',
  styleUrl: '../blog/blog.scss',
  template: `
    <section class="blog-hero page-hero">
      <a [routerLink]="retour().url" class="carte-lien" (click)="retourne()">{{ retour().label }}</a>
      <h1 class="page-title"><span class="line-rouge">tous les</span>
        <span class="line-jaune">articles.</span></h1>
    </section>

    <section class="liste-tous">
      @if (articles().length) {
        <ul class="cartes">
          @for (a of articles(); track a.id) {
            <li class="carte">
              @if (vignette(a); as src) {
                <img class="carte-img" [src]="src" alt="" loading="lazy" />
              }
              <div class="carte-corps">
                <time class="post-date" [attr.datetime]="a.date">{{ a.date | date: 'd MMMM y' : '' : 'fr' }}</time>
                <h2 class="carte-titre">{{ a.titre }}</h2>
                <p class="carte-extrait">{{ extrait(a.texte) }}</p>
                <a class="carte-lien" [routerLink]="['/blog', a.id]">lire la suite →</a>
              </div>
            </li>
          }
        </ul>
      } @else if (data.isLoading()) {
        <p class="post-text">chargement…</p>
      } @else if (data.status() === 'error') {
        <p class="post-text">impossible de charger les articles pour l'instant.</p>
      } @else {
        <p class="post-text">aucun article pour l'instant.</p>
      }
      <a class="btn-tous" [routerLink]="retour().url" (click)="retourne()">{{ retour().label }}</a>
    </section>
  `,
})
export class BlogArchives {
  /** ?depuis=accueil : on arrive depuis l'accueil, le retour y ramène (sinon, au blog). */
  readonly depuis = input<string>();
  protected readonly retour = computed(() =>
    this.depuis() === 'accueil'
      ? { url: '/', label: "← retour à l'accueil" }
      : { url: '/blog', label: '← retour au blog' },
  );

  private readonly scroll = inject(AccueilScroll);
  protected retourne() {
    if (this.depuis() === 'accueil') this.scroll.demanderRestauration();
  }

  private readonly service = inject(ArticlesService);
  protected readonly extrait = extrait;
  protected readonly vignette = (a: { image?: string; texte: string }) => premiereImage(a, imageUrl);
  protected readonly data = resource({ loader: () => this.service.list() });
  protected readonly articles = computed(() => this.data.value() ?? []);
}
