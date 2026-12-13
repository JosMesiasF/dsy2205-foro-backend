
import { TestBed } from '@angular/core/testing';
import { provideHttpClient } from '@angular/common/http';
import {
    HttpTestingController,
    provideHttpClientTesting
} from '@angular/common/http/testing';

import { Foro } from './foro';

describe('Foro - Publicaciones NEXO', () => {
    let foro: Foro;
    let httpMock: HttpTestingController;

    const temaApi = {
        id: 10,
        titulo: 'Tema de prueba',
        contenido: 'Contenido de prueba NEXO',
        categoriaId: 1,
        usuarioId: 2,
        fechaCreacion: '2026-12-08T12:00:00'
    };

    beforeEach(() => {
        localStorage.removeItem('foro_comentarios');

        TestBed.configureTestingModule({
            providers: [
                provideHttpClient(),
                provideHttpClientTesting()
            ]
        });

        foro = TestBed.inject(Foro);
        httpMock = TestBed.inject(HttpTestingController);
    });

    afterEach(() => {
        httpMock.verify();
        localStorage.removeItem('foro_comentarios');
    });

    it('debe consultar las publicaciones en la API', () => {
        const peticion = httpMock.expectOne('/api/temas');

        expect(peticion.request.method).toBe('GET');
        expect(foro.cargandoTemas()).toBeTrue();

        peticion.flush([temaApi]);

        expect(foro.cargandoTemas()).toBeFalse();
        expect(foro.errorTemas()).toBe('');
        expect(foro.temas().length).toBe(1);
        expect(foro.temas()[0].titulo).toBe('Tema de prueba');
        expect(foro.temas()[0].autorId).toBe(2);
    });

    it('debe manejar errores al consultar Oracle', () => {
        spyOn(console, 'error');

        const peticion = httpMock.expectOne('/api/temas');

        peticion.flush(
            { mensaje: 'Error interno' },
            { status: 500, statusText: 'Server Error' }
        );

        expect(foro.cargandoTemas()).toBeFalse();
        expect(foro.temas().length).toBe(0);
        expect(foro.errorTemas()).toContain(
            'No se pudieron cargar'
        );
    });

    it('debe buscar publicaciones por ID', () => {
        httpMock.expectOne('/api/temas').flush([temaApi]);

        expect(foro.obtenerTema(10)?.titulo)
            .toBe('Tema de prueba');

        expect(foro.obtenerTema(999)).toBeUndefined();
    });

    it('debe consultar las categorias', () => {
        httpMock.expectOne('/api/temas').flush([]);

        expect(foro.categorias.length).toBe(5);
        expect(foro.nombreCategoria(1)).toBe('Tecnología');
        expect(foro.nombreCategoria(999)).toBe('Sin categoría');
    });

    it('debe filtrar comentarios por publicacion', () => {
        httpMock.expectOne('/api/temas').flush([]);

        foro.comentarios.set([
            {
                id: 1,
                temaId: 10,
                contenido: 'Comentario A',
                autorId: 2,
                autor: 'Usuario 2',
                fecha: '08-12-2026'
            },
            {
                id: 2,
                temaId: 20,
                contenido: 'Comentario B',
                autorId: 3,
                autor: 'Usuario 3',
                fecha: '08-12-2026'
            }
        ]);

        const resultado = foro.comentariosDe(10);

        expect(resultado.length).toBe(1);
        expect(resultado[0].contenido).toBe('Comentario A');
    });
});
