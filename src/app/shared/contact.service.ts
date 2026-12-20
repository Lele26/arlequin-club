import { Injectable } from '@angular/core';

/** Endpoint du formulaire de contact : relayé par Nginx vers le service `mail-api` (voir nginx.conf). */
export const CONTACT_ENDPOINT = '/api/contact';

const TIMEOUT_MS = 10_000;

@Injectable({ providedIn: 'root' })
export class ContactService {
  /** Envoie le message ; rejette en cas d'erreur réseau, HTTP ou de délai dépassé. */
  async send(data: Record<string, string>): Promise<void> {
    const res = await fetch(CONTACT_ENDPOINT, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
      body: JSON.stringify(data),
      signal: AbortSignal.timeout(TIMEOUT_MS),
    });
    if (!res.ok) throw new Error(String(res.status));
  }
}
