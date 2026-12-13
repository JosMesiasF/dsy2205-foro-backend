
import { TestBed } from '@angular/core/testing';
import { Router } from '@angular/router';

import { Login } from './login';
import { Auth } from '../../services/auth';

describe('NEXO - Login', () => {
    let login: Login;
    let iniciarSesion: jasmine.Spy;
    let navegar: jasmine.Spy;

    beforeEach(() => {
        iniciarSesion = jasmine.createSpy('iniciarSesion')
            .and.resolveTo(true);

        navegar = jasmine.createSpy('navigateByUrl')
            .and.resolveTo(true);

        TestBed.configureTestingModule({
            providers: [
                {
                    provide: Auth,
                    useValue: { iniciarSesion }
                },
                {
                    provide: Router,
                    useValue: { navigateByUrl: navegar }
                }
            ]
        });

        login = TestBed.runInInjectionContext(
            () => new Login()
        );
    });

    it('debe iniciar con los campos vacios', () => {
        expect(login.correo).toBe('');
        expect(login.clave).toBe('');
        expect(login.error).toBe('');
        expect(login.cargando).toBeFalse();
    });

    it('debe iniciar sesion y redirigir al inicio', async () => {
        login.correo = 'admin.foro@example.com';
        login.clave = 'ClavePrueba123!';

        await login.ingresar();

        expect(iniciarSesion).toHaveBeenCalledWith(
            'admin.foro@example.com',
            'ClavePrueba123!'
        );

        expect(navegar).toHaveBeenCalledWith('/');
        expect(login.error).toBe('');
        expect(login.cargando).toBeFalse();
    });

    it('debe mostrar error con credenciales incorrectas', async () => {
        iniciarSesion.and.resolveTo(false);

        login.correo = 'usuario@ejemplo.cl';
        login.clave = 'Incorrecta';

        await login.ingresar();

        expect(login.error).toContain(
            'Correo o contraseña incorrectos'
        );
        expect(navegar).not.toHaveBeenCalled();
        expect(login.cargando).toBeFalse();
    });

    it('debe impedir solicitudes duplicadas', async () => {
        login.cargando = true;

        await login.ingresar();

        expect(iniciarSesion).not.toHaveBeenCalled();
        expect(navegar).not.toHaveBeenCalled();
    });

    it('debe liberar el estado de carga si ocurre un error', async () => {
        iniciarSesion.and.returnValue(
            Promise.reject(new Error('Servicio no disponible'))
        );

        await expectAsync(login.ingresar()).toBeRejected();

        expect(login.cargando).toBeFalse();
        expect(navegar).not.toHaveBeenCalled();
    });
});
