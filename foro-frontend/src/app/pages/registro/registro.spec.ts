
import { TestBed } from '@angular/core/testing';
import { Router } from '@angular/router';
import { provideHttpClient } from '@angular/common/http';

import {
    HttpTestingController,
    provideHttpClientTesting
} from '@angular/common/http/testing';

import { Registro } from './registro';

describe('NEXO - Registro de usuarios', () => {
    let registro: Registro;
    let httpMock: HttpTestingController;
    let navegar: jasmine.Spy;

    beforeEach(() => {
        navegar = jasmine.createSpy('navigateByUrl')
            .and.resolveTo(true);

        TestBed.configureTestingModule({
            providers: [
                provideHttpClient(),
                provideHttpClientTesting(),
                {
                    provide: Router,
                    useValue: { navigateByUrl: navegar }
                }
            ]
        });

        registro = TestBed.runInInjectionContext(
            () => new Registro()
        );

        httpMock = TestBed.inject(HttpTestingController);

        spyOn(window, 'alert');

        registro.nombre = '  Usuario NEXO  ';
        registro.correo = '  USUARIO@EJEMPLO.CL  ';
        registro.clave = 'Nexo123!';
        registro.confirmarClave = 'Nexo123!';
    });

    afterEach(() => {
        httpMock.verify();
    });

    it('debe rechazar contrasenas diferentes', async () => {
        registro.confirmarClave = 'OtraClave123!';

        await registro.registrar();

        expect(registro.error).toContain(
            'Las contraseñas no coinciden'
        );

        httpMock.expectNone('/api/usuarios');
    });

    it('debe validar el nombre', async () => {
        registro.nombre = 'AB';

        await registro.registrar();

        expect(registro.error).toContain(
            'Revisa los datos'
        );

        httpMock.expectNone('/api/usuarios');
    });

    it('debe validar el correo electronico', async () => {
        registro.correo = 'correo-invalido';

        await registro.registrar();

        expect(registro.error).toContain(
            'Revisa los datos'
        );

        httpMock.expectNone('/api/usuarios');
    });

    it('debe rechazar contrasenas debiles', async () => {
        registro.clave = '12345678';
        registro.confirmarClave = '12345678';

        await registro.registrar();

        expect(registro.error).toContain(
            'Revisa los datos'
        );

        httpMock.expectNone('/api/usuarios');
    });

    it('debe registrar usuarios usando la API real', async () => {
        const promesa = registro.registrar();

        const peticion = httpMock.expectOne('/api/usuarios');

        expect(peticion.request.method).toBe('POST');

        expect(peticion.request.body).toEqual({
            nombre: 'Usuario NEXO',
            correo: 'usuario@ejemplo.cl',
            contrasena: 'Nexo123!'
        });

        peticion.flush(
            {
                id: 100,
                nombre: 'Usuario NEXO',
                correo: 'usuario@ejemplo.cl',
                rol: 'USER'
            },
            {
                status: 201,
                statusText: 'Created'
            }
        );

        await promesa;

        expect(window.alert).toHaveBeenCalled();
        expect(navegar).toHaveBeenCalledWith('/login');
        expect(registro.cargando).toBeFalse();
        expect(registro.error).toBe('');
    });

    it('debe informar cuando el correo ya existe', async () => {
        spyOn(console, 'error');

        const promesa = registro.registrar();

        httpMock.expectOne('/api/usuarios').flush(
            { mensaje: 'Correo duplicado' },
            { status: 409, statusText: 'Conflict' }
        );

        await promesa;

        expect(registro.error).toContain(
            'El correo ya está registrado'
        );

        expect(navegar).not.toHaveBeenCalled();
    });

    it('debe manejar errores de validacion HTTP 400', async () => {
        spyOn(console, 'error');

        const promesa = registro.registrar();

        httpMock.expectOne('/api/usuarios').flush(
            { mensaje: 'Datos invalidos' },
            { status: 400, statusText: 'Bad Request' }
        );

        await promesa;

        expect(registro.error).toContain(
            'Los datos ingresados no son válidos'
        );
    });

    it('debe manejar el servicio no disponible', async () => {
        spyOn(console, 'error');

        const promesa = registro.registrar();

        httpMock.expectOne('/api/usuarios').flush(
            { mensaje: 'Servicio no disponible' },
            { status: 503, statusText: 'Service Unavailable' }
        );

        await promesa;

        expect(registro.error).toContain(
            'No se pudo conectar'
        );

        expect(registro.cargando).toBeFalse();
    });

    it('debe manejar errores internos del servidor', async () => {
        spyOn(console, 'error');

        const promesa = registro.registrar();

        httpMock.expectOne('/api/usuarios').flush(
            { mensaje: 'Error interno' },
            { status: 500, statusText: 'Server Error' }
        );

        await promesa;

        expect(registro.error).toContain(
            'No se pudo registrar'
        );
    });

    it('debe impedir registros duplicados', async () => {
        registro.cargando = true;

        await registro.registrar();

        httpMock.expectNone('/api/usuarios');
    });
});
