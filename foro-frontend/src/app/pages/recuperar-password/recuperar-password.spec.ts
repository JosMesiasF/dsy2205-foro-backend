import { ChangeDetectorRef } from '@angular/core';

import { TestBed } from '@angular/core/testing';

import { RecuperarPassword } from './recuperar-password';
import { Auth } from '../../services/auth';

describe('NEXO - Recuperacion de contraseÃ±a con API', () => {

    let componente: RecuperarPassword;

    let solicitarRecuperacionApi: jasmine.Spy;
    let restablecerClaveApi: jasmine.Spy;

    beforeEach(() => {

        solicitarRecuperacionApi = jasmine.createSpy(
            'solicitarRecuperacionApi'
        ).and.returnValue(Promise.resolve(true));

        restablecerClaveApi = jasmine.createSpy(
            'restablecerClaveApi'
        ).and.returnValue(Promise.resolve(true));

        TestBed.configureTestingModule({
            providers: [
        { provide: ChangeDetectorRef, useValue: { markForCheck: () => {} } },
                {
                    provide: Auth,
                    useValue: {
                        solicitarRecuperacionApi,
                        restablecerClaveApi
                    }
                }
            ]
        });

        componente = TestBed.runInInjectionContext(
            () => new RecuperarPassword()
        );
    });

    function ingresarDatosValidos(): void {
        componente.correo = 'usuario@ejemplo.cl';
        componente.codigo = '12345678';
        componente.nuevaClave = 'NuevaClave123!';
        componente.confirmarClave = 'NuevaClave123!';
        componente.solicitudEnviada = true;
    }

    it('debe iniciar con campos vacios', () => {
        expect(componente.correo).toBe('');
        expect(componente.codigo).toBe('');
        expect(componente.nuevaClave).toBe('');
        expect(componente.error).toBe('');
        expect(componente.solicitudEnviada).toBeFalse();
        expect(componente.procesando).toBeFalse();
    });

    it('debe solicitar recuperacion mediante Spring Boot',
        async () => {

            componente.correo = 'usuario@ejemplo.cl';

            await componente.solicitar();

            expect(solicitarRecuperacionApi)
                .toHaveBeenCalledWith('usuario@ejemplo.cl');

            expect(componente.solicitudEnviada).toBeTrue();
            expect(componente.exito)
                .toContain('Solicitud procesada');

            expect(componente.procesando).toBeFalse();
        }
    );

    it('debe rechazar solicitudes sin correo',
        async () => {

            componente.correo = '   ';

            await componente.solicitar();

            expect(componente.error)
                .toContain('Ingresa tu correo');

            expect(solicitarRecuperacionApi)
                .not.toHaveBeenCalled();
        }
    );

    it('debe informar cuando falla la solicitud',
        async () => {

            solicitarRecuperacionApi.and.returnValue(
                Promise.resolve(false)
            );

            componente.correo = 'usuario@ejemplo.cl';

            await componente.solicitar();

            expect(componente.error)
                .toContain('No fue posible procesar');

            expect(componente.solicitudEnviada).toBeFalse();
            expect(componente.procesando).toBeFalse();
        }
    );

    it('debe rechazar contraseÃ±as diferentes',
        async () => {

            ingresarDatosValidos();

            componente.confirmarClave = 'OtraClave123!';

            await componente.restablecer();

            expect(componente.error)
                .toContain('Las contrase\u00f1as no coinciden');

            expect(restablecerClaveApi)
                .not.toHaveBeenCalled();
        }
    );

    it('debe validar un codigo de 8 digitos',
        async () => {

            ingresarDatosValidos();

            componente.codigo = '123456';

            await componente.restablecer();

            expect(componente.error)
                .toContain('exactamente 8 d\u00edgitos');

            expect(restablecerClaveApi)
                .not.toHaveBeenCalled();
        }
    );

    it('debe rechazar contraseÃ±as poco seguras',
        async () => {

            ingresarDatosValidos();

            componente.nuevaClave = '12345678';
            componente.confirmarClave = '12345678';

            await componente.restablecer();

            expect(componente.error)
                .toContain('La contrase\u00f1a debe tener');

            expect(restablecerClaveApi)
                .not.toHaveBeenCalled();
        }
    );

    it('debe informar cuando Spring Boot rechaza el codigo',
        async () => {

            restablecerClaveApi.and.returnValue(
                Promise.resolve(false)
            );

            ingresarDatosValidos();

            await componente.restablecer();

            expect(restablecerClaveApi)
                .toHaveBeenCalledWith(
                    'usuario@ejemplo.cl',
                    '12345678',
                    'NuevaClave123!'
                );

            expect(componente.error)
                .toContain('No se pudo restablecer');

            expect(componente.procesando).toBeFalse();
        }
    );

    it('debe restablecer la contraseÃ±a mediante Oracle',
        async () => {

            ingresarDatosValidos();

            await componente.restablecer();

            expect(restablecerClaveApi)
                .toHaveBeenCalledWith(
                    'usuario@ejemplo.cl',
                    '12345678',
                    'NuevaClave123!'
                );

            expect(componente.codigo).toBe('');
            expect(componente.nuevaClave).toBe('');
            expect(componente.confirmarClave).toBe('');

            expect(componente.solicitudEnviada).toBeFalse();

            expect(componente.exito)
                .toContain('Contrase\u00f1a actualizada');

            expect(componente.error).toBe('');
            expect(componente.procesando).toBeFalse();
        }
    );

});
