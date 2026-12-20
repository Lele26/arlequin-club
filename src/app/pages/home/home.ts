import { Component } from '@angular/core';
import { NgOptimizedImage } from '@angular/common';
import { RouterLink } from '@angular/router';
import { CarPanels } from '../../shared/car-panels/car-panels';

@Component({
  selector: 'app-home',
  imports: [RouterLink, CarPanels, NgOptimizedImage],
  templateUrl: './home.html',
  styleUrl: './home.scss',
})
export class Home {}
