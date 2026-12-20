import { Component, ElementRef, viewChild } from '@angular/core';
import { RouterOutlet } from '@angular/router';
import { Header } from './shared/header/header';
import { Footer } from './shared/footer/footer';
import { PALETTE } from './shared/palette';

@Component({
  selector: 'app-root',
  imports: [RouterOutlet, Header, Footer],
  templateUrl: './app.html',
  styleUrl: './app.scss',
  host: {
    '(document:mousemove)': 'onMouseMove($event)',
    '(document:click)': 'onClick()',
  },
})
export class App {
  private dot = viewChild.required<ElementRef<HTMLElement>>('dot');
  private colorIndex = 0;
  private clickTimer?: ReturnType<typeof setTimeout>;

  onMouseMove(e: MouseEvent): void {
    const el = this.dot().nativeElement;
    el.style.left = e.clientX + 'px';
    el.style.top = e.clientY + 'px';
    el.style.opacity = '1';   // le point n'apparaît qu'une fois la souris détectée
  }

  onClick(): void {
    const el = this.dot().nativeElement;
    this.colorIndex = (this.colorIndex + 1) % PALETTE.length;
    el.style.background = PALETTE[this.colorIndex].hex;
    el.style.transform = 'translate(-50%,-50%) scale(2.2)';
    clearTimeout(this.clickTimer);
    this.clickTimer = setTimeout(() => (el.style.transform = 'translate(-50%,-50%) scale(1)'), 200);
  }
}
