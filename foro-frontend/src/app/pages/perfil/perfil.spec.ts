
import { TestBed } from '@angular/core/testing';
import { WritableSignal, signal } from '@angular/core';
import { Router } from '@angular/router';
import { provideHttpClient } from '@angular/common/http';
import {
    HttpTestingController,
    provideHttpClientTesting
} from '@angular/common/http/testing';

import { Perfil } from './perfil';
import { Auth, Usuario } from '../../services/auth';

describe('NEXO - Perfil de usuario', () => {
    let perfil: Perfil;
    let httpMock: HttpTestingController;
    let usuarioActual: WritableSignal<Usuario | null>;
    let autorizacion: jasmine.Spy;
    let cerrarSesion: jasmine.Spy;
    let navegar: jasmine.Spy;

    const usuario: Usuario = {
        id: 7,
        nombre: 'Usuario Original',
        correo: 'usuario@ejemplo.cl',
        rol: 'USER'
    };

    beforeEach(() => {
        usuarioActual = signal<Usuario | null>({ ...usuario });

        autorizacion = jasmine.createSpy('obtenerAutorizacion')
            .and.returnValue('Basic credenciales');

        cerrarSesion = jasmine.createSpy('cerrarSesion');

        navegar = jasmine.createSpy('navigateByUrl')
            .and.resolveTo(true);

        TestBed.configureTestingModule({
            providers: [
                provideHttpClient(),
                provideHttpClientTesting(),
                {
                    provide: Auth,
                    useValue: {
                        usuarioActual,
                        obtenerAutorizacion: autorizacion,
                        cerrarSesion
                    }
                },
                {
                    provide: Router,
                    useValue: { navigateByUrl: navegar }
                }
            ]
        });

        perfil = TestBed.runInInjectionContext(
            () => new Perfil()
        );

        httpMock = TestBed.inject(HttpTestingController);

        spyOn(window, 'alert');
    });

    afterEach(() => {
        httpMock.verify();
    });

    it('debe cargar los datos del usuario', () => {
        expect(perfil.nombre).toBe('Usuario Original');
        expect(perfil.correo).toBe('usuario@ejemplo.cl');
        expect(perfil.guardando).toBeFalse();
    });

    it('debe exigir una sesion valida', async () => {
        usuarioActual.set(null);

        await perfil.guardar();

        expect(perfil.error).toContain(
            'Debes iniciar sesión nuevamente'
        );

        httpMock.expectNone('/api/usuarios/7');
    });

    it('debe rechazar nombres invalidos', async () => {
        perfil.nombre = 'AB';

        await perfil.guardar();

        expect(perfil.error).toContain(
            'Revisa el nombre'
        );

        httpMock.expectNone('/api/usuarios/7');
    });

    it('debe rechazar correos invalidos', async () => {
        perfil.correo = 'correo-invalido';

        await perfil.guardar();

        expect(perfil.error).toContain(
            'Revisa el nombre'
        );

        httpMock.expectNone('/api/usuarios/7');
    });

    it('debe actualizar el perfil usando Spring Boot',
        async () => {
            perfil.nombre = '  Usuario Actualizado  ';
            perfil.correo = '  USUARIO@EJEMPLO.CL  ';

            const promesa = perfil.guardar();

            const peticion = httpMock.expectOne(
                '/api/usuarios/7'
            );

            expect(peticion.request.method).toBe('PUT');
            expect(peticion.request.body).toEqual({
                nombre: 'Usuario Actualizado',
                correo: 'usuario@ejemplo.cl'
            });

            expect(
                peticion.request.headers.get('Authorization')
            ).toBe('Basic credenciales');

            peticion.flush({
                ...usuario,
                nombre: 'Usuario Actualizado'
            });

            await promesa;

            expect(usuarioActual()?.nombre)
                .toBe('Usuario Actualizado');

            expect(perfil.exito).toContain(
                'Perfil actualizado correctamente'
            );

            expect(perfil.guardando).toBeFalse();
            expect(cerrarSesion).not.toHaveBeenCalled();
        }
    );

    it('debe cerrar sesion cuando cambia el correo',
        async () => {
            perfil.correo = 'nuevo@ejemplo.cl';

            const promesa = perfil.guardar();

            httpMock.expectOne('/api/usuarios/7').flush({
                ...usuario,
                correo: 'nuevo@ejemplo.cl'
            });

            await promesa;

            expect(cerrarSesion).toHaveBeenCalled();
            expect(window.alert).toHaveBeenCalled();
            expect(navegar).toHaveBeenCalledWith('/login');
            expect(perfil.guardando).toBeFalse();
        }
    );

    it('debe informar si el correo ya esta registrado',
        async () => {
            spyOn(console, 'error');

            const promesa = perfil.guardar();

            httpMock.expectOne('/api/usuarios/7').flush(
                { mensaje: 'Correo duplicado' },
                { status: 409, statusText: 'Conflict' }
            );

            await promesa;

            expect(perfil.error).toContain(
                'El correo ya está registrado'
            );
            expect(perfil.guardando).toBeFalse();
        }
    );

    it('debe manejar errores de permisos HTTP 403',
        async () => {
            spyOn(console, 'error');

            const promesa = perfil.guardar();

            httpMock.expectOne('/api/usuarios/7').flush(
                { mensaje: 'Sin permisos' },
                { status: 403, statusText: 'Forbidden' }
            );

            await promesa;

            expect(perfil.error).toContain(
                'No tienes autorización'
            );
        }
    );

    it('debe manejar errores internos HTTP 500',
        async () => {
            spyOn(console, 'error');

            const promesa = perfil.guardar();

            httpMock.expectOne('/api/usuarios/7').flush(
                { mensaje: 'Error interno' },
                { status: 500, statusText: 'Server Error' }
            );

            await promesa;

            expect(perfil.error).toContain(
                'No se pudo actualizar el perfil'
            );
            expect(perfil.guardando).toBeFalse();
        }
    );

    it('debe impedir actualizaciones simultaneas',
        async () => {
            perfil.guardando = true;

            await perfil.guardar();

            httpMock.expectNone('/api/usuarios/7');
        }
    );
});
