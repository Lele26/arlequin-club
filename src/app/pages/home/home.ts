import { Component, HostListener, inject, signal } from '@angular/core';
import { CarPanels } from '../../shared/car-panels/car-panels';
import { RouterLink } from '@angular/router';

@Component({
  selector: 'app-home',
  imports: [RouterLink, CarPanels],
  templateUrl: './home.html',
  styleUrl: './home.scss',
})
export class Home {}