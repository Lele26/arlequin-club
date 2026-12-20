import { DatePipe, registerLocaleData } from '@angular/common';
import localeFr from '@angular/common/locales/fr';
import { Component, computed, inject, resource } from '@angular/core';
import { RouterLink } from '@angular/router';
import { ArticlesService, imageUrl } from '../../shared/articles.service';
import { extrait, premiereImage } from '../../shared/extrait';
import { MarkdownPipe } from '../../shared/markdown.pipe';

registerLocaleData(localeFr);

/** Nombre d'anciens articles montrés dans la colonne de droite. */
const MAX_PRECEDENTS = 4;

@Component({
  imports: [RouterLink, DatePipe, MarkdownPipe],
  selector: 'app-blog',
  styleUrl: './blog.scss',
  templateUrl: './blog.html',
})
export class Blog {
  private readonly service = inject(ArticlesService);
  protected readonly imageUrl = imageUrl;
  protected readonly extrait = extrait;
  protected readonly vignette = (a: { image?: string; texte: string }) => premiereImage(a, imageUrl);

  private readonly data = resource({ loader: () => this.service.list() });
  protected readonly erreur = computed(() => this.data.status() === 'error');
  protected readonly chargement = computed(() => this.data.isLoading());

  /** Le serveur renvoie les articles du plus récent au plus ancien. */
  protected readonly une = computed(() => this.data.value()?.[0]);
  protected readonly anciens = computed(() => this.data.value()?.slice(1, 1 + MAX_PRECEDENTS) ?? []);
}
