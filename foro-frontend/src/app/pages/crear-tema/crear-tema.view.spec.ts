
import {
    ComponentFixture,
    TestBed
} from '@angular/core/testing';

import { signal } from '@angular/core';
import {
    provideRouter,
    Router
} from '@angular/router';

import { provideHttpClient } from '@angular/common/http';

import {
    HttpTestingController,
    provideHttpClientTesting
} from '@angular/common/http/testing';

import { CrearTema } from './crear-tema';
import { Auth, Usuario } from '../../services/auth';
import { Foro } from '../../services/foro';

describe('NEXO - Interfaz Crear Publicacion', () => {
    let fixture: ComponentFixture<CrearTema>;
    let componente: CrearTema;
    let httpMock: HttpTestingController;

    let navegar: jasmine.Spy;
    let cargarTemas: jasmine.Spy;

    const usuario: Usuario = {
        id: 7,
        nombre: 'Usuario NEXO',
        correo: 'usuario@ejemplo.cl',
        rol: 'USER'
    };

    const categorias = [
        {
            id: 1,
            nombre: 'Tecnología',
            descripcion: 'Programación y software'
        },
        {
            id: 2,
            nombre: 'Videojuegos',
            descripcion: 'Juegos y novedades'
        }
    ];

    beforeEach(async () => {
        cargarTemas = jasmine.createSpy('cargarTemas');

        await TestBed.configureTestingModule({
            imports: [CrearTema],
            providers: [
                provideRouter([]),
                provideHttpClient(),
                provideHttpClientTesting(),
                {
                    provide: Auth,
                    useValue: {
                        usuarioActual: signal<Usuario | null>(usuario),
                        obtenerAutorizacion: () => 'Basic credenciales'
                    }
                },
                {
                    provide: Foro,
                    useValue: {
                        categorias,
                        cargarTemas
                    }
                }
            ]
        }).compileComponents();

        httpMock = TestBed.inject(HttpTestingController);

        navegar = spyOn(
            TestBed.inject(Router),
            'navigateByUrl'
        ).and.resolveTo(true);

        fixture = TestBed.createComponent(CrearTema);
        componente = fixture.componentInstance;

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

    function boton(): HTMLButtonElement {
        return pantalla().querySelector(
            'button[type="submit"]'
        ) as HTMLButtonElement;
    }

    async function escribir(
        id: string,
        valor: string
    ): Promise<void> {
        const campo = pantalla().querySelector(
            `#${id}`
        ) as HTMLInputElement | HTMLTextAreaElement;

        campo.value = valor;

        campo.dispatchEvent(
            new Event('input', { bubbles: true })
        );

        await fixture.whenStable();
        fixture.detectChanges();
    }

    async function seleccionarCategoria(
        nombre: string
    ): Promise<void> {
        const select = pantalla().querySelector(
            '#categoria'
        ) as HTMLSelectElement;

        const opcion = Array.from(select.options).find(
            item => item.textContent?.trim() === nombre
        );

        if (!opcion) {
            throw new Error(
                `Categoria no encontrada: ${nombre}`
            );
        }

        select.value = opcion.value;

        select.dispatchEvent(
            new Event('change', { bubbles: true })
        );

        await fixture.whenStable();
        fixture.detectChanges();
    }

    async function completarFormulario(): Promise<void> {
        await escribir('titulo', 'Publicacion de prueba NEXO');

        await seleccionarCategoria('Tecnología');

        await escribir(
            'contenido',
            'Contenido de prueba para publicar en NEXO.'
        );
    }

    function enviarFormulario(): void {
        const formulario = pantalla().querySelector(
            'form'
        ) as HTMLFormElement;

        formulario.dispatchEvent(
            new Event('submit', {
                bubbles: true,
                cancelable: true
            })
        );
    }

    it('debe mostrar todos los campos del formulario', () => {
        expect(pantalla().querySelector('h2')?.textContent)
            .toContain('Crear publicación');

        expect(pantalla().querySelector('#titulo'))
            .toBeTruthy();

        expect(pantalla().querySelector('#categoria'))
            .toBeTruthy();

        expect(pantalla().querySelector('#contenido'))
            .toBeTruthy();

        expect(
            pantalla().querySelector('a[href="/temas"]')
        ).toBeTruthy();
    });

    it('debe deshabilitar el boton con campos vacios', () => {
        expect(boton().disabled).toBeTrue();

        expect(componente.titulo).toBe('');
        expect(componente.contenido).toBe('');
        expect(componente.categoriaId).toBeNull();
    });

    it('debe rechazar un titulo demasiado corto', async () => {
        await escribir('titulo', 'ABC');
        await seleccionarCategoria('Tecnología');

        await escribir(
            'contenido',
            'Contenido suficientemente largo'
        );

        expect(boton().disabled).toBeTrue();
    });

    it('debe rechazar contenido demasiado corto',
        async () => {
            await escribir(
                'titulo',
                'Publicacion valida'
            );

            await seleccionarCategoria('Tecnología');

            await escribir('contenido', 'Corto');

            expect(boton().disabled).toBeTrue();
        }
    );

    it('debe exigir seleccionar una categoria', async () => {
        await escribir(
            'titulo',
            'Publicacion valida'
        );

        await escribir(
            'contenido',
            'Contenido suficientemente largo'
        );

        expect(componente.categoriaId).toBeNull();
        expect(boton().disabled).toBeTrue();
    });

    it('debe habilitar el boton cuando el formulario es valido',
        async () => {
            await completarFormulario();

            expect(componente.categoriaId).toBe(1);
            expect(boton().disabled).toBeFalse();
        }
    );

    it('debe publicar usando la API de Spring Boot',
        async () => {
            await completarFormulario();

            expect(boton().disabled).toBeFalse();

            enviarFormulario();

            const peticion = httpMock.expectOne(
                '/api/temas'
            );

            expect(peticion.request.method).toBe('POST');

            expect(peticion.request.body).toEqual({
                titulo: 'Publicacion de prueba NEXO',
                contenido: 'Contenido de prueba para publicar en NEXO.',
                categoriaId: 1
            });

            expect(
                peticion.request.headers.get('Authorization')
            ).toBe('Basic credenciales');

            peticion.flush({
                id: 100,
                titulo: 'Publicacion de prueba NEXO'
            });

            await fixture.whenStable();

            expect(cargarTemas).toHaveBeenCalled();
            expect(navegar).toHaveBeenCalledWith('/temas');

            expect(componente.publicando).toBeFalse();
            expect(componente.error).toBe('');
        }
    );

    it('debe mostrar un error cuando falla la publicacion',
        async () => {
            spyOn(console, 'error');

            await completarFormulario();

            enviarFormulario();

            const peticion = httpMock.expectOne(
                '/api/temas'
            );

            peticion.flush(
                { mensaje: 'Error interno del servidor' },
                {
                    status: 500,
                    statusText: 'Server Error'
                }
            );

            await fixture.whenStable();
            fixture.detectChanges();

            const mensaje = pantalla().querySelector(
                '.alert-danger'
            ) as HTMLElement;

            expect(mensaje).toBeTruthy();

            expect(mensaje.textContent)
                .toContain('No se pudo guardar');

            expect(navegar).not.toHaveBeenCalled();
            expect(cargarTemas).not.toHaveBeenCalled();
            expect(componente.publicando).toBeFalse();
        }
    );
});
