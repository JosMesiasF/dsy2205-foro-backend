
import {
    ComponentFixture,
    TestBed
} from '@angular/core/testing';

import { provideRouter } from '@angular/router';
import { Inicio } from './inicio';

describe('NEXO - Interfaz de Inicio', () => {
    let fixture: ComponentFixture<Inicio>;
    let componente: Inicio;

    beforeEach(async () => {
        await TestBed.configureTestingModule({
            imports: [Inicio],
            providers: [
                provideRouter([])
            ]
        }).compileComponents();

        fixture = TestBed.createComponent(Inicio);
        componente = fixture.componentInstance;

        fixture.detectChanges();
        await fixture.whenStable();
        fixture.detectChanges();
    });

    it('debe renderizar las cinco categorias de NEXO', () => {
        const pantalla = fixture.nativeElement as HTMLElement;
        const texto = pantalla.textContent ?? '';

        expect(componente.categorias.length).toBe(5);

        for (const categoria of componente.categorias) {
            expect(texto)
                .withContext(
                    `La categoria ${categoria.nombre} debe aparecer en Inicio`
                )
                .toContain(categoria.nombre);
        }
    });

    it('debe mostrar el contenido de la pantalla de inicio', () => {
        const pantalla = fixture.nativeElement as HTMLElement;

        expect(pantalla.textContent?.trim().length)
            .toBeGreaterThan(0);

        expect(pantalla.querySelectorAll('a').length)
            .toBeGreaterThan(0);
    });
});
