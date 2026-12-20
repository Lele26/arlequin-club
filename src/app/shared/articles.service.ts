import { Injectable } from '@angular/core';

export interface Article {
  id: string;
  date: string;
  titre: string;
  texte: string;
  image?: string;
  legende?: string;
}
export type ArticleInput = Omit<Article, 'id'>;

const TIMEOUT_MS = 15_000;
const KEY = 'arlequin-admin';

export const imageUrl = (name: string) => `/api/uploads/${name}`;

@Injectable({ providedIn: 'root' })
export class ArticlesService {
  /** Mot de passe admin, gardé seulement le temps de l'onglet (sessionStorage). */
  get password(): string {
    return sessionStorage.getItem(KEY) ?? '';
  }
  set password(v: string) {
    if (v) sessionStorage.setItem(KEY, v);
    else sessionStorage.removeItem(KEY);
  }

  private async call(url: string, init: RequestInit = {}, auth = false): Promise<Response> {
    const headers = new Headers(init.headers);
    if (auth) headers.set('Authorization', `Bearer ${this.password}`);
    const res = await fetch(url, { ...init, headers, signal: AbortSignal.timeout(TIMEOUT_MS) });
    if (!res.ok) throw new Error(String(res.status));
    return res;
  }

  async list(): Promise<Article[]> {
    return (await this.call('/api/articles')).json();
  }

  /** Vrai si le mot de passe est accepté ; lève une erreur "503" si l'admin est désactivée côté serveur. */
  async login(password: string): Promise<boolean> {
    this.password = password;
    try {
      await this.call('/api/auth', {}, true);
      return true;
    } catch (e) {
      this.password = '';
      if ((e as Error).message === '401') return false;
      throw e;
    }
  }

  async create(a: ArticleInput): Promise<Article> {
    return (await this.call('/api/articles', this.json('POST', a), true)).json();
  }

  async update(id: string, a: ArticleInput): Promise<Article> {
    return (await this.call(`/api/articles/${id}`, this.json('PUT', a), true)).json();
  }

  async remove(id: string): Promise<void> {
    await this.call(`/api/articles/${id}`, { method: 'DELETE' }, true);
  }

  /** Envoie une image (jpg, png ou webp, 6 Mo max) et renvoie son nom de fichier. */
  async upload(file: File): Promise<string> {
    const res = await this.call('/api/uploads', { method: 'POST', headers: { 'Content-Type': file.type }, body: file }, true);
    return (await res.json()).image;
  }

  private json(method: string, body: unknown): RequestInit {
    return { method, headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) };
  }
}
