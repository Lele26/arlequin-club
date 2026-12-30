import { Component, inject, signal } from '@angular/core';
import { ActivatedRoute } from '@angular/router';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { ContactService } from '../../shared/contact.service';

@Component({
  selector: 'app-contact',
  imports: [ReactiveFormsModule],
  templateUrl: './contact.html',
  styleUrl: './contact.scss',
})
export class Contact {
  private fb = inject(FormBuilder);
  private contactService = inject(ContactService);
  private route = inject(ActivatedRoute);

  subjects = [
    { value: 'sponsoring', label: 'devenir sponsor.', color: 'var(--text-rouge)' },
    { value: 'soutien',    label: 'nous soutenir.',   color: 'var(--text-bleu)' },
    { value: 'question',   label: 'une question.',    color: 'var(--text-jaune)' },
    { value: 'autre',      label: 'autre.',           color: 'var(--text-vert)' },
  ];

  /** Sujet présélectionné par un lien du type /contact?sujet=soutien (sinon « sponsoring »). */
  private sujetInitial = ((v) => (this.subjects.some((s) => s.value === v) ? v! : 'sponsoring'))(
    this.route.snapshot.queryParamMap.get('sujet'),
  );

  form = this.fb.nonNullable.group({
    sujet:   [this.sujetInitial, Validators.required],
    nom:     ['', [Validators.required, Validators.minLength(2)]],
    email:   ['', [Validators.required, Validators.email]],
    societe: [''],
    message: ['', [Validators.required, Validators.minLength(10)]],
    _gotcha: [''],   // piège à robots : doit rester vide
  });

  sending = signal(false);
  submitted = signal(false);
  feedback = signal<{ text: string; ok: boolean } | null>(null);

  /** vrai si le champ est invalide et que l'utilisateur l'a touché ou a tenté d'envoyer */
  invalid(name: 'nom' | 'email' | 'message'): boolean {
    const c = this.form.controls[name];
    return c.invalid && (c.touched || this.submitted());
  }

  async onSubmit(): Promise<void> {
    this.submitted.set(true);
    this.feedback.set(null);

    if (this.form.invalid) {
      this.form.markAllAsTouched();
      return;
    }

    const { _gotcha, ...data } = this.form.getRawValue();

    // un robot a rempli le champ caché : on fait semblant que tout va bien
    if (_gotcha) {
      this.feedback.set({ text: 'message envoyé, merci !', ok: true });
      return;
    }

    this.sending.set(true);
    try {
      await this.contactService.send(data);

      this.feedback.set({ text: 'message envoyé, merci ! on vous répond vite.', ok: true });
      this.form.reset({ sujet: this.sujetInitial });
      this.submitted.set(false);
    } catch {
      this.feedback.set({
        text: "oups, l'envoi a échoué. écrivez-nous directement par e-mail.",
        ok: false,
      });
    } finally {
      this.sending.set(false);
    }
  }
}