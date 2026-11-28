import { ComponentFixture, TestBed } from '@angular/core/testing';
import { CarPanels } from './car-panels';

describe('CarPanels', () => {
  let component: CarPanels;
  let fixture: ComponentFixture<CarPanels>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [CarPanels],
    }).compileComponents();

    fixture = TestBed.createComponent(CarPanels);
    component = fixture.componentInstance;
    await fixture.whenStable();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
