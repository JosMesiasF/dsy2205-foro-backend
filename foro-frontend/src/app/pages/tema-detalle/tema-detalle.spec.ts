
import { TestBed } from '@angular/core/testing';
import { signal, WritableSignal } from '@angular/core';
import {
    ActivatedRoute,
    Router,
    convertToParamMap
} from '@angular/router';
import { provideHttpClient } from '@angular/common/http';
import {
    HttpTestingController,
    provideHttpClientTesting
} from '@angular/common/http/testing';
import { of } from 'rxjs';

import { TemaDetalle } from './tema-detalle';
import { Auth, Usuario } from '../../services/auth';
import { Foro, Tema, Comentario } from '../../services/foro';

describe('NEXO - Detalle de publicaciones', () => {
    let componente: TemaDetalle;
    let httpMock: HttpTestingController;

    let usuarioActual: WritableSignal<Usuario | null>;
    let temas: WritableSignal<Tema[]>;
    let comentarios: WritableSignal<Comentario[]>;

    let autorizacion: jasmine.Spy;
    let navegar: jasmine.Spy;

    const usuario: Usuario = {
        id: 7,
        nombre: 'Usuario NEXO',
        correo: 'usuario@ejemplo.cl',
        rol: 'USER'
    };

    const temaOriginal: Tema = {
        id: 10,
        titulo: 'Tema original NEXO',
        contenido: 'Contenido original de la publicacion',
        categoriaId: 1,
        autorId: 7,
        autor: 'Usuario NEXO',
        fecha: '08-12-2026'
    };

    const comentarioApi = {
        id: 20,
        temaId: 10,
        contenido: 'Comentario original',
        usuarioId: 7,
        fechaCreacion: '2026-12-08T12:00:00'
    };

    beforeEach(async () => {
        usuarioActual = signal<Usuario | null>({ ...usuario });
        temas = signal<Tema[]>([{ ...temaOriginal }]);
        comentarios = signal<Comentario[]>([]);

        autorizacion = jasmine.createSpy('obtenerAutorizacion')
            .and.returnValue('Basic credenciales');

        navegar = jasmine.createSpy('navigateByUrl')
            .and.resolveTo(true);

        const parametros = convertToParamMap({ id: '10' });

        TestBed.configureTestingModule({
            providers: [
                provideHttpClient(),
                provideHttpClientTesting(),
                {
                    provide: ActivatedRoute,
                    useValue: {
                        snapshot: { paramMap: parametros },
                        paramMap: of(parametros)
                    }
                },
                {
                    provide: Router,
                    useValue: { navigateByUrl: navegar }
                },
                {
                    provide: Auth,
                    useValue: {
                        usuarioActual,
                        obtenerAutorizacion: autorizacion
                    }
                },
                {
                    provide: Foro,
                    useValue: {
                        temas,
                        comentarios,
                        categorias: [
                            { id: 1, nombre: 'Tecnología', descripcion: 'Software' },
                            { id: 2, nombre: 'General', descripcion: 'General' }
                        ],
                        obtenerTema: (id: number) =>
                            temas().find(t => t.id === id)
                    }
                }
            ]
        });

        httpMock = TestBed.inject(HttpTestingController);

        spyOn(window, 'alert');
        spyOn(window, 'confirm').and.returnValue(true);

        // El constructor carga comentarios inmediatamente.
        componente = TestBed.runInInjectionContext(
            () => new TemaDetalle()
        );

        const cargaInicial = httpMock.expectOne(
            '/api/comentarios?temaId=10'
        );

        expect(cargaInicial.request.method).toBe('GET');
        cargaInicial.flush([comentarioApi]);

        await Promise.resolve();
    });

    afterEach(() => {
        httpMock.verify();
    });

    it('debe cargar el tema y sus comentarios', () => {
        expect(componente.id).toBe(10);
        expect(componente.tema?.titulo).toBe('Tema original NEXO');

        expect(comentarios().length).toBe(1);
        expect(comentarios()[0].contenido).toBe('Comentario original');
        expect(comentarios()[0].autorId).toBe(7);
    });

    it('debe comprobar los permisos del autor', () => {
        expect(componente.puedeEliminar(7)).toBeTrue();
        expect(componente.puedeModificarTema(7)).toBeTrue();

        expect(componente.puedeEliminar(99)).toBeFalse();
        expect(componente.puedeModificarTema(99)).toBeFalse();
    });

    it('debe redirigir al login si intenta comentar sin sesion',
        async () => {
            usuarioActual.set(null);

            await componente.comentar();

            expect(navegar).toHaveBeenCalledWith('/login');
            httpMock.expectNone('/api/comentarios');
        }
    );

    it('debe validar la longitud del comentario', async () => {
        componente.nuevoComentario = 'a';

        await componente.comentar();

        expect(window.alert).toHaveBeenCalled();

        componente.nuevoComentario = 'a'.repeat(2001);

        await componente.comentar();

        expect(window.alert).toHaveBeenCalledTimes(2);
        httpMock.expectNone('/api/comentarios');
    });

    it('debe publicar un comentario mediante la API',
        async () => {
            componente.nuevoComentario = '  Nuevo comentario NEXO  ';

            const promesa = componente.comentar();

            const peticion = httpMock.expectOne('/api/comentarios');

            expect(peticion.request.method).toBe('POST');
            expect(peticion.request.body).toEqual({
                temaId: 10,
                contenido: 'Nuevo comentario NEXO'
            });

            expect(
                peticion.request.headers.get('Authorization')
            ).toBe('Basic credenciales');

            peticion.flush({ id: 21 });

            await Promise.resolve();

            const recarga = httpMock.expectOne(
                '/api/comentarios?temaId=10'
            );

            recarga.flush([
                comentarioApi,
                {
                    ...comentarioApi,
                    id: 21,
                    contenido: 'Nuevo comentario NEXO'
                }
            ]);

            await promesa;

            expect(componente.nuevoComentario).toBe('');
            expect(comentarios().length).toBe(2);
        }
    );

    it('debe informar errores al publicar comentarios',
        async () => {
            spyOn(console, 'error');

            componente.nuevoComentario = 'Comentario de prueba';

            const promesa = componente.comentar();

            httpMock.expectOne('/api/comentarios').flush(
                { mensaje: 'Error interno' },
                { status: 500, statusText: 'Server Error' }
            );

            await promesa;

            expect(window.alert).toHaveBeenCalled();
            expect(componente.nuevoComentario)
                .toBe('Comentario de prueba');
        }
    );

    it('debe impedir borrar comentarios de otros usuarios',
        async () => {
            usuarioActual.set({ ...usuario, id: 99 });

            await componente.eliminarComentario(20);

            expect(window.alert).toHaveBeenCalled();
            httpMock.expectNone('/api/comentarios/20');
        }
    );

    it('debe respetar la cancelacion de eliminacion',
        async () => {
            (window.confirm as jasmine.Spy).and.returnValue(false);

            await componente.eliminarComentario(20);

            httpMock.expectNone('/api/comentarios/20');
            expect(comentarios().length).toBe(1);
        }
    );

    it('debe eliminar un comentario mediante DELETE',
        async () => {
            const promesa = componente.eliminarComentario(20);

            const peticion = httpMock.expectOne(
                '/api/comentarios/20'
            );

            expect(peticion.request.method).toBe('DELETE');
            expect(
                peticion.request.headers.get('Authorization')
            ).toBe('Basic credenciales');

            peticion.flush(null, {
                status: 204,
                statusText: 'No Content'
            });

            await Promise.resolve();

            httpMock.expectOne(
                '/api/comentarios?temaId=10'
            ).flush([]);

            await promesa;

            expect(comentarios().length).toBe(0);
        }
    );

    it('debe iniciar la edicion de un comentario propio', () => {
        componente.iniciarEdicionComentario(20);

        expect(componente.editandoComentarioId).toBe(20);
        expect(componente.comentarioEditado)
            .toBe('Comentario original');
    });

    it('no debe editar comentarios de otro usuario', () => {
        usuarioActual.set({ ...usuario, id: 99 });

        componente.iniciarEdicionComentario(20);

        expect(componente.editandoComentarioId).toBeNull();
    });

    it('debe validar el comentario antes de editarlo',
        async () => {
            componente.iniciarEdicionComentario(20);
            componente.comentarioEditado = 'a';

            await componente.guardarComentario();

            expect(window.alert).toHaveBeenCalled();
            httpMock.expectNone('/api/comentarios/20');
        }
    );

    it('debe guardar la edicion de un comentario',
        async () => {
            componente.iniciarEdicionComentario(20);
            componente.comentarioEditado = '  Comentario actualizado  ';

            const promesa = componente.guardarComentario();

            const peticion = httpMock.expectOne(
                '/api/comentarios/20'
            );

            expect(peticion.request.method).toBe('PUT');
            expect(peticion.request.body).toEqual({
                contenido: 'Comentario actualizado'
            });

            peticion.flush({ id: 20 });

            await Promise.resolve();

            httpMock.expectOne(
                '/api/comentarios?temaId=10'
            ).flush([{
                ...comentarioApi,
                contenido: 'Comentario actualizado'
            }]);

            await promesa;

            expect(componente.editandoComentarioId).toBeNull();
            expect(comentarios()[0].contenido)
                .toBe('Comentario actualizado');
        }
    );

    it('debe iniciar la edicion de una publicacion propia', () => {
        componente.iniciarEdicionTema();

        expect(componente.editandoTema).toBeTrue();
        expect(componente.tituloEditado)
            .toBe('Tema original NEXO');
        expect(componente.categoriaEditada).toBe(1);
    });

    it('no debe permitir editar publicaciones ajenas', () => {
        usuarioActual.set({ ...usuario, id: 99 });

        componente.iniciarEdicionTema();

        expect(componente.editandoTema).toBeFalse();
    });

    it('debe validar los campos antes de guardar un tema',
        async () => {
            componente.iniciarEdicionTema();
            componente.tituloEditado = 'ABC';

            await componente.guardarTema();

            expect(window.alert).toHaveBeenCalled();
            httpMock.expectNone('/api/temas/10');
        }
    );

    it('debe actualizar una publicacion con PUT',
        async () => {
            componente.iniciarEdicionTema();
            componente.tituloEditado = '  Tema actualizado  ';
            componente.contenidoEditado =
                '  Contenido nuevo suficientemente largo  ';
            componente.categoriaEditada = 2;

            const promesa = componente.guardarTema();

            const peticion = httpMock.expectOne('/api/temas/10');

            expect(peticion.request.method).toBe('PUT');
            expect(peticion.request.body).toEqual({
                titulo: 'Tema actualizado',
                contenido: 'Contenido nuevo suficientemente largo',
                categoriaId: 2
            });

            peticion.flush({ id: 10 });

            await promesa;

            expect(temas()[0].titulo).toBe('Tema actualizado');
            expect(temas()[0].categoriaId).toBe(2);
            expect(componente.editandoTema).toBeFalse();
            expect(componente.guardandoTema).toBeFalse();
            expect(window.alert).toHaveBeenCalled();
        }
    );

    it('debe manejar errores al actualizar publicaciones',
        async () => {
            spyOn(console, 'error');

            componente.iniciarEdicionTema();

            const promesa = componente.guardarTema();

            httpMock.expectOne('/api/temas/10').flush(
                { mensaje: 'Error interno' },
                { status: 500, statusText: 'Server Error' }
            );

            await promesa;

            expect(componente.guardandoTema).toBeFalse();
            expect(temas()[0].titulo).toBe('Tema original NEXO');
            expect(window.alert).toHaveBeenCalled();
        }
    );

    it('no debe eliminar publicaciones de otro usuario',
        async () => {
            usuarioActual.set({ ...usuario, id: 99 });

            await componente.eliminarTema();

            httpMock.expectNone('/api/temas/10');
            expect(window.alert).toHaveBeenCalled();
        }
    );

    it('debe permitir cancelar la eliminacion del tema',
        async () => {
            (window.confirm as jasmine.Spy).and.returnValue(false);

            await componente.eliminarTema();

            httpMock.expectNone('/api/temas/10');
            expect(temas().length).toBe(1);
        }
    );

    it('debe eliminar el tema y actualizar los listados',
        async () => {
            const promesa = componente.eliminarTema();

            const peticion = httpMock.expectOne('/api/temas/10');

            expect(peticion.request.method).toBe('DELETE');
            expect(
                peticion.request.headers.get('Authorization')
            ).toBe('Basic credenciales');

            peticion.flush(null, {
                status: 204,
                statusText: 'No Content'
            });

            await promesa;

            expect(temas().length).toBe(0);
            expect(comentarios().length).toBe(0);
            expect(navegar).toHaveBeenCalledWith('/temas');
            expect(componente.eliminandoTema).toBeFalse();
        }
    );

    it('debe conservar el tema si DELETE falla',
        async () => {
            spyOn(console, 'error');

            const promesa = componente.eliminarTema();

            httpMock.expectOne('/api/temas/10').flush(
                { mensaje: 'Forbidden' },
                { status: 403, statusText: 'Forbidden' }
            );

            await promesa;

            expect(temas().length).toBe(1);
            expect(componente.eliminandoTema).toBeFalse();
            expect(window.alert).toHaveBeenCalled();
            expect(navegar).not.toHaveBeenCalled();
        }
    );

    it('debe impedir guardar o eliminar dos veces a la vez',
        async () => {
            componente.guardandoTema = true;
            componente.eliminandoTema = true;

            await componente.guardarTema();
            await componente.eliminarTema();

            httpMock.expectNone('/api/temas/10');
        }
    );
});
