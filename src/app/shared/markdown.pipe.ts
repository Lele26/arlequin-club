import { Pipe, PipeTransform } from '@angular/core';
import { Marked } from 'marked';

export const TAILLES = ['petite', 'moyenne', 'grande', 'pleine'] as const;
export const ALIGNEMENTS = ['gauche', 'centre', 'droite'] as const;

/**
 * Taille et alignement d'une photo se règlent dans son adresse : `![légende](photo.jpg#petite-gauche)`.
 * Tailles : petite, moyenne, grande, pleine (défaut). Alignements : gauche, centre, droite.
 */
const marked = new Marked({
  gfm: true,
  breaks: true,
  renderer: {
    image({ href, title, text }) {
      const [url, reglage = ''] = href.split('#');
      const mots = reglage.split('-');
      const taille = TAILLES.find(t => mots.includes(t)) ?? 'pleine';
      const align = ALIGNEMENTS.find(a => mots.includes(a)) ?? 'centre';
      const esc = (s: string) => s.replace(/&/g, '&amp;').replace(/"/g, '&quot;').replace(/</g, '&lt;');
      return `<img src="${esc(url)}" alt="${esc(text)}"${title ? ` title="${esc(title)}"` : ''} class="img-${taille} img-${align}">`;
    },
  },
});

/**
 * Markdown → HTML. Le résultat passe par `[innerHTML]`, donc par l'assainisseur d'Angular
 * (scripts, gestionnaires d'évènements et URL dangereuses sont retirés).
 */
@Pipe({ name: 'markdown' })
export class MarkdownPipe implements PipeTransform {
  transform(texte: string | null | undefined): string {
    return marked.parse(texte ?? '', { async: false }) as string;
  }
}
