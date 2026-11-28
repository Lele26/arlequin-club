import { Component, HostListener, inject, signal } from '@angular/core';
import { CarPanels } from '../../shared/car-panels/car-panels';

@Component({
  selector: 'app-home',
  imports: [ CarPanels],
  templateUrl: './home.html',
})
export class Home {}