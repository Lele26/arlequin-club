import { Component } from '@angular/core';
import { NgOptimizedImage } from '@angular/common';
import { RouterLink } from '@angular/router';
import { CarPanels } from '../../shared/car-panels/car-panels';

type RaidStatus = 'a-faire' | 'en-cours' | 'termine';

interface Raid {
  name: string;
  detail: string;
  status: RaidStatus;
}

const STATUS_LABEL: Record<RaidStatus, string> = {
  'a-faire': 'à faire',
  'en-cours': 'en cours',
  termine: 'terminé',
};

@Component({
  selector: 'app-home',
  imports: [RouterLink, CarPanels, NgOptimizedImage],
  templateUrl: './home.html',
  styleUrl: './home.scss',
})
export class Home {
  // Pour ajouter un raid : une ligne ici. status = 'a-faire' | 'en-cours' | 'termine'
  raids: Raid[] = [
    { name: 'Clio Tour', detail: 'raid humanitaire · préparation des voitures', status: 'en-cours' },
  ];

  statusLabel(status: RaidStatus): string {
    return STATUS_LABEL[status];
  }
}
