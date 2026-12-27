import { DatePipe } from '@angular/common';
import { Component, computed, inject, input, resource } from '@angular/core';
import { RouterLink } from '@angular/router';
import { AccueilScroll } from '../../shared/accueil-scroll';
import { ArticlesService, imageUrl } from '../../shared/articles.service';
import { MarkdownPipe } from '../../shared/markdown.pipe';

@Component({
  imports: [RouterLink, DatePipe, MarkdownPipe],
  selector: 'app-blog-post',
  styleUrl: '../blog/blog.scss',
  template: `
    <section class="blog-hero page-hero">
      <a [routerLink]="retour().url" class="carte-lien" (click)="retourne()">{{ retour().label }}</a>
    </section>

    <div class="colonnes seule">
    <section class="posts">
      @if (article(); as a) {
        <article class="post">
          <time class="post-date" [attr.datetime]="a.date">{{ a.date | date: 'd MMMM y' : '' : 'fr' }}</time>
          <h1 class="post-title">{{ a.titre }}</h1>
          @if (a.image) {
            <img class="post-img" [src]="imageUrl(a.image)" [alt]="a.legende ?? a.titre" />
          }
          <div class="prose" [innerHTML]="a.texte | markdown"></div>
        </article>
      } @else if (data.isLoading()) {
        <p class="post-text">chargement…</p>
      } @else {
        <p class="post-text">article introuvable.</p>
      }
      <a class="btn-tous" [routerLink]="retour().url" (click)="retourne()">{{ retour().label }}</a>
    </section>
    </div>
  `,
})
export class BlogPost {
  /** Paramètre de route :id */
  readonly id = input.required<string>();
  /** Paramètre ?depuis=accueil|blog : d'où l'on vient (sinon, de « tous les articles »). */
  readonly depuis = input<string>();

  private readonly service = inject(ArticlesService);
  protected readonly imageUrl = imageUrl;
  protected readonly data = resource({ loader: () => this.service.list() });
  protected readonly retour = computed(() => {
    switch (this.depuis()) {
      case 'accueil':
        return { url: '/', label: "← retour à l'accueil" };
      case 'blog':
        return { url: '/blog', label: '← retour au blog' };
      default:
        return { url: '/blog/tous', label: '← tous les articles' };
    }
  });
  private readonly scroll = inject(AccueilScroll);
  protected retourne() {
    if (this.depuis() === 'accueil') this.scroll.demanderRestauration();
  }

  protected readonly article = computed(() => this.data.value()?.find((a) => a.id === this.id()));
}
