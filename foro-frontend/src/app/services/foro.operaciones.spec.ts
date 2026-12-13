
import { TestBed } from '@angular/core/testing';
import { provideHttpClient } from '@angular/common/http';
import {
    HttpTestingController,
    provideHttpClientTesting
} from '@angular/common/http/testing';

import { Foro } from './foro';
import type { Usuario } from './auth';

describe('NEXO - Operaciones del servicio Foro', () => {
    let foro: Foro;
    let httpMock: HttpTestingController;

    const autor: Usuario = {
        id: 2,
        nombre: 'Usuario Autor',
        correo: 'autor@nexo.cl',
        rol: 'USER'
    };

    const otroUsuario: Usuario = {
        id: 3,
        nombre: 'Otro Usuario',
        correo: 'otro@nexo.cl',
        rol: 'USER'
    };

    const administrador: Usuario = {
        id: 1,
        nombre: 'Administrador',
        correo: 'admin@nexo.cl',
        rol: 'ADMIN'
    };

    const temaApi = {
        id: 10,
        titulo: 'Tema original',
        contenido: 'Contenido original de prueba',
        categoriaId: 1,
        usuarioId: 2,
        fechaCreacion: '2026-12-08T12:00:00'
    };

    const comentario = {
        id: 1,
        temaId: 10,
        contenido: 'Comentario original',
        autorId: 2,
        autor: 'Usuario Autor',
        fecha: '08-12-2026'
    };

    beforeEach(() => {
        localStorage.removeItem('foro_temas');
        localStorage.removeItem('foro_comentarios');

        TestBed.configureTestingModule({
            providers: [
                Foro,
                provideHttpClient(),
                provideHttpClientTesting()
            ]
        });

        httpMock = TestBed.inject(HttpTestingController);
    });

    afterEach(() => {
        httpMock.verify();
        localStorage.removeItem('foro_temas');
        localStorage.removeItem('foro_comentarios');
    });

    function iniciar(
        temas: typeof temaApi[] = [temaApi]
    ): void {
        foro = TestBed.inject(Foro);

        httpMock.expectOne('/api/temas').flush(temas);
    }

    // -----------------------------------------
    // CARGA Y ALMACENAMIENTO
    // -----------------------------------------

    it('debe aceptar publicaciones sin fecha', () => {
        iniciar([
            { ...temaApi, fechaCreacion: '' }
        ]);

        expect(foro.temas()[0].fecha).toBe('');
        expect(foro.cargandoTemas()).toBeFalse();
    });

    it('debe recuperar comentarios guardados', () => {
        localStorage.setItem(
            'foro_comentarios',
            JSON.stringify([comentario])
        );

        iniciar();

        expect(foro.comentarios().length).toBe(1);
        expect(foro.comentarios()[0].id).toBe(1);
    });

    it('debe manejar datos locales incorrectos', () => {
        localStorage.setItem(
            'foro_comentarios',
            '{json-invalido'
        );

        iniciar();

        expect(foro.comentarios()).toEqual([]);
    });

    it('debe ignorar datos locales que no son listas', () => {
        localStorage.setItem(
            'foro_comentarios',
            JSON.stringify({ id: 1 })
        );

        iniciar();

        expect(foro.comentarios()).toEqual([]);
    });

    // -----------------------------------------
    // PUBLICACIONES LOCALES
    // -----------------------------------------

    it('debe crear una publicacion con datos validos', () => {
        iniciar([]);

        const id = foro.publicar(
            '  Mi nuevo tema  ',
            '  Contenido de prueba  ',
            2,
            autor
        );

        expect(id).toBe(1);
        expect(foro.temas().length).toBe(1);

        expect(foro.temas()[0].titulo)
            .toBe('Mi nuevo tema');

        expect(foro.temas()[0].contenido)
            .toBe('Contenido de prueba');

        expect(foro.temas()[0].autorId).toBe(2);
    });

    it('debe generar un ID mayor al existente', () => {
        iniciar();

        const id = foro.publicar(
            'Segundo tema',
            'Contenido del segundo tema',
            1,
            autor
        );

        expect(id).toBe(11);
        expect(foro.temas().length).toBe(2);
    });

    it('debe guardar las publicaciones en almacenamiento local', () => {
        iniciar([]);

        foro.publicar(
            'Tema almacenado',
            'Contenido almacenado en navegador',
            1,
            autor
        );

        const guardados = JSON.parse(
            localStorage.getItem('foro_temas') ?? '[]'
        );

        expect(guardados.length).toBe(1);
        expect(guardados[0].titulo).toBe('Tema almacenado');
    });

    // -----------------------------------------
    // COMENTARIOS LOCALES
    // -----------------------------------------

    it('debe agregar un comentario a un tema existente', () => {
        iniciar();

        foro.comentar(
            10,
            '  Mi primer comentario  ',
            autor
        );

        expect(foro.comentarios().length).toBe(1);

        expect(foro.comentarios()[0].contenido)
            .toBe('Mi primer comentario');

        expect(foro.comentarios()[0].autorId).toBe(2);
    });

    it('no debe comentar un tema inexistente', () => {
        iniciar();

        foro.comentar(
            999,
            'Comentario de prueba',
            autor
        );

        expect(foro.comentarios().length).toBe(0);
    });

    it('no debe aceptar comentarios vacios', () => {
        iniciar();

        foro.comentar(10, '   ', autor);

        expect(foro.comentarios().length).toBe(0);
    });

    it('debe incrementar el ID del comentario', () => {
        iniciar();

        foro.comentarios.set([
            { ...comentario, id: 5 }
        ]);

        foro.comentar(
            10,
            'Segundo comentario',
            autor
        );

        expect(foro.comentarios()[1].id).toBe(6);
    });

    // -----------------------------------------
    // ELIMINAR PUBLICACIONES
    // -----------------------------------------

    it('no debe eliminar un tema inexistente', () => {
        iniciar();

        expect(
            foro.eliminarTema(999, autor)
        ).toBeFalse();
    });

    it('no debe eliminar temas de otros usuarios', () => {
        iniciar();

        expect(
            foro.eliminarTema(10, otroUsuario)
        ).toBeFalse();

        expect(foro.temas().length).toBe(1);
    });

    it('debe permitir eliminar el tema propio', () => {
        iniciar();

        foro.comentarios.set([comentario]);

        expect(
            foro.eliminarTema(10, autor)
        ).toBeTrue();

        expect(foro.temas().length).toBe(0);
        expect(foro.comentarios().length).toBe(0);
    });

    it('debe permitir al administrador eliminar temas', () => {
        iniciar();

        expect(
            foro.eliminarTema(10, administrador)
        ).toBeTrue();

        expect(foro.obtenerTema(10)).toBeUndefined();
    });

    // -----------------------------------------
    // ELIMINAR COMENTARIOS
    // -----------------------------------------

    it('no debe eliminar comentarios inexistentes', () => {
        iniciar();

        expect(
            foro.eliminarComentario(999, autor)
        ).toBeFalse();
    });

    it('no debe eliminar comentarios ajenos', () => {
        iniciar();

        foro.comentarios.set([comentario]);

        expect(
            foro.eliminarComentario(1, otroUsuario)
        ).toBeFalse();

        expect(foro.comentarios().length).toBe(1);
    });

    it('debe permitir eliminar comentarios propios', () => {
        iniciar();

        foro.comentarios.set([comentario]);

        expect(
            foro.eliminarComentario(1, autor)
        ).toBeTrue();

        expect(foro.comentarios().length).toBe(0);
    });

    it('debe permitir al administrador eliminar comentarios', () => {
        iniciar();

        foro.comentarios.set([comentario]);

        expect(
            foro.eliminarComentario(1, administrador)
        ).toBeTrue();

        expect(foro.comentarios().length).toBe(0);
    });

    // -----------------------------------------
    // EDITAR PUBLICACIONES
    // -----------------------------------------

    it('no debe editar publicaciones inexistentes', () => {
        iniciar();

        expect(
            foro.editarTema(
                999,
                'Titulo actualizado',
                'Contenido actualizado valido',
                1,
                autor
            )
        ).toBeFalse();
    });

    it('no debe editar publicaciones de otros usuarios', () => {
        iniciar();

        expect(
            foro.editarTema(
                10,
                'Titulo actualizado',
                'Contenido actualizado valido',
                1,
                otroUsuario
            )
        ).toBeFalse();
    });

    it('debe rechazar publicaciones con datos invalidos', () => {
        iniciar();

        expect(
            foro.editarTema(
                10,
                'ABC',
                'Contenido actualizado valido',
                1,
                autor
            )
        ).toBeFalse();

        expect(
            foro.editarTema(
                10,
                'Titulo actualizado',
                'Corto',
                1,
                autor
            )
        ).toBeFalse();

        expect(
            foro.editarTema(
                10,
                'Titulo actualizado',
                'Contenido actualizado valido',
                999,
                autor
            )
        ).toBeFalse();
    });

    it('debe permitir actualizar un tema propio', () => {
        iniciar();

        const resultado = foro.editarTema(
            10,
            '  Titulo actualizado  ',
            '  Contenido actualizado valido  ',
            3,
            autor
        );

        expect(resultado).toBeTrue();

        expect(foro.obtenerTema(10)?.titulo)
            .toBe('Titulo actualizado');

        expect(foro.obtenerTema(10)?.categoriaId)
            .toBe(3);
    });

    it('debe permitir al administrador editar temas ajenos', () => {
        iniciar();

        const resultado = foro.editarTema(
            10,
            'Titulo administrativo',
            'Contenido administrativo actualizado',
            2,
            administrador
        );

        expect(resultado).toBeTrue();
        expect(foro.obtenerTema(10)?.titulo)
            .toBe('Titulo administrativo');
    });

    // -----------------------------------------
    // EDITAR COMENTARIOS
    // -----------------------------------------

    it('no debe editar comentarios inexistentes', () => {
        iniciar();

        expect(
            foro.editarComentario(
                999,
                'Comentario nuevo',
                autor
            )
        ).toBeFalse();
    });

    it('no debe editar comentarios ajenos', () => {
        iniciar();

        foro.comentarios.set([comentario]);

        expect(
            foro.editarComentario(
                1,
                'Comentario actualizado',
                otroUsuario
            )
        ).toBeFalse();
    });

    it('no debe aceptar comentarios demasiado cortos', () => {
        iniciar();

        foro.comentarios.set([comentario]);

        expect(
            foro.editarComentario(1, 'A', autor)
        ).toBeFalse();
    });

    it('debe permitir editar un comentario propio', () => {
        iniciar();

        foro.comentarios.set([comentario]);

        expect(
            foro.editarComentario(
                1,
                '  Comentario actualizado  ',
                autor
            )
        ).toBeTrue();

        expect(foro.comentarios()[0].contenido)
            .toBe('Comentario actualizado');
    });

    it('debe permitir al administrador editar comentarios', () => {
        iniciar();

        foro.comentarios.set([comentario]);

        expect(
            foro.editarComentario(
                1,
                'Actualizado por administrador',
                administrador
            )
        ).toBeTrue();

        expect(foro.comentarios()[0].contenido)
            .toBe('Actualizado por administrador');
    });
});
