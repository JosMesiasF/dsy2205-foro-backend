
import { Inicio } from './inicio';

describe('NEXO - Inicio', () => {
    let inicio: Inicio;

    beforeEach(() => {
        inicio = new Inicio();
    });

    it('debe mostrar las cinco categorias del foro', () => {
        expect(inicio.categorias.length).toBe(5);

        expect(inicio.categorias.map(c => c.nombre)).toEqual([
            'Tecnología',
            'Videojuegos',
            'Educación',
            'Entretenimiento',
            'General'
        ]);
    });

    it('debe tener categorias completas y con IDs diferentes',
        () => {
            const ids = inicio.categorias.map(c => c.id);

            expect(new Set(ids).size).toBe(5);

            for (const categoria of inicio.categorias) {
                expect(categoria.nombre.length).toBeGreaterThan(0);
                expect(categoria.descripcion.length).toBeGreaterThan(0);
                expect(categoria.icono.length).toBeGreaterThan(0);
            }
        }
    );
});
