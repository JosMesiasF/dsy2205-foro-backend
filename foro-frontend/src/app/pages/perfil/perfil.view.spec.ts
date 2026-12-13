
import {
    ComponentFixture,
    TestBed
} from '@angular/core/testing';
import { signal, WritableSignal } from '@angular/core';
import { provideRouter, Router } from '@angular/router';
import { provideHttpClient } from '@angular/common/http';
import {
    HttpTestingController,
    provideHttpClientTesting
} from '@angular/common/http/testing';

import { Perfil } from './perfil';
import { Auth, Usuario } from '../../services/auth';

describe('NEXO - Interfaz Perfil', () => {
    let fixture: ComponentFixture<Perfil>;
    let componente: Perfil;
    let httpMock: HttpTestingController;

    let usuarioActual: WritableSignal<Usuario | null>;
    let cerrarSesion: jasmine.Spy;
    let navegar: jasmine.Spy;

    const usuario: Usuario = {
        id: 7,
        nombre: 'Usuario NEXO',
        correo: 'usuario@ejemplo.cl',
        rol: 'USER'
    };

    beforeEach(async () => {
        usuarioActual = signal<Usuario | null>({ ...usuario });

        cerrarSesion = jasmine.createSpy('cerrarSesion');

        await TestBed.configureTestingModule({
            imports: [Perfil],
            providers: [
                provideRouter([]),
                provideHttpClient(),
                provideHttpClientTesting(),
                {
                    provide: Auth,
                    useValue: {
                        usuarioActual,
                        obtenerAutorizacion: () => 'Basic credenciales',
                        cerrarSesion
                    }
                }
            ]
        }).compileComponents();

        httpMock = TestBed.inject(HttpTestingController);

        navegar = spyOn(
            TestBed.inject(Router),
            'navigateByUrl'
        ).and.resolveTo(true);

        spyOn(window, 'alert');

        fixture = TestBed.createComponent(Perfil);
        componente = fixture.componentInstance;

        fixture.detectChanges();
        await fixture.whenStable();
        fixture.detectChanges();
    });

    afterEach(() => {
        httpMock.verify();
    });

    function actualizarVista(): void {
        fixture.changeDetectorRef.markForCheck();
        fixture.detectChanges();
    }

    it('debe renderizar la pantalla con datos del usuario', () => {
        const html = fixture.nativeElement as HTMLElement;

        expect(html.textContent?.trim().length)
            .toBeGreaterThan(0);

        expect(componente.nombre).toBe('Usuario NEXO');
        expect(componente.correo).toBe('usuario@ejemplo.cl');
    });

    it('debe validar los datos antes de guardar', async () => {
        componente.nombre = 'AB';

        await componente.guardar();
        actualizarVista();

        expect(componente.error)
            .toContain('Revisa el nombre');

        httpMock.expectNone('/api/usuarios/7');
    });

    it('debe actualizar los datos usando Spring Boot',
        async () => {
            componente.nombre = 'Nombre Actualizado';

            const promesa = componente.guardar();

            const peticion = httpMock.expectOne(
                '/api/usuarios/7'
            );

            expect(peticion.request.method).toBe('PUT');
            expect(peticion.request.body).toEqual({
                nombre: 'Nombre Actualizado',
                correo: 'usuario@ejemplo.cl'
            });

            peticion.flush({
                ...usuario,
                nombre: 'Nombre Actualizado'
            });

            await promesa;
            actualizarVista();

            expect(usuarioActual()?.nombre)
                .toBe('Nombre Actualizado');

            expect(componente.nombre)
                .toBe('Nombre Actualizado');

            expect(componente.exito)
                .toContain('Perfil actualizado correctamente');

            expect(cerrarSesion).not.toHaveBeenCalled();
        }
    );

    it('debe informar si el correo esta registrado',
        async () => {
            spyOn(console, 'error');

            const promesa = componente.guardar();

            httpMock.expectOne('/api/usuarios/7').flush(
                { mensaje: 'Correo duplicado' },
                { status: 409, statusText: 'Conflict' }
            );

            await promesa;
            actualizarVista();

            expect(componente.error)
                .toContain('El correo ya está registrado');
        }
    );

    it('debe cerrar sesion cuando cambia el correo',
        async () => {
            componente.correo = 'nuevo@ejemplo.cl';

            const promesa = componente.guardar();

            httpMock.expectOne('/api/usuarios/7').flush({
                ...usuario,
                correo: 'nuevo@ejemplo.cl'
            });

            await promesa;
            actualizarVista();

            expect(cerrarSesion).toHaveBeenCalled();
            expect(navegar).toHaveBeenCalledWith('/login');
            expect(window.alert).toHaveBeenCalled();
        }
    );
});
