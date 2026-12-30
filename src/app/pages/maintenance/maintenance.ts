import { Component } from '@angular/core';
import { RouterLink } from '@angular/router';

@Component({
  selector: 'app-maintenance',
  imports: [RouterLink],
  template: `
    <section class="maintenance">
      <p class="section-eyebrow">en maintenance.</p>
      <h1 class="title">on <span>bricole</span> encore.</h1>
      <p class="text">cette page est en cours de préparation. revenez très bientôt !</p>
      <a routerLink="/" class="hero-cta">retour à l'accueil. →</a>
    </section>
  `,
  styles: `
    .maintenance {
      min-height: 60vh;
      display: flex;
      flex-direction: column;
      align-items: flex-start;
      justify-content: center;
      gap: 1rem;
      padding: 4rem clamp(1.25rem, 5vw, 4rem);
    }
    .title {
      font-family: 'Bebas Neue', sans-serif;
      font-size: clamp(3rem, 9vw, 7rem);
      line-height: 0.95;
      text-transform: uppercase;
      span { color: var(--text-jaune); }
    }
    .text {
      font-family: 'Instrument Serif', serif;
      font-style: italic;
      font-size: 1.3rem;
      max-width: 48ch;
      opacity: 0.8;
    }
  `,
})
export class Maintenance {}
