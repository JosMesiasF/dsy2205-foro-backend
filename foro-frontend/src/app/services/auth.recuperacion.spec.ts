
import { TestBed } from '@angular/core/testing';
import { provideHttpClient } from '@angular/common/http';
import {
    HttpTestingController,
    provideHttpClientTesting
} from '@angular/common/http/testing';

import { Auth } from './auth';

describe('NEXO - Recuperacion mediante Spring Boot', () => {

    let auth: Auth;
    let httpMock: HttpTestingController;

    beforeEach(() => {
        TestBed.configureTestingModule({
            providers: [
                provideHttpClient(),
                provideHttpClientTesting()
            ]
        });

        auth = TestBed.inject(Auth);
        httpMock = TestBed.inject(HttpTestingController);
    });

    afterEach(() => {
        httpMock.verify();
    });

    it('debe solicitar recuperacion usando la API', async () => {

        const promesa = auth.solicitarRecuperacionApi(
            '  USUARIO@EJEMPLO.CL  '
        );

        const peticion = httpMock.expectOne(
            '/api/usuarios/recuperacion/solicitar'
        );

        expect(peticion.request.method).toBe('POST');

        expect(peticion.request.body).toEqual({
            correo: 'usuario@ejemplo.cl'
        });

        peticion.flush({
            mensaje: 'Solicitud procesada'
        });

        expect(await promesa).toBeTrue();
    });

    it('debe manejar errores al solicitar recuperacion',
        async () => {

            spyOn(console, 'error');

            const promesa = auth.solicitarRecuperacionApi(
                'usuario@ejemplo.cl'
            );

            httpMock.expectOne(
                '/api/usuarios/recuperacion/solicitar'
            ).flush(
                { mensaje: 'Error interno' },
                { status: 500, statusText: 'Server Error' }
            );

            expect(await promesa).toBeFalse();
        }
    );

    it('debe enviar la nueva clave a Spring Boot',
        async () => {

            const promesa = auth.restablecerClaveApi(
                '  USUARIO@EJEMPLO.CL  ',
                ' 12345678 ',
                'ClaveNueva2026!'
            );

            const peticion = httpMock.expectOne(
                '/api/usuarios/recuperacion/restablecer'
            );

            expect(peticion.request.method).toBe('POST');

            expect(peticion.request.body).toEqual({
                correo: 'usuario@ejemplo.cl',
                codigo: '12345678',
                nuevaClave: 'ClaveNueva2026!'
            });

            peticion.flush(
                null,
                { status: 204, statusText: 'No Content' }
            );

            expect(await promesa).toBeTrue();
        }
    );

    it('debe rechazar codigos invalidos devueltos por la API',
        async () => {

            spyOn(console, 'error');

            const promesa = auth.restablecerClaveApi(
                'usuario@ejemplo.cl',
                '00000000',
                'ClaveNueva2026!'
            );

            httpMock.expectOne(
                '/api/usuarios/recuperacion/restablecer'
            ).flush(
                { mensaje: 'Codigo invalido o expirado' },
                { status: 400, statusText: 'Bad Request' }
            );

            expect(await promesa).toBeFalse();
        }
    );

});
