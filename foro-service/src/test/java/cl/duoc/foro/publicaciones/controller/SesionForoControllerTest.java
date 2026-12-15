package cl.duoc.foro.publicaciones.controller;

import cl.duoc.foro.publicaciones.service.UsuarioAutenticacionService;
import cl.duoc.foro.publicaciones.service.UsuarioAutenticacionService.UsuarioRemoto;
import org.junit.jupiter.api.Test;
import org.springframework.http.HttpStatus;
import org.springframework.web.server.ResponseStatusException;

import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.Mockito.*;

/** Verifica que el controlador delega la comprobacion de la cookie. */
class SesionForoControllerTest {

    @Test void devuelveElUsuarioAutenticado() {
        UsuarioAutenticacionService servicio = mock(UsuarioAutenticacionService.class);
        UsuarioRemoto usuario = new UsuarioRemoto(9L, "Ana", "ana@example.com", "USER");
        when(servicio.obtenerUsuarioDesdeSesion("abcdefghijklmnop")).thenReturn(usuario);
        assertSame(usuario, new SesionForoController(servicio).validarSesion("abcdefghijklmnop"));
        verify(servicio).obtenerUsuarioDesdeSesion("abcdefghijklmnop");
    }

    @Test void delegaLaCookieAusente() {
        UsuarioAutenticacionService servicio = mock(UsuarioAutenticacionService.class);
        new SesionForoController(servicio).validarSesion(null);
        verify(servicio).obtenerUsuarioDesdeSesion(null);
    }

    @Test void propagaElErrorDeAutenticacion() {
        UsuarioAutenticacionService servicio = mock(UsuarioAutenticacionService.class);
        when(servicio.obtenerUsuarioDesdeSesion("cookie-invalida"))
                .thenThrow(new ResponseStatusException(HttpStatus.UNAUTHORIZED));
        ResponseStatusException error = assertThrows(ResponseStatusException.class,
                () -> new SesionForoController(servicio).validarSesion("cookie-invalida"));
        assertEquals(401, error.getStatusCode().value());
    }
}
