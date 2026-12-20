import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { Maintenance } from './maintenance';

describe('Maintenance', () => {
  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [Maintenance],
      providers: [provideRouter([])],
    }).compileComponents();
  });

  it('should display the maintenance message', async () => {
    const fixture = TestBed.createComponent(Maintenance);
    await fixture.whenStable();
    expect((fixture.nativeElement as HTMLElement).querySelector('h1')?.textContent).toContain('bricole');
  });
});
