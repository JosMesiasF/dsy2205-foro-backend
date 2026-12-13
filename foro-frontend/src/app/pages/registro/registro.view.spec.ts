
import {
    ComponentFixture,
    TestBed
} from '@angular/core/testing';
import {
    provideRouter,
    Router
} from '@angular/router';

import { provideHttpClient } from '@angular/common/http';
import {
    HttpTestingController,
    provideHttpClientTesting
} from '@angular/common/http/testing';

import { Registro } from './registro';

describe('NEXO - Interfaz Registro', () => {
    let fixture: ComponentFixture<Registro>;
    let httpMock: HttpTestingController;
    let navegar: jasmine.Spy;

    beforeEach(async () => {
        await TestBed.configureTestingModule({
            imports: [Registro],
            providers: [
                provideRouter([]),
                provideHttpClient(),
                provideHttpClientTesting()
            ]
        }).compileComponents();

        navegar = spyOn(
            TestBed.inject(Router),
            'navigateByUrl'
        ).and.resolveTo(true);

        httpMock = TestBed.inject(HttpTestingController);

        spyOn(window, 'alert');

        fixture = TestBed.createComponent(Registro);
        fixture.detectChanges();
        await fixture.whenStable();
        fixture.detectChanges();
    });

    afterEach(() => {
        httpMock.verify();
    });

    async function escribir(
        id: string,
        valor: string
    ): Promise<void> {
        const input = fixture.nativeElement.querySelector(
            `#${id}`
        ) as HTMLInputElement;

        input.value = valor;
        input.dispatchEvent(new Event('input', {
            bubbles: true
        }));

        await fixture.whenStable();
        fixture.detectChanges();
    }

    function boton(): HTMLButtonElement {
        return fixture.nativeElement.querySelector(
            'button[type="submit"]'
        );
    }

    async function completarFormulario(): Promise<void> {
        await escribir('nombre', 'Usuario NEXO');
        await escribir('correo', 'usuario@ejemplo.cl');
        await escribir('clave', 'Nexo123!');
        await escribir('confirmar', 'Nexo123!');
    }

    function enviarFormulario(): void {
        const form = fixture.nativeElement.querySelector(
            'form'
        ) as HTMLFormElement;

        form.dispatchEvent(
            new Event('submit', {
                bubbles: true,
                cancelable: true
            })
        );
    }

    it('debe mostrar los cuatro campos de registro', () => {
        const html = fixture.nativeElement as HTMLElement;

        expect(html.querySelector('#nombre')).toBeTruthy();
        expect(html.querySelector('#correo')).toBeTruthy();
        expect(html.querySelector('#clave')).toBeTruthy();
        expect(html.querySelector('#confirmar')).toBeTruthy();
    });

    it('debe deshabilitar el registro incompleto', () => {
        expect(boton().disabled).toBeTrue();
    });

    it('debe rechazar contrasenas debiles en el formulario',
        async () => {
            await escribir('nombre', 'Usuario NEXO');
            await escribir('correo', 'usuario@ejemplo.cl');
            await escribir('clave', '12345678');
            await escribir('confirmar', '12345678');

            expect(boton().disabled).toBeTrue();
        }
    );

    it('debe habilitar el registro cuando los campos son validos',
        async () => {
            await completarFormulario();

            expect(boton().disabled).toBeFalse();
        }
    );

    it('debe enviar el formulario a Spring Boot',
        async () => {
            await completarFormulario();
            enviarFormulario();

            const peticion = httpMock.expectOne(
                '/api/usuarios'
            );

            expect(peticion.request.method).toBe('POST');
            expect(peticion.request.body).toEqual({
                nombre: 'Usuario NEXO',
                correo: 'usuario@ejemplo.cl',
                contrasena: 'Nexo123!'
            });

            peticion.flush(
                { id: 101 },
                { status: 201, statusText: 'Created' }
            );

            await fixture.whenStable();

            expect(window.alert).toHaveBeenCalled();
            expect(navegar).toHaveBeenCalledWith('/login');
        }
    );

    it('debe mostrar el error si el correo esta registrado',
        async () => {
            spyOn(console, 'error');

            await completarFormulario();
            enviarFormulario();

            httpMock.expectOne('/api/usuarios').flush(
                { mensaje: 'Correo duplicado' },
                { status: 409, statusText: 'Conflict' }
            );

            await fixture.whenStable();
            fixture.detectChanges();

            const mensaje = fixture.nativeElement.querySelector(
                '.alert-danger'
            ) as HTMLElement;

            expect(mensaje).toBeTruthy();
            expect(mensaje.textContent)
                .toContain('El correo ya está registrado');

            expect(navegar).not.toHaveBeenCalled();
        }
    );
});
