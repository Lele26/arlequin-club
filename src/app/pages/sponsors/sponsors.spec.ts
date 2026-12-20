import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { Sponsors } from './sponsors';

describe('Sponsors', () => {
  let component: Sponsors;
  let fixture: ComponentFixture<Sponsors>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [Sponsors],
      providers: [provideRouter([])],
    }).compileComponents();

    fixture = TestBed.createComponent(Sponsors);
    component = fixture.componentInstance;
    await fixture.whenStable();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
