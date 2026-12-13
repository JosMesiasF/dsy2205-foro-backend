
import { TestBed } from '@angular/core/testing';
import { signal } from '@angular/core';
import { Router } from '@angular/router';
import { provideHttpClient } from '@angular/common/http';

import {
    HttpTestingController,
    provideHttpClientTesting
} from '@angular/common/http/testing';

import { CrearTema } from './crear-tema';
import { Auth, Usuario } from '../../services/auth';
import { Foro } from '../../services/foro';

describe('NEXO - Crear publicaciones', () => {
    let componente: CrearTema;
    let httpMock: HttpTestingController;

    let usuarioActual: ReturnType<
        typeof signal<Usuario | null>
    >;

    let obtenerAutorizacion: jasmine.Spy;
    let cargarTemas: jasmine.Spy;
    let navegar: jasmine.Spy;

    const usuario: Usuario = {
        id: 2,
        nombre: 'Usuario de Prueba',
        correo: 'prueba@prueba.cl',
        rol: 'USER'
    };

    beforeEach(() => {
        usuarioActual = signal<Usuario | null>(usuario);

        obtenerAutorizacion = jasmine
            .createSpy('obtenerAutorizacion')
            .and.returnValue('Basic credenciales');

        cargarTemas = jasmine.createSpy('cargarTemas');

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
                        obtenerAutorizacion
                    }
                },
                {
                    provide: Foro,
                    useValue: {
                        categorias: [
                            {
                                id: 1,
                                nombre: 'Tecnología',
                                descripcion: 'Programación'
                            },
                            {
                                id: 2,
                                nombre: 'Videojuegos',
                                descripcion: 'Juegos'
                            }
                        ],
                        cargarTemas
                    }
                },
                {
                    provide: Router,
                    useValue: { navigateByUrl: navegar }
                }
            ]
        });

        componente = TestBed.runInInjectionContext(
            () => new CrearTema()
        );

        httpMock = TestBed.inject(HttpTestingController);

        componente.titulo = '  Publicacion NEXO  ';
        componente.contenido = '  Contenido de prueba suficiente  ';
        componente.categoriaId = 1;
    });

    afterEach(() => {
        httpMock.verify();
    });

    it('debe exigir iniciar sesion', async () => {
        usuarioActual.set(null);

        await componente.publicar();

        expect(componente.error).toContain(
            'Debes iniciar sesión'
        );

        httpMock.expectNone('/api/temas');
    });

    it('debe exigir credenciales de autorizacion', async () => {
        obtenerAutorizacion.and.returnValue(null);

        await componente.publicar();

        expect(componente.error).toContain(
            'Debes iniciar sesión'
        );

        httpMock.expectNone('/api/temas');
    });

    it('debe rechazar un titulo demasiado corto', async () => {
        componente.titulo = 'Hola';

        await componente.publicar();

        expect(componente.error).toContain(
            'Completa correctamente'
        );

        httpMock.expectNone('/api/temas');
    });

    it('debe rechazar contenido demasiado corto', async () => {
        componente.contenido = 'Corto';

        await componente.publicar();

        expect(componente.error).toContain(
            'Completa correctamente'
        );

        httpMock.expectNone('/api/temas');
    });

    it('debe exigir una categoria valida', async () => {
        componente.categoriaId = null;

        await componente.publicar();

        expect(componente.error).toContain(
            'Completa correctamente'
        );

        componente.categoriaId = 999;

        await componente.publicar();

        expect(componente.error).toContain(
            'Completa correctamente'
        );

        httpMock.expectNone('/api/temas');
    });

    it('debe publicar usando la API de Spring Boot', async () => {
        const promesa = componente.publicar();

        const peticion = httpMock.expectOne('/api/temas');

        expect(peticion.request.method).toBe('POST');

        expect(peticion.request.body).toEqual({
            titulo: 'Publicacion NEXO',
            contenido: 'Contenido de prueba suficiente',
            categoriaId: 1
        });

        expect(
            peticion.request.headers.get('Authorization')
        ).toBe('Basic credenciales');

        peticion.flush({
            id: 100,
            titulo: 'Publicacion NEXO'
        });

        await promesa;

        expect(cargarTemas).toHaveBeenCalled();
        expect(navegar).toHaveBeenCalledWith('/temas');
        expect(componente.publicando).toBeFalse();
        expect(componente.error).toBe('');
    });

    it('debe manejar errores del backend', async () => {
        spyOn(console, 'error');

        const promesa = componente.publicar();

        const peticion = httpMock.expectOne('/api/temas');

        peticion.flush(
            { mensaje: 'Error interno' },
            { status: 500, statusText: 'Server Error' }
        );

        await promesa;

        expect(componente.error).toContain(
            'No se pudo guardar'
        );

        expect(cargarTemas).not.toHaveBeenCalled();
        expect(navegar).not.toHaveBeenCalled();
        expect(componente.publicando).toBeFalse();
    });

    it('debe impedir publicaciones duplicadas', async () => {
        componente.publicando = true;

        await componente.publicar();

        httpMock.expectNone('/api/temas');
        expect(cargarTemas).not.toHaveBeenCalled();
    });
});
