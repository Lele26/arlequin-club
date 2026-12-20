import { Component, computed, signal } from '@angular/core';
import { NgOptimizedImage } from '@angular/common';
import { RouterLink } from '@angular/router';

interface Car {
  num: string;
  name: string;
  model: string;
  accent: string;          // couleur d'accent (variable CSS du site)
  status: string;
  photo?: string;          // ex. 'images/clio-1.jpg'
  specs: { label: string; value: string }[];
}

interface Task {
  label: string;
  done: boolean;
}

@Component({
  selector: 'app-garage',
  imports: [RouterLink, NgOptimizedImage],
  templateUrl: './garage.html',
  styleUrl: './garage.scss',
})
export class Garage {
  cars: Car[] = [
    {
      num: '01', name: 'Clio 1 n°1', model: 'Renault Clio 1 phase 1', accent: 'var(--rouge)',
      status: 'à compléter',
      specs: [
        { label: 'année', value: '1992' },
        { label: 'moteur', value: 'C1E Cléon-Fonte 1.1' },
        { label: 'couleur', value: 'rouge' },
        { label: 'kilométrage', value: '—' },
        { label: 'rôle', value: '—' },
      ],
    },
    {
      num: '02', name: 'Clio 1 n°2', model: 'Renault Clio 1 phase 3', accent: 'var(--vert)',
      status: 'en préparation',
      specs: [
        { label: 'année', value: '1996' },
        { label: 'moteur', value: 'F3P 1.8' },
        { label: 'couleur', value: 'verte' },
        { label: 'kilométrage', value: '—' },
        { label: 'rôle', value: 'préparée pour le Clio Tour' },
      ],
    },
    {
      num: '03', name: 'CLK 200 K', model: 'Mercedes CLK 200 K · 2001', accent: 'var(--jaune)',
      status: 'à compléter',
      specs: [
        { label: 'année', value: '2001' },
        { label: 'moteur', value: '—' },
        { label: 'couleur', value: '—' },
        { label: 'kilométrage', value: '—' },
        { label: 'rôle', value: '—' },
      ],
    },
  ];

  tasks = signal<Task[]>([
    { label: 'choisir la voiture du raid', done: false },
    { label: 'révision complète', done: false },
    { label: 'pneus tout-terrain', done: false },
    { label: 'protections et équipements de sécurité', done: false },
    { label: 'aménagement intérieur', done: false },
    { label: 'décoration arlequin', done: false },
  ]);

  doneCount = computed(() => this.tasks().filter(t => t.done).length);
  progress = computed(() => Math.round((this.doneCount() / this.tasks().length) * 100));

  toggle(index: number): void {
    this.tasks.update(list => list.map((t, i) => (i === index ? { ...t, done: !t.done } : t)));
  }
}