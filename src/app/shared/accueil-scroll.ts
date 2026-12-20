import { Injectable } from '@angular/core';

const CLE = 'accueil-scroll';
const RETOUR = 'accueil-retour';

/**
 * Mémorise la position de l'accueil quand on le quitte vers un article, et la rend
 * quand on revient par le bouton « retour à l'accueil » (un lien normal remonte sinon en haut).
 */
@Injectable({ providedIn: 'root' })
export class AccueilScroll {
  /** À appeler au clic sur un lien de l'accueil qui quitte la page. */
  memoriser(): void {
    sessionStorage.setItem(CLE, String(Math.round(window.scrollY)));
  }

  /** À appeler au clic sur « retour à l'accueil ». */
  demanderRestauration(): void {
    sessionStorage.setItem(RETOUR, '1');
  }

  /** Position à restaurer (une seule fois), ou null. */
  consommer(): number | null {
    const retour = sessionStorage.getItem(RETOUR);
    const y = Number(sessionStorage.getItem(CLE));
    sessionStorage.removeItem(RETOUR);
    return retour && y > 0 ? y : null;
  }
}
