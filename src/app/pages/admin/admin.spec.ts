import { ComponentFixture, TestBed } from '@angular/core/testing';
import { Admin } from './admin';

describe('Admin', () => {
  let fixture: ComponentFixture<Admin>;

  beforeEach(async () => {
    sessionStorage.clear();
    await TestBed.configureTestingModule({ imports: [Admin] }).compileComponents();
    fixture = TestBed.createComponent(Admin);
    await fixture.whenStable();
  });

  it('affiche le formulaire de connexion par défaut', () => {
    expect((fixture.nativeElement as HTMLElement).querySelector('input[type=password]')).toBeTruthy();
  });
});
