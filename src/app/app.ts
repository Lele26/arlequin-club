import { Component, ElementRef, HostListener, viewChild } from '@angular/core';
import { RouterOutlet } from '@angular/router';
import { Header } from './shared/header/header';
import { Footer } from './shared/footer/footer';
import { PALETTE } from './shared/palette';

@Component({
  selector: 'app-root',
  imports: [RouterOutlet, Header, Footer],
  templateUrl: './app.html',
  styleUrl: './app.scss',
})
export class App {
  private dot = viewChild.required<ElementRef<HTMLElement>>('dot');
  private colorIndex = 0;

  @HostListener('document:mousemove', ['$event'])
  onMouseMove(e: MouseEvent): void {
    const el = this.dot().nativeElement;
    el.style.left = e.clientX + 'px';
    el.style.top = e.clientY + 'px';
  }

  @HostListener('document:click')
  onClick(): void {
    const el = this.dot().nativeElement;
    this.colorIndex = (this.colorIndex + 1) % PALETTE.length;
    el.style.background = PALETTE[this.colorIndex].hex;
    el.style.transform = 'translate(-50%,-50%) scale(2.2)';
    setTimeout(() => (el.style.transform = 'translate(-50%,-50%) scale(1)'), 200);
  }
}