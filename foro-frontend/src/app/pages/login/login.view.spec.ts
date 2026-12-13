
import {
    ComponentFixture,
    TestBed
} from '@angular/core/testing';
import {
    provideRouter,
    Router
} from '@angular/router';

import { Login } from './login';
import { Auth } from '../../services/auth';

describe('NEXO - Interfaz Login', () => {
    let fixture: ComponentFixture<Login>;
    let iniciarSesion: jasmine.Spy;
    let navegar: jasmine.Spy;

    beforeEach(async () => {
        iniciarSesion = jasmine.createSpy('iniciarSesion')
            .and.resolveTo(true);

        await TestBed.configureTestingModule({
            imports: [Login],
            providers: [
                provideRouter([]),
                {
                    provide: Auth,
                    useValue: { iniciarSesion }
                }
            ]
        }).compileComponents();

        navegar = spyOn(
            TestBed.inject(Router),
            'navigateByUrl'
        ).and.resolveTo(true);

        fixture = TestBed.createComponent(Login);
        fixture.detectChanges();
        await fixture.whenStable();
        fixture.detectChanges();
    });

    function entrada(id: string): HTMLInputElement {
        return fixture.nativeElement.querySelector(
            `#${id}`
        ) as HTMLInputElement;
    }

    async function escribir(
        id: string,
        valor: string
    ): Promise<void> {
        const input = entrada(id);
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

    it('debe mostrar el formulario de inicio de sesion', () => {
        const html = fixture.nativeElement as HTMLElement;

        expect(html.querySelector('h2')?.textContent)
            .toContain('Iniciar sesión');

        expect(entrada('correo')).toBeTruthy();
        expect(entrada('clave')).toBeTruthy();

        expect(
            html.querySelector('a[href="/registro"]')
        ).toBeTruthy();

        expect(
            html.querySelector('a[href="/recuperar-password"]')
        ).toBeTruthy();
    });

    it('debe deshabilitar el boton con campos vacios', () => {
        expect(boton().disabled).toBeTrue();
    });

    it('debe rechazar un correo mal escrito', async () => {
        await escribir('correo', 'correo-invalido');
        await escribir('clave', 'Clave123!');

        expect(boton().disabled).toBeTrue();
    });

    it('debe enviar los datos del formulario', async () => {
        await escribir('correo', 'usuario@ejemplo.cl');
        await escribir('clave', 'Clave123!');

        expect(boton().disabled).toBeFalse();

        const formulario = fixture.nativeElement.querySelector(
            'form'
        ) as HTMLFormElement;

        formulario.dispatchEvent(
            new Event('submit', {
                bubbles: true,
                cancelable: true
            })
        );

        await fixture.whenStable();

        expect(iniciarSesion).toHaveBeenCalledWith(
            'usuario@ejemplo.cl',
            'Clave123!'
        );

        expect(navegar).toHaveBeenCalledWith('/');
    });

    it('debe mostrar errores de autenticacion en pantalla',
        async () => {
            iniciarSesion.and.resolveTo(false);

            await escribir('correo', 'usuario@ejemplo.cl');
            await escribir('clave', 'ClaveIncorrecta');

            const formulario = fixture.nativeElement.querySelector(
                'form'
            ) as HTMLFormElement;

            formulario.dispatchEvent(
                new Event('submit', {
                    bubbles: true,
                    cancelable: true
                })
            );

            await fixture.whenStable();
            fixture.detectChanges();

            const mensaje = fixture.nativeElement.querySelector(
                '.alert-danger'
            ) as HTMLElement;

            expect(mensaje).toBeTruthy();
            expect(mensaje.textContent)
                .toContain('Correo o contraseña incorrectos');

            expect(navegar).not.toHaveBeenCalled();
        }
    );
});
