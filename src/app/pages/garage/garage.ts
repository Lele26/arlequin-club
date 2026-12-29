import { Component, computed, signal } from '@angular/core';
import { NgOptimizedImage } from '@angular/common';
import { RouterLink } from '@angular/router';
import { ColorName } from '../../shared/palette';

interface Car {
  num: string;
  name: string;
  model: string;
  accent: ColorName;       // site colour used as accent
  status: string;
  photo?: string;          // ex. 'images/clio-1.jpg'
  specs: { label: string; value: string }[];
}

interface Task {
  label: string;
  done: boolean;
}

interface TaskGroup {
  title: string;
  eyebrow?: string;      // petit titre au-dessus (facultatif)
  tasks: Task[];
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
      num: '01', name: 'Clio 1 phase 1', model: 'Renault · 1992', accent: 'rouge',
      status: 'au quotidien',
      photo: 'images/garage/clio-1-phase-1.jpg',
      specs: [
        { label: 'année', value: '1992' },
        { label: 'moteur', value: 'C1E Cléon-Fonte 1.1' },
        { label: 'couleur', value: 'rouge' },
        { label: 'kilométrage', value: '—' },
        { label: 'rôle', value: 'quotidien' },
      ],
    },
    {
      num: '02', name: 'Clio 1 phase 3', model: 'Renault · 1996', accent: 'vert',
      status: 'en préparation',
      photo: 'images/garage/clio-1-phase-3.jpg',
      specs: [
        { label: 'année', value: '1996' },
        { label: 'moteur', value: 'F3P 1.8' },
        { label: 'couleur', value: 'verte' },
        { label: 'kilométrage', value: '—' },
        { label: 'rôle', value: 'préparée pour les raids humanitaires' },
      ],
    },
    {
      num: '03', name: 'CLK 200 K', model: 'Mercedes · 2001', accent: 'jaune',
      status: 'au quotidien',
      photo: 'images/garage/mercedes-clk-200-k.jpg',
      specs: [
        { label: 'année', value: '2001' },
        { label: 'moteur', value: 'M111 956 · W208.244' },
        { label: 'couleur', value: 'grise' },
        { label: 'kilométrage', value: '400 000 km' },
        { label: 'rôle', value: 'quotidien' },
      ],
    },
  ];

  // Un bloc par raid (un raid humanitaire, …) + « Autres » pour les voitures hors raid.
  // À remplir : ajouter des étapes dans `tasks`, ex. { label: 'révision complète', done: false }
  groups = signal<TaskGroup[]>([
    { title: 'Raids humanitaires', eyebrow: 'la préparation.', tasks: [] },
    { title: 'Autres', tasks: [] },
  ]);

  /** Les groupes avec leur avancement calculé (évite toute division par zéro). */
  view = computed(() =>
    this.groups().map(g => {
      const total = g.tasks.length;
      const done = g.tasks.filter(t => t.done).length;
      return { ...g, total, done, progress: total ? Math.round((done / total) * 100) : 0 };
    }),
  );

  toggle(group: number, task: number): void {
    this.groups.update(list =>
      list.map((g, gi) =>
        gi === group
          ? { ...g, tasks: g.tasks.map((t, ti) => (ti === task ? { ...t, done: !t.done } : t)) }
          : g,
      ),
    );
  }
}