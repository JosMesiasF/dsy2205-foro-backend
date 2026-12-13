
import {
    ComponentFixture,
    TestBed
} from '@angular/core/testing';
import { signal } from '@angular/core';
import { provideRouter } from '@angular/router';

import { Temas } from './temas';
import { Foro, Tema } from '../../services/foro';

describe('NEXO - Interfaz de publicaciones', () => {
    let fixture: ComponentFixture<Temas>;
    let componente: Temas;

    const publicaciones: Tema[] = [
        {
            id: 1,
            titulo: 'Aprendiendo Angular',
            contenido: 'Desarrollo web con Angular',
            categoriaId: 1,
            autorId: 1,
            autor: 'Usuario 1',
            fecha: '08-12-2026'
        },
        {
            id: 2,
            titulo: 'Star Citizen',
            contenido: 'Exploracion y videojuegos',
            categoriaId: 2,
            autorId: 2,
            autor: 'Usuario 2',
            fecha: '08-12-2026'
        },
        {
            id: 3,
            titulo: 'Buenas practicas',
            contenido: 'Programacion y arquitectura',
            categoriaId: 1,
            autorId: 3,
            autor: 'Usuario 3',
            fecha: '08-12-2026'
        }
    ];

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
        await TestBed.configureTestingModule({
            imports: [Temas],
            providers: [
                provideRouter([]),
                {
                    provide: Foro,
                    useValue: {
                        temas: signal<Tema[]>([...publicaciones]),
                        categorias,
                        nombreCategoria: (id: number) =>
                            categorias.find(c => c.id === id)?.nombre
                            ?? 'Sin categoría'
                    }
                }
            ]
        }).compileComponents();

        fixture = TestBed.createComponent(Temas);
        componente = fixture.componentInstance;

        fixture.detectChanges();
        await fixture.whenStable();
        fixture.detectChanges();
    });

    function articulos(): NodeListOf<HTMLElement> {
        return fixture.nativeElement.querySelectorAll('article');
    }

    // Simula la seleccion real en el formulario HTML.
    async function seleccionarCategoria(
        nombre: string
    ): Promise<void> {
        const select = fixture.nativeElement.querySelector(
            'select[aria-label="Filtrar categoría"]'
        ) as HTMLSelectElement;

        const opcion = Array.from(select.options).find(
            item => item.textContent?.trim() === nombre
        );

        if (!opcion) {
            throw new Error(`Categoria no encontrada: ${nombre}`);
        }

        select.value = opcion.value;

        select.dispatchEvent(
            new Event('change', { bubbles: true })
        );

        await fixture.whenStable();
        fixture.detectChanges();
    }

    // Simula escribir en el buscador de publicaciones.
    async function buscar(
        texto: string
    ): Promise<void> {
        const input = fixture.nativeElement.querySelector(
            'input[type="search"]'
        ) as HTMLInputElement;

        input.value = texto;

        input.dispatchEvent(
            new Event('input', { bubbles: true })
        );

        await fixture.whenStable();
        fixture.detectChanges();
    }

    it('debe mostrar el titulo y las publicaciones', () => {
        const html = fixture.nativeElement as HTMLElement;

        expect(html.querySelector('h1')?.textContent)
            .toContain('Temas del foro');

        expect(articulos().length).toBe(3);

        expect(html.textContent)
            .toContain('Aprendiendo Angular');

        expect(html.textContent)
            .toContain('Star Citizen');
    });

    it('debe mostrar los enlaces de las publicaciones', () => {
        const html = fixture.nativeElement as HTMLElement;

        expect(
            html.querySelector('a[href="/crear-tema"]')
        ).toBeTruthy();

        expect(
            html.querySelector('a[href="/temas/1"]')
        ).toBeTruthy();
    });

    it('debe filtrar visualmente por categoria',
        async () => {
            await seleccionarCategoria('Tecnología');

            expect(componente.categoriaId).toBe(1);
            expect(articulos().length).toBe(2);

            const texto = Array.from(articulos())
                .map(a => a.textContent)
                .join(' ');

            expect(texto).toContain('Aprendiendo Angular');
            expect(texto).not.toContain('Star Citizen');
        }
    );

    it('debe buscar publicaciones desde el formulario',
        async () => {
            await buscar('Star Citizen');

            expect(componente.busqueda).toBe('Star Citizen');
            expect(articulos().length).toBe(1);
            expect(articulos()[0].textContent)
                .toContain('Star Citizen');
        }
    );

    it('debe combinar categoria y busqueda',
        async () => {
            await seleccionarCategoria('Tecnología');
            await buscar('Angular');

            expect(componente.categoriaId).toBe(1);
            expect(componente.busqueda).toBe('Angular');

            expect(articulos().length).toBe(1);
            expect(articulos()[0].textContent)
                .toContain('Aprendiendo Angular');
        }
    );

    it('debe mostrar un mensaje si no hay resultados',
        async () => {
            await buscar('publicacion inexistente');

            const html = fixture.nativeElement as HTMLElement;

            expect(articulos().length).toBe(0);

            expect(html.querySelector('.alert-info')?.textContent)
                .toContain('No se encontraron publicaciones');
        }
    );
});
