
import { TestBed } from '@angular/core/testing';
import { signal } from '@angular/core';
import {
    ActivatedRoute,
    convertToParamMap
} from '@angular/router';

import { Temas } from './temas';
import { Foro, Tema } from '../../services/foro';

describe('NEXO - Filtros de publicaciones', () => {
    let componente: Temas;

    const publicaciones: Tema[] = [
        {
            id: 1,
            titulo: 'Aprendiendo Angular',
            contenido: 'Desarrollo web y componentes',
            categoriaId: 1,
            autorId: 1,
            autor: 'Usuario 1',
            fecha: '08-12-2026'
        },
        {
            id: 2,
            titulo: 'Star Citizen',
            contenido: 'Exploracion espacial y videojuegos',
            categoriaId: 2,
            autorId: 2,
            autor: 'Usuario 2',
            fecha: '08-12-2026'
        },
        {
            id: 3,
            titulo: 'Buenas practicas',
            contenido: 'Programacion con Angular',
            categoriaId: 1,
            autorId: 3,
            autor: 'Usuario 3',
            fecha: '08-12-2026'
        }
    ];

    beforeEach(() => {
        TestBed.configureTestingModule({
            providers: [
                {
                    provide: Foro,
                    useValue: {
                        temas: signal<Tema[]>([...publicaciones])
                    }
                },
                {
                    provide: ActivatedRoute,
                    useValue: {
                        snapshot: {
                            queryParamMap: convertToParamMap({
                                categoriaId: '0'
                            })
                        }
                    }
                }
            ]
        });

        componente = TestBed.runInInjectionContext(
            () => new Temas()
        );
    });

    it('debe mostrar todas las publicaciones sin filtros', () => {
        expect(componente.temasFiltrados.length).toBe(3);
    });

    it('debe filtrar por categoria', () => {
        componente.categoriaId = 1;

        expect(componente.temasFiltrados.length).toBe(2);

        expect(
            componente.temasFiltrados.every(t => t.categoriaId === 1)
        ).toBeTrue();
    });

    it('debe buscar por titulo', () => {
        componente.busqueda = 'star citizen';

        expect(componente.temasFiltrados.length).toBe(1);
        expect(componente.temasFiltrados[0].id).toBe(2);
    });

    it('debe buscar por contenido', () => {
        componente.busqueda = 'exploracion espacial';

        expect(componente.temasFiltrados.length).toBe(1);
        expect(componente.temasFiltrados[0].id).toBe(2);
    });

    it('debe combinar categoria y busqueda', () => {
        componente.categoriaId = 1;
        componente.busqueda = 'angular';

        expect(componente.temasFiltrados.length).toBe(2);

        componente.categoriaId = 2;

        expect(componente.temasFiltrados.length).toBe(0);
    });

    it('debe ignorar mayusculas y espacios', () => {
        componente.busqueda = '  ANGULAR  ';

        expect(componente.temasFiltrados.length).toBe(2);
    });
});
