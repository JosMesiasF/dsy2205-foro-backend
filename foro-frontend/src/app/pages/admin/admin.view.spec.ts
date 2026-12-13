
import {
    ComponentFixture,
    TestBed
} from '@angular/core/testing';

import { signal, WritableSignal } from '@angular/core';
import { provideHttpClient } from '@angular/common/http';

import {
    HttpTestingController,
    provideHttpClientTesting
} from '@angular/common/http/testing';

import { Admin } from './admin';
import { Auth, Usuario } from '../../services/auth';
import { Foro, Tema, Comentario } from '../../services/foro';

describe('NEXO - Interfaz de Administracion', () => {
    let fixture: ComponentFixture<Admin>;
    let componente: Admin;
    let httpMock: HttpTestingController;

    let usuarioActual: WritableSignal<Usuario | null>;
    let temas: WritableSignal<Tema[]>;
    let comentarios: WritableSignal<Comentario[]>;

    const administrador: Usuario = {
        id: 1,
        nombre: 'Administrador NEXO',
        correo: 'admin@ejemplo.cl',
        rol: 'ADMIN'
    };

    const usuarioNormal: Usuario = {
        id: 2,
        nombre: 'Usuario Normal',
        correo: 'usuario@ejemplo.cl',
        rol: 'USER'
    };

    const tema: Tema = {
        id: 10,
        titulo: 'Publicacion de prueba NEXO',
        contenido: 'Contenido de la publicacion',
        categoriaId: 1,
        autorId: 2,
        autor: 'Usuario Normal',
        fecha: '08-12-2026'
    };

    const comentarioApi = {
        id: 20,
        contenido: 'Comentario para moderacion',
        temaId: 10,
        usuarioId: 2,
        fechaCreacion: '2026-12-08T12:00:00'
    };

    beforeEach(async () => {
        usuarioActual = signal<Usuario | null>({
            ...administrador
        });

        temas = signal<Tema[]>([{ ...tema }]);
        comentarios = signal<Comentario[]>([]);

        await TestBed.configureTestingModule({
            imports: [Admin],
            providers: [
                provideHttpClient(),
                provideHttpClientTesting(),
                {
                    provide: Auth,
                    useValue: {
                        usuarioActual,
                        obtenerAutorizacion: () => 'Basic credenciales'
                    }
                },
                {
                    provide: Foro,
                    useValue: {
                        temas,
                        comentarios
                    }
                }
            ]
        }).compileComponents();

        httpMock = TestBed.inject(HttpTestingController);

        spyOn(window, 'alert');
        spyOn(window, 'confirm').and.returnValue(true);

        // Evitar la carga automatica del constructor.
        // Cargaremos cada API de forma controlada.
        spyOn(Admin.prototype, 'cargarDatos')
            .and.returnValue(Promise.resolve());

        fixture = TestBed.createComponent(Admin);
        componente = fixture.componentInstance;

        // Simular GET /api/usuarios
        const cargaUsuarios = componente.cargarUsuarios();

        const peticionUsuarios = httpMock.expectOne(
            '/api/usuarios'
        );

        expect(peticionUsuarios.request.method).toBe('GET');

        peticionUsuarios.flush([
            administrador,
            usuarioNormal
        ]);

        await cargaUsuarios;

        // Simular GET /api/comentarios
        const cargaComentarios = componente.cargarComentarios();

        const peticionComentarios = httpMock.expectOne(
            '/api/comentarios'
        );

        expect(peticionComentarios.request.method).toBe('GET');

        peticionComentarios.flush([comentarioApi]);

        await cargaComentarios;

        fixture.detectChanges();
        await fixture.whenStable();
        fixture.detectChanges();
    });

    afterEach(() => {
        httpMock.verify();
    });

    function pantalla(): HTMLElement {
        return fixture.nativeElement as HTMLElement;
    }

    function tabla(indice: number): HTMLTableElement {
        return pantalla().querySelectorAll('table')[
            indice
        ] as HTMLTableElement;
    }

    function filas(indice: number): NodeListOf<HTMLTableRowElement> {
        return tabla(indice).querySelectorAll('tbody tr');
    }

    function botonEliminar(
        indiceTabla: number
    ): HTMLButtonElement {
        const boton = tabla(indiceTabla).querySelector(
            'tbody button'
        ) as HTMLButtonElement;

        if (!boton) {
            throw new Error(
                `No existe boton de eliminar en tabla ${indiceTabla}`
            );
        }

        return boton;
    }

    function actualizarVista(): void {
        fixture.changeDetectorRef.markForCheck();
        fixture.detectChanges();
    }

    it('debe mostrar el panel y sus indicadores', () => {
        expect(pantalla().querySelector('h1')?.textContent)
            .toContain('Panel de administración');

        const indicadores = Array.from(
            pantalla().querySelectorAll('.fs-2.fw-bold')
        ).map(elemento => elemento.textContent?.trim());

        expect(indicadores).toEqual([
            '2',
            '1',
            '1'
        ]);

        expect(tabla(0)).toBeTruthy();
        expect(tabla(1)).toBeTruthy();
        expect(tabla(2)).toBeTruthy();
    });

    it('debe mostrar usuarios y sus roles', () => {
        expect(filas(0).length).toBe(2);

        expect(tabla(0).textContent)
            .toContain('Administrador NEXO');

        expect(tabla(0).textContent)
            .toContain('Usuario Normal');

        const insignias = Array.from(
            tabla(0).querySelectorAll('tbody .badge')
        ) as HTMLElement[];

        expect(insignias.length).toBe(2);

        expect(insignias[0].classList.contains(
            'text-bg-primary'
        )).toBeTrue();

        expect(insignias[1].classList.contains(
            'text-bg-secondary'
        )).toBeTrue();
    });

    it('debe mostrar publicaciones y comentarios para moderar',
        () => {
            expect(filas(1).length).toBe(1);
            expect(filas(2).length).toBe(1);

            expect(tabla(1).textContent)
                .toContain('Publicacion de prueba NEXO');

            expect(tabla(2).textContent)
                .toContain('Comentario para moderacion');

            expect(tabla(2).textContent)
                .toContain('Usuario Normal');

            expect(botonEliminar(1).textContent)
                .toContain('Eliminar');

            expect(botonEliminar(2).textContent)
                .toContain('Eliminar');
        }
    );

    it('debe respetar la cancelacion de una eliminacion',
        async () => {
            (window.confirm as jasmine.Spy)
                .and.returnValue(false);

            botonEliminar(1).click();

            await fixture.whenStable();

            httpMock.expectNone(
                '/api/moderacion/temas/10'
            );

            expect(temas().length).toBe(1);
            expect(comentarios().length).toBe(1);
        }
    );

    it('debe eliminar una publicacion desde el panel',
        async () => {
            botonEliminar(1).click();

            const peticion = httpMock.expectOne(
                '/api/moderacion/temas/10'
            );

            expect(peticion.request.method).toBe('DELETE');

            expect(
                peticion.request.headers.get('Authorization')
            ).toBe('Basic credenciales');

            peticion.flush(null, {
                status: 204,
                statusText: 'No Content'
            });

            await fixture.whenStable();
            actualizarVista();

            expect(temas().length).toBe(0);
            expect(comentarios().length).toBe(0);

            expect(filas(1).length).toBe(0);
            expect(filas(2).length).toBe(0);

            expect(window.alert).toHaveBeenCalledWith(
                'Publicación eliminada correctamente de Oracle.'
            );
        }
    );

    it('debe eliminar un comentario desde el panel',
        async () => {
            botonEliminar(2).click();

            const peticion = httpMock.expectOne(
                '/api/moderacion/comentarios/20'
            );

            expect(peticion.request.method).toBe('DELETE');

            expect(
                peticion.request.headers.get('Authorization')
            ).toBe('Basic credenciales');

            peticion.flush(null, {
                status: 204,
                statusText: 'No Content'
            });

            await fixture.whenStable();
            actualizarVista();

            expect(comentarios().length).toBe(0);
            expect(temas().length).toBe(1);

            expect(filas(2).length).toBe(0);
            expect(filas(1).length).toBe(1);
        }
    );

    it('debe impedir operaciones si el usuario no es ADMIN',
        async () => {
            usuarioActual.set({ ...usuarioNormal });

            botonEliminar(1).click();

            await fixture.whenStable();

            httpMock.expectNone(
                '/api/moderacion/temas/10'
            );

            expect(temas().length).toBe(1);

            expect(window.alert).toHaveBeenCalledWith(
                'Debes iniciar sesión como administrador.'
            );
        }
    );

    it('debe manejar un error de permisos HTTP 403',
        async () => {
            spyOn(console, 'error');

            botonEliminar(1).click();

            const peticion = httpMock.expectOne(
                '/api/moderacion/temas/10'
            );

            peticion.flush(
                { mensaje: 'Acceso denegado' },
                {
                    status: 403,
                    statusText: 'Forbidden'
                }
            );

            await fixture.whenStable();
            actualizarVista();

            expect(temas().length).toBe(1);

            expect(window.alert).toHaveBeenCalledWith(
                'No tienes permisos para eliminar esta publicación.'
            );
        }
    );

    it('debe conservar comentarios cuando DELETE falla',
        async () => {
            spyOn(console, 'error');

            botonEliminar(2).click();

            const peticion = httpMock.expectOne(
                '/api/moderacion/comentarios/20'
            );

            peticion.flush(
                { mensaje: 'Error interno' },
                {
                    status: 500,
                    statusText: 'Server Error'
                }
            );

            await fixture.whenStable();
            actualizarVista();

            expect(comentarios().length).toBe(1);
            expect(filas(2).length).toBe(1);

            expect(window.alert).toHaveBeenCalledWith(
                'No se pudo eliminar el comentario de Oracle.'
            );
        }
    );

    it('debe actualizar la vista cuando no quedan contenidos',
        () => {
            temas.set([]);
            comentarios.set([]);

            actualizarVista();

            expect(filas(1).length).toBe(0);
            expect(filas(2).length).toBe(0);

            const indicadores = Array.from(
                pantalla().querySelectorAll('.fs-2.fw-bold')
            ).map(elemento => elemento.textContent?.trim());

            expect(indicadores).toEqual([
                '2',
                '0',
                '0'
            ]);
        }
    );
});
