import { afterNextRender, Component, computed, effect, ElementRef, inject, resource, viewChild } from '@angular/core';
import { DatePipe, NgOptimizedImage } from '@angular/common';
import { RouterLink } from '@angular/router';
import { AccueilScroll } from '../../shared/accueil-scroll';
import { ArticlesService, imageUrl } from '../../shared/articles.service';
import { CarPanels } from '../../shared/car-panels/car-panels';
import { extrait, premiereImage } from '../../shared/extrait';

@Component({
  selector: 'app-home',
  imports: [RouterLink, CarPanels, NgOptimizedImage, DatePipe],
  templateUrl: './home.html',
  styleUrl: './home.scss',
})
export class Home {
  /** Raids à faire ou en cours (Clio Tour). À mettre à jour au fil des raids. */
  raidsActifs = 1;

  /** Les 3 derniers articles du blog (le plus récent en premier) ; vide si le service est indisponible. */
  private readonly articlesService = inject(ArticlesService);
  private readonly articlesData = resource({ loader: () => this.articlesService.list() });
  protected readonly derniers = computed(() => (this.articlesData.hasValue() ? this.articlesData.value().slice(0, 3) : []));
  protected readonly extrait = extrait;
  protected readonly vignette = (a: { image?: string; texte: string }) => premiereImage(a, imageUrl);

  protected readonly scroll = inject(AccueilScroll);
  private positionARestaurer = this.scroll.consommer();

  private heroVideo = viewChild<ElementRef<HTMLVideoElement>>('heroVideo');

  constructor() {
    // Retour depuis un article : on attend que les articles soient chargés (la page prend alors sa hauteur définitive)
    effect(() => {
      if (this.positionARestaurer === null || this.articlesData.isLoading()) return;
      const y = this.positionARestaurer;
      this.positionARestaurer = null;
      setTimeout(() => window.scrollTo({ top: y, behavior: 'instant' }), 50);
    });

    // L'attribut `muted` posé par Angular après coup n'est pas pris en compte par les navigateurs :
    // sans muet réel, l'autoplay est bloqué après un rechargement (F5). On force donc muet + lecture.
    afterNextRender(() => {
      const video = this.heroVideo()?.nativeElement;
      if (!video) return;
      video.muted = true;
      try {
        video.play()?.catch(() => { /* lecture refusée : la vidéo reste sur son image d'aperçu */ });
      } catch { /* environnement sans lecteur vidéo (tests) */ }
    });
  }
}
