import { ComponentFixture, TestBed } from '@angular/core/testing';

import { UsersComponent } from './users';

describe('Users', () => {
  let component: UsersComponent;
  let fixture: ComponentFixture<UsersComponent>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [UsersComponent],
    }).compileComponents();

    fixture = TestBed.createComponent(UsersComponent);
    component = fixture.componentInstance;
    await fixture.whenStable();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });

  it('valida correctamente correos con dominio y mayúsculas', () => {
    expect(component.validarCorreo('usuario@example.com')).toBe(true);
    expect(component.validarCorreo('USER@GMAIL.COM')).toBe(true);
    expect(component.validarCorreo('test@dominio')).toBe(false);
    expect(component.validarCorreo('invalido')).toBe(false);
  });
});
