
import {
    ComponentFixture,
    TestBed
} from '@angular/core/testing';
import { signal, WritableSignal } from '@angular/core';
import {
    ActivatedRoute,
    convertToParamMap,
    provideRouter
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

describe('NEXO - Interfaz Tema Detalle', () => {
    let fixture: ComponentFixture<TemaDetalle>;
    let componente: TemaDetalle;
    let httpMock: HttpTestingController;

    let usuarioActual: WritableSignal<Usuario | null>;
    let temas: WritableSignal<Tema[]>;
    let comentarios: WritableSignal<Comentario[]>;

    const usuario: Usuario = {
        id: 7,
        nombre: 'Usuario NEXO',
        correo: 'usuario@ejemplo.cl',
        rol: 'USER'
    };

    const tema: Tema = {
        id: 10,
        titulo: 'Publicacion de prueba NEXO',
        contenido: 'Contenido original de la publicacion',
        categoriaId: 1,
        autorId: 7,
        autor: 'Usuario NEXO',
        fecha: '08-12-2026'
    };

    const comentarioApi = {
        id: 20,
        temaId: 10,
        contenido: 'Comentario inicial de prueba',
        usuarioId: 7,
        fechaCreacion: '2026-12-08T12:00:00'
    };

    const categorias = [
        {
            id: 1,
            nombre: 'Tecnología',
            descripcion: 'Software'
        },
        {
            id: 2,
            nombre: 'Videojuegos',
            descripcion: 'Juegos'
        }
    ];

    beforeEach(async () => {
        usuarioActual = signal<Usuario | null>({ ...usuario });
        temas = signal<Tema[]>([{ ...tema }]);
        comentarios = signal<Comentario[]>([]);

        const parametros = convertToParamMap({ id: '10' });

        await TestBed.configureTestingModule({
            imports: [TemaDetalle],
            providers: [
                provideRouter([]),
                provideHttpClient(),
                provideHttpClientTesting(),
                {
                    provide: ActivatedRoute,
                    useValue: {
                        snapshot: {
                            paramMap: parametros
                        },
                        paramMap: of(parametros)
                    }
                },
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
                        comentarios,
                        categorias,
                        obtenerTema: (id: number) =>
                            temas().find(t => t.id === id),
                        comentariosDe: (id: number) =>
                            comentarios().filter(c => c.temaId === id),
                        nombreCategoria: (id: number) =>
                            categorias.find(c => c.id === id)?.nombre
                            ?? 'Sin categoría'
                    }
                }
            ]
        }).compileComponents();

        httpMock = TestBed.inject(HttpTestingController);

        fixture = TestBed.createComponent(TemaDetalle);
        componente = fixture.componentInstance;

        // El constructor solicita comentarios a Spring Boot.
        // Simulamos esa respuesta sin conectarnos a Oracle.
        const peticion = httpMock.expectOne(
            '/api/comentarios?temaId=10'
        );

        peticion.flush([comentarioApi]);

        await fixture.whenStable();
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

    function buscarBoton(texto: string): HTMLButtonElement | undefined {
        return Array.from(
            pantalla().querySelectorAll('button')
        ).find(
            boton => boton.textContent?.trim() === texto
        );
    }

    function actualizarVista(): void {
        fixture.changeDetectorRef.markForCheck();
        fixture.detectChanges();
    }

    it('debe mostrar la publicacion y su comentario', () => {
        expect(pantalla().querySelector('h1')?.textContent)
            .toContain('Publicacion de prueba NEXO');

        expect(pantalla().textContent)
            .toContain('Contenido original de la publicacion');

        expect(pantalla().textContent)
            .toContain('Comentario inicial de prueba');

        expect(pantalla().textContent)
            .toContain('Tecnología');
    });

    it('debe mostrar acciones al autor', () => {
        expect(buscarBoton('Editar publicación')).toBeDefined();
        expect(buscarBoton('Eliminar publicación')).toBeDefined();
        expect(buscarBoton('Editar comentario')).toBeDefined();
        expect(buscarBoton('Eliminar')).toBeDefined();
    });

    it('debe abrir y cancelar la edicion del tema',
        async () => {
            buscarBoton('Editar publicación')?.click();

            await fixture.whenStable();
            actualizarVista();

            expect(componente.editandoTema).toBeTrue();

            expect(pantalla().textContent)
                .toContain('Editar publicación');

            expect(
                pantalla().querySelector('input[placeholder="Título de la publicación"]')
            ).toBeTruthy();

            buscarBoton('Cancelar')?.click();

            await fixture.whenStable();
            actualizarVista();

            expect(componente.editandoTema).toBeFalse();
            expect(buscarBoton('Editar publicación')).toBeDefined();
        }
    );

    it('debe abrir y cancelar la edicion de comentarios',
        async () => {
            buscarBoton('Editar comentario')?.click();

            await fixture.whenStable();
            actualizarVista();

            expect(componente.editandoComentarioId).toBe(20);

            expect(pantalla().textContent)
                .toContain('Editar comentario');

            buscarBoton('Cancelar')?.click();

            await fixture.whenStable();
            actualizarVista();

            expect(componente.editandoComentarioId).toBeNull();
            expect(buscarBoton('Editar comentario')).toBeDefined();
        }
    );

    it('debe ocultar acciones si no hay sesion', () => {
        usuarioActual.set(null);
        actualizarVista();

        expect(buscarBoton('Editar publicación')).toBeUndefined();
        expect(buscarBoton('Eliminar publicación')).toBeUndefined();
        expect(buscarBoton('Editar comentario')).toBeUndefined();

        expect(pantalla().textContent)
            .toContain('iniciar sesión');

        expect(
            pantalla().querySelector('a[href="/login"]')
        ).toBeTruthy();
    });

    it('debe ocultar acciones de edicion a otro usuario', () => {
        usuarioActual.set({
            ...usuario,
            id: 99
        });

        actualizarVista();

        expect(buscarBoton('Editar publicación')).toBeUndefined();
        expect(buscarBoton('Eliminar publicación')).toBeUndefined();
        expect(buscarBoton('Editar comentario')).toBeUndefined();

        // El usuario conectado puede escribir su comentario.
        expect(
            pantalla().querySelector('#nuevoComentario')
        ).toBeTruthy();
    });

    it('debe mostrar mensaje cuando el tema no existe', () => {
        temas.set([]);
        actualizarVista();

        expect(pantalla().querySelector('.alert-warning')?.textContent)
            .toContain('La publicación solicitada no existe');

        expect(pantalla().querySelector('article')).toBeNull();
    });

    it('debe mostrar mensaje si no hay comentarios', () => {
        comentarios.set([]);
        actualizarVista();

        expect(pantalla().textContent)
            .toContain('Todavía no hay comentarios');

        expect(pantalla().textContent)
            .toContain('Comentarios (0)');
    });

    it('debe validar el formulario de comentarios',
        async () => {
            const textarea = pantalla().querySelector(
                '#nuevoComentario'
            ) as HTMLTextAreaElement;

            const boton = pantalla().querySelector(
                'button[type="submit"]'
            ) as HTMLButtonElement;

            expect(textarea).toBeTruthy();
            expect(boton.disabled).toBeTrue();

            textarea.value = 'Nuevo comentario de prueba';

            textarea.dispatchEvent(
                new Event('input', { bubbles: true })
            );

            await fixture.whenStable();
            actualizarVista();

            expect(componente.nuevoComentario)
                .toBe('Nuevo comentario de prueba');

            expect(boton.disabled).toBeFalse();
        }
    );
});
