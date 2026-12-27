import { Component, computed, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { ALIGNEMENTS, MarkdownPipe, TAILLES } from '../../shared/markdown.pipe';
import { Article, ArticlesService, imageUrl } from '../../shared/articles.service';

const today = () => new Date().toISOString().slice(0, 10);

@Component({
  imports: [FormsModule, MarkdownPipe],
  selector: 'app-admin',
  styleUrl: './admin.scss',
  templateUrl: './admin.html',
})
export class Admin {
  private readonly service = inject(ArticlesService);
  protected readonly imageUrl = imageUrl;

  protected readonly connecte = signal(false);
  protected readonly articles = signal<Article[]>([]);
  protected readonly message = signal('');
  protected readonly occupe = signal(false);

  protected motDePasse = '';

  /** Formulaire (id vide = nouvel article). */
  protected readonly form = signal({ id: '', date: today(), titre: '', texte: '', image: '', legende: '' });
  protected readonly edition = computed(() => !!this.form().id);

  constructor() {
    if (this.service.password) void this.entrer(this.service.password);
  }

  protected async entrer(mdp: string) {
    this.occupe.set(true);
    this.message.set('');
    try {
      if (await this.service.login(mdp)) {
        this.connecte.set(true);
        await this.rafraichir();
      } else {
        this.message.set('Mot de passe incorrect.');
      }
    } catch (e) {
      this.message.set(
        (e as Error).message === '503'
          ? "L'administration est désactivée (ADMIN_PASSWORD manquant sur le serveur)."
          : (e as Error).message === '429'
            ? 'Trop d’essais, réessayez dans une minute.'
            : 'Serveur injoignable.',
      );
    } finally {
      this.occupe.set(false);
    }
  }

  protected sortir() {
    this.service.password = '';
    this.connecte.set(false);
    this.motDePasse = '';
  }

  private async rafraichir() {
    this.articles.set(await this.service.list());
  }

  protected maj<K extends keyof ReturnType<typeof this.form>>(k: K, v: string) {
    this.form.update((f) => ({ ...f, [k]: v }));
  }

  protected nouveau() {
    this.form.set({ id: '', date: today(), titre: '', texte: '', image: '', legende: '' });
    this.message.set('');
  }

  protected modifier(a: Article) {
    this.form.set({ id: a.id, date: a.date, titre: a.titre, texte: a.texte, image: a.image ?? '', legende: a.legende ?? '' });
    this.message.set('');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }

  protected async choisirImage(event: Event) {
    const input = event.target as HTMLInputElement;
    const file = input.files?.[0];
    if (!file) return;
    this.occupe.set(true);
    this.message.set('');
    try {
      this.maj('image', await this.service.upload(file));
    } catch (e) {
      this.message.set(
        (e as Error).message === '415' ? 'Format refusé : jpg, png ou webp.'
        : (e as Error).message === '413' ? 'Image trop lourde (6 Mo max).'
        : "Envoi de l'image impossible.",
      );
    } finally {
      input.value = '';
      this.occupe.set(false);
    }
  }

  protected tailleImage = signal<(typeof TAILLES)[number]>('moyenne');
  protected alignImage = signal<(typeof ALIGNEMENTS)[number]>('centre');
  protected readonly tailles = TAILLES;
  protected readonly alignements = ALIGNEMENTS;

  /** Envoie une photo et l'insère à la fin du texte au format Markdown. */
  protected async insererImage(event: Event) {
    const input = event.target as HTMLInputElement;
    const file = input.files?.[0];
    if (!file) return;
    this.occupe.set(true);
    this.message.set('');
    try {
      const nom = await this.service.upload(file);
      const texte = this.form().texte.replace(/\s+$/, '');
      this.maj('texte', `${texte}${texte ? '\n\n' : ''}![description](${imageUrl(nom)}#${this.tailleImage()}-${this.alignImage()})\n`);
    } catch {
      this.message.set("Envoi de l'image impossible (jpg, png ou webp, 6 Mo max).");
    } finally {
      input.value = '';
      this.occupe.set(false);
    }
  }

  protected async enregistrer() {
    const { id, ...f } = this.form();
    const body = { date: f.date, titre: f.titre, texte: f.texte, ...(f.image && { image: f.image }), ...(f.legende && { legende: f.legende }) };
    this.occupe.set(true);
    this.message.set('');
    try {
      if (id) await this.service.update(id, body);
      else await this.service.create(body);
      await this.rafraichir();
      this.nouveau();
      this.message.set('Article enregistré ✓');
    } catch (e) {
      this.message.set((e as Error).message === '401' ? 'Session expirée, reconnectez-vous.' : "Enregistrement impossible (titre, texte et date sont obligatoires).");
    } finally {
      this.occupe.set(false);
    }
  }

  protected async supprimer(a: Article) {
    if (!confirm(`Supprimer « ${a.titre} » ?`)) return;
    try {
      await this.service.remove(a.id);
      await this.rafraichir();
      if (this.form().id === a.id) this.nouveau();
    } catch {
      this.message.set('Suppression impossible.');
    }
  }
}
