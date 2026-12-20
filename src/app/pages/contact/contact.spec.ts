import { ComponentFixture, TestBed } from '@angular/core/testing';
import { ActivatedRoute, convertToParamMap, provideRouter } from '@angular/router';
import { Contact } from './contact';

describe('Contact', () => {
  let component: Contact;
  let fixture: ComponentFixture<Contact>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [Contact],
      providers: [provideRouter([])],
    }).compileComponents();

    fixture = TestBed.createComponent(Contact);
    component = fixture.componentInstance;
    await fixture.whenStable();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});

describe('Contact : sujet présélectionné', () => {
  const create = async (query: string) => {
    await TestBed.configureTestingModule({
      imports: [Contact],
      providers: [
        provideRouter([]),
        { provide: ActivatedRoute, useValue: { snapshot: { queryParamMap: convertToParamMap(query ? { sujet: query } : {}) } } },
      ],
    }).compileComponents();
    const fixture = TestBed.createComponent(Contact);
    await fixture.whenStable();
    return fixture.componentInstance;
  };

  it('?sujet=soutien coche « nous soutenir »', async () => {
    expect((await create('soutien')).form.controls.sujet.value).toBe('soutien');
  });

  it('sujet inconnu ou absent : sponsoring par défaut', async () => {
    expect((await create('nimporte')).form.controls.sujet.value).toBe('sponsoring');
  });
});
