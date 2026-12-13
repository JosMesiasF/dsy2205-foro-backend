
import { TestBed } from '@angular/core/testing';
import { provideHttpClient } from '@angular/common/http';
import {
    HttpTestingController,
    provideHttpClientTesting
} from '@angular/common/http/testing';

import { Auth, Usuario } from './auth';

describe('Auth - Autenticacion NEXO', () => {
    let auth: Auth;
    let httpMock: HttpTestingController;

    const admin: Usuario = {
        id: 1,
        nombre: 'Administrador NEXO',
        correo: 'admin.foro@example.com',
        rol: 'ADMIN'
    };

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

    it('no debe tener usuario al iniciar', () => {
        expect(auth.usuarioActual()).toBeNull();
        expect(auth.obtenerAutorizacion()).toBeNull();
    });

    it('debe iniciar sesion con la API real', async () => {
        const promesa = auth.iniciarSesion(
            '  ADMIN.FORO@EXAMPLE.COM  ',
            'ClavePrueba123!'
        );

        const peticion = httpMock.expectOne(
            '/api/usuarios/login'
        );

        expect(peticion.request.method).toBe('POST');
        expect(peticion.request.body).toEqual({
            correo: 'admin.foro@example.com',
            contrasena: 'ClavePrueba123!'
        });

        peticion.flush(admin);

        expect(await promesa).toBeTrue();
        expect(auth.usuarioActual()).toEqual(admin);
        expect(auth.obtenerAutorizacion()).toBe(
            'Basic ' + btoa(
                'admin.foro@example.com:ClavePrueba123!'
            )
        );
    });

    it('debe rechazar credenciales incorrectas', async () => {
        spyOn(console, 'error');

        const promesa = auth.iniciarSesion(
            'inexistente@example.com',
            'ClaveIncorrecta'
        );

        const peticion = httpMock.expectOne(
            '/api/usuarios/login'
        );

        peticion.flush(
            { mensaje: 'Credenciales incorrectas' },
            { status: 401, statusText: 'Unauthorized' }
        );

        expect(await promesa).toBeFalse();
        expect(auth.usuarioActual()).toBeNull();
        expect(auth.obtenerAutorizacion()).toBeNull();
    });

    it('debe limpiar los datos al cerrar sesion', async () => {
        const promesa = auth.iniciarSesion(
            admin.correo,
            'ClavePrueba123!'
        );

        httpMock.expectOne('/api/usuarios/login').flush(admin);
        await promesa;

        auth.cerrarSesion();

        expect(auth.usuarioActual()).toBeNull();
        expect(auth.obtenerAutorizacion()).toBeNull();
    });
});
