import { provideRouter } from '@angular/router';
import { provideHttpClient } from '@angular/common/http';
import { provideHttpClientTesting } from '@angular/common/http/testing';
import { ComponentFixture, TestBed } from '@angular/core/testing';

import { RegisterComponent } from './register';

describe('RegisterComponent', () => {
  let component: RegisterComponent;
  let fixture: ComponentFixture<RegisterComponent>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      providers: [provideRouter([]), provideHttpClient(), provideHttpClientTesting()],
      imports: [RegisterComponent],
    }).compileComponents();

    fixture = TestBed.createComponent(RegisterComponent);
    component = fixture.componentInstance;
    await fixture.whenStable();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });

  it('debe exigir aceptar Términos y Condiciones para validar el formulario', () => {
    component.registerForm.patchValue({
      nombre: 'Daniel',
      apellido: 'Suarez',
      correo: 'daniel@example.com',
      password: 'Password123',
      confirmarPassword: 'Password123',
      aceptarTerminos: false,
    });

    expect(component.registerForm.invalid).toBe(true);
    expect(component.aceptarTerminos?.errors?.['required']).toBe(true);

    component.aceptarTerminos?.setValue(true);
    expect(component.registerForm.valid).toBe(true);
  });
});
