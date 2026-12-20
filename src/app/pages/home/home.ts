import { afterNextRender, Component, ElementRef, viewChild } from '@angular/core';
import { NgOptimizedImage } from '@angular/common';
import { RouterLink } from '@angular/router';
import { CarPanels } from '../../shared/car-panels/car-panels';

@Component({
  selector: 'app-home',
  imports: [RouterLink, CarPanels, NgOptimizedImage],
  templateUrl: './home.html',
  styleUrl: './home.scss',
})
export class Home {
  /** Raids à faire ou en cours (Clio Tour). À mettre à jour au fil des raids. */
  raidsActifs = 1;

  private heroVideo = viewChild<ElementRef<HTMLVideoElement>>('heroVideo');

  constructor() {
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
