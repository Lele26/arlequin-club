import { Component, computed, effect, inject, resource } from '@angular/core';
import { DatePipe, NgOptimizedImage } from '@angular/common';
import { RouterLink } from '@angular/router';
import { AccueilScroll } from '../../shared/accueil-scroll';
import { ArticlesService, imageUrl } from '../../shared/articles.service';
import { Clio3d } from '../../shared/clio-3d/clio-3d';
import { extrait, premiereImage } from '../../shared/extrait';

@Component({
  selector: 'app-home',
  imports: [RouterLink, Clio3d, NgOptimizedImage, DatePipe],
  templateUrl: './home.html',
  styleUrl: './home.scss',
})
export class Home {
  /** Raids à faire ou en cours. À mettre à jour au fil des raids. */
  raidsActifs = 1;

  /** Les 3 derniers articles du blog (le plus récent en premier) ; vide si le service est indisponible. */
  private readonly articlesService = inject(ArticlesService);
  private readonly articlesData = resource({ loader: () => this.articlesService.list() });
  protected readonly derniers = computed(() => (this.articlesData.hasValue() ? this.articlesData.value().slice(0, 3) : []));
  protected readonly extrait = extrait;
  protected readonly vignette = (a: { image?: string; texte: string }) => premiereImage(a, imageUrl);

  protected readonly scroll = inject(AccueilScroll);
  private positionARestaurer = this.scroll.consommer();

  constructor() {
    // Retour depuis un article : on attend que les articles soient chargés (la page prend alors sa hauteur définitive)
    effect(() => {
      if (this.positionARestaurer === null || this.articlesData.isLoading()) return;
      const y = this.positionARestaurer;
      this.positionARestaurer = null;
      setTimeout(() => window.scrollTo({ top: y, behavior: 'instant' }), 50);
    });
  }
}
