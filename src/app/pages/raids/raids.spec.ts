import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { Raids } from './raids';

describe('Raids', () => {
  let component: Raids;
  let fixture: ComponentFixture<Raids>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [Raids],
      providers: [provideRouter([])],
    }).compileComponents();

    fixture = TestBed.createComponent(Raids);
    component = fixture.componentInstance;
    await fixture.whenStable();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
