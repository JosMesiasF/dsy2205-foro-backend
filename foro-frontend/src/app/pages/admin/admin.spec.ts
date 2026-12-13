
import { TestBed } from '@angular/core/testing';
import { signal } from '@angular/core';
import { provideHttpClient } from '@angular/common/http';
import {
    HttpTestingController,
    provideHttpClientTesting
} from '@angular/common/http/testing';

import { Admin } from './admin';
import { Auth, Usuario } from '../../services/auth';
import { Foro, Tema, Comentario } from '../../services/foro';

describe('NEXO - Administracion', () => {
    let componente: Admin;
    let httpMock: HttpTestingController;

    const administrador: Usuario = {
        id: 1,
        nombre: 'Administrador',
        correo: 'admin.foro@example.com',
        rol: 'ADMIN'
    };

    const usuarioNormal: Usuario = {
        id: 2,
        nombre: 'Usuario Normal',
        correo: 'prueba@prueba.cl',
        rol: 'USER'
    };

    let authMock: {
        usuarioActual: ReturnType<typeof signal<Usuario | null>>;
        obtenerAutorizacion: jasmine.Spy;
    };

    let foroMock: {
        temas: ReturnType<typeof signal<Tema[]>>;
        comentarios: ReturnType<typeof signal<Comentario[]>>;
    };

    beforeEach(() => {
        authMock = {
            usuarioActual: signal<Usuario | null>(administrador),
            obtenerAutorizacion: jasmine.createSpy(
                'obtenerAutorizacion'
            ).and.returnValue('Basic prueba')
        };

        foroMock = {
            temas: signal<Tema[]>([{
                id: 10,
                titulo: 'Publicacion de prueba',
                contenido: 'Contenido temporal',
                categoriaId: 1,
                autorId: 2,
                autor: 'Usuario Normal',
                fecha: '08-12-2026'
            }]),

            comentarios: signal<Comentario[]>([{
                id: 20,
                temaId: 10,
                contenido: 'Comentario de prueba',
                autorId: 2,
                autor: 'Usuario Normal',
                fecha: '08-12-2026'
            }])
        };

        TestBed.configureTestingModule({
            providers: [
                provideHttpClient(),
                provideHttpClientTesting(),
                { provide: Auth, useValue: authMock },
                { provide: Foro, useValue: foroMock }
            ]
        });

        // Evitar la carga inicial para probar cada metodo
        // de manera independiente.
        spyOn(Admin.prototype, 'cargarDatos')
            .and.returnValue(Promise.resolve());

        componente = TestBed.runInInjectionContext(
            () => new Admin()
        );

        httpMock = TestBed.inject(HttpTestingController);
    });

    afterEach(() => {
        httpMock.verify();
    });

    it('debe eliminar un tema usando moderacion-service',
        async () => {
            spyOn(window, 'confirm').and.returnValue(true);
            spyOn(window, 'alert');

            const promesa = componente.eliminarTema(10);

            const peticion = httpMock.expectOne(
                '/api/moderacion/temas/10'
            );

            expect(peticion.request.method).toBe('DELETE');
            expect(
                peticion.request.headers.get('Authorization')
            ).toBe('Basic prueba');

            peticion.flush(null, {
                status: 204,
                statusText: 'No Content'
            });

            await promesa;

            expect(foroMock.temas().length).toBe(0);
            expect(foroMock.comentarios().length).toBe(0);
        }
    );

    it('debe eliminar comentarios usando moderacion-service',
        async () => {
            spyOn(window, 'confirm').and.returnValue(true);
            spyOn(window, 'alert');

            const promesa = componente.eliminarComentario(20);

            const peticion = httpMock.expectOne(
                '/api/moderacion/comentarios/20'
            );

            expect(peticion.request.method).toBe('DELETE');

            peticion.flush(null, {
                status: 204,
                statusText: 'No Content'
            });

            await promesa;

            expect(foroMock.comentarios().length).toBe(0);
        }
    );

    it('no debe eliminar cuando el administrador cancela',
        async () => {
            spyOn(window, 'confirm').and.returnValue(false);

            await componente.eliminarTema(10);

            httpMock.expectNone(
                '/api/moderacion/temas/10'
            );

            expect(foroMock.temas().length).toBe(1);
        }
    );

    it('debe rechazar operaciones de un usuario USER',
        async () => {
            authMock.usuarioActual.set(usuarioNormal);
            spyOn(window, 'alert');

            await componente.eliminarTema(10);

            httpMock.expectNone(
                '/api/moderacion/temas/10'
            );

            expect(foroMock.temas().length).toBe(1);
            expect(window.alert).toHaveBeenCalled();
        }
    );

    it('debe conservar el contenido si el servidor responde 403',
        async () => {
            spyOn(window, 'confirm').and.returnValue(true);
            spyOn(window, 'alert');
            spyOn(console, 'error');

            const promesa = componente.eliminarComentario(20);

            const peticion = httpMock.expectOne(
                '/api/moderacion/comentarios/20'
            );

            peticion.flush(
                { mensaje: 'Forbidden' },
                { status: 403, statusText: 'Forbidden' }
            );

            await promesa;

            expect(foroMock.comentarios().length).toBe(1);
            expect(window.alert).toHaveBeenCalled();
        }
    );

    it('debe cargar usuarios y comentarios desde las APIs',
        async () => {
            const promesaUsuarios = componente.cargarUsuarios();

            const usuariosReq = httpMock.expectOne(
                '/api/usuarios'
            );

            expect(usuariosReq.request.method).toBe('GET');

            usuariosReq.flush([
                administrador,
                usuarioNormal
            ]);

            await promesaUsuarios;

            expect(componente.usuarios.length).toBe(2);

            const promesaComentarios =
                componente.cargarComentarios();

            const comentariosReq = httpMock.expectOne(
                '/api/comentarios'
            );

            expect(comentariosReq.request.method).toBe('GET');

            comentariosReq.flush([{
                id: 20,
                contenido: 'Comentario de prueba',
                temaId: 10,
                usuarioId: 2,
                fechaCreacion: '2026-12-08T12:00:00'
            }]);

            await promesaComentarios;

            expect(foroMock.comentarios().length).toBe(1);
            expect(foroMock.comentarios()[0].autor)
                .toBe('Usuario Normal');
        }
    );
});
