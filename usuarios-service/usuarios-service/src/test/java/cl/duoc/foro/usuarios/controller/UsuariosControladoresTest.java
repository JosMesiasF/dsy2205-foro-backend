package cl.duoc.foro.usuarios.controller;

import cl.duoc.foro.usuarios.dto.ActualizarUsuarioRequest;
import cl.duoc.foro.usuarios.dto.LoginRequest;
import cl.duoc.foro.usuarios.dto.RegistroUsuarioRequest;
import cl.duoc.foro.usuarios.model.Usuario;
import cl.duoc.foro.usuarios.service.RecuperacionPasswordService;
import cl.duoc.foro.usuarios.service.UsuarioService;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;
import jakarta.servlet.http.HttpSession;
import org.junit.jupiter.api.Test;
import org.springframework.http.HttpStatus;
import org.springframework.web.server.ResponseStatusException;

import java.util.List;
import java.util.Optional;

import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.ArgumentMatchers.*;
import static org.mockito.Mockito.*;

class UsuariosControladoresTest {

    private Usuario crearUsuario() {
        Usuario u = new Usuario();
        u.setId(5L);
        u.setNombre("Usuario Demo");
        u.setCorreo("demo@example.com");
        u.setRol("USER");
        u.setPasswordHash("hash-no-exponer");
        return u;
    }

    @Test
    void listarUsuariosConvierteEntidadesARespuestas() {
        UsuarioService servicio = mock(UsuarioService.class);
        when(servicio.listarUsuarios()).thenReturn(List.of(crearUsuario()));
        var resultado = new UsuarioController(servicio).listarUsuarios();
        assertEquals(1, resultado.size());
        assertEquals("demo@example.com", resultado.get(0).correo());
        assertEquals("USER", resultado.get(0).rol());
    }

    @Test
    void obtenerUsuarioExistente() {
        UsuarioService servicio = mock(UsuarioService.class);
        when(servicio.buscarPorId(5L)).thenReturn(Optional.of(crearUsuario()));
        var respuesta = new UsuarioController(servicio).obtenerUsuario(5L);
        assertEquals(200, respuesta.getStatusCode().value());
        assertEquals(5L, respuesta.getBody().id());
    }

    @Test
    void obtenerUsuarioInexistenteDevuelve404() {
        UsuarioService servicio = mock(UsuarioService.class);
        when(servicio.buscarPorId(9L)).thenReturn(Optional.empty());
        assertEquals(404, new UsuarioController(servicio).obtenerUsuario(9L).getStatusCode().value());
    }

    @Test
    void registrarUsuarioDevuelve201() {
        UsuarioService servicio = mock(UsuarioService.class);
        var datos = new RegistroUsuarioRequest("Usuario Demo", "demo@example.com", "Clave2026!");
        when(servicio.registrarUsuario(datos)).thenReturn(crearUsuario());
        var respuesta = new UsuarioController(servicio).registrarUsuario(datos);
        assertEquals(201, respuesta.getStatusCode().value());
        assertEquals("Usuario Demo", respuesta.getBody().nombre());
    }

    @Test
    void actualizarUsuarioDevuelve200() {
        UsuarioService servicio = mock(UsuarioService.class);
        var datos = new ActualizarUsuarioRequest("Usuario Demo", "demo@example.com");
        when(servicio.actualizarUsuario(5L, datos)).thenReturn(crearUsuario());
        var respuesta = new UsuarioController(servicio).actualizarUsuario(5L, datos);
        assertEquals(200, respuesta.getStatusCode().value());
        assertEquals(5L, respuesta.getBody().id());
    }

    @Test
    void eliminarUsuarioDevuelve204() {
        UsuarioService servicio = mock(UsuarioService.class);
        var respuesta = new UsuarioController(servicio).eliminarUsuario(5L);
        assertEquals(204, respuesta.getStatusCode().value());
        verify(servicio).eliminarUsuario(5L);
    }

    @Test
    void loginDevuelveUsuario() {
        UsuarioService servicio = mock(UsuarioService.class);
        var datos = new LoginRequest("demo@example.com", "Clave2026!");
        when(servicio.iniciarSesion(datos)).thenReturn(crearUsuario());
        var respuesta = new UsuarioController(servicio).iniciarSesion(datos);
        assertEquals(200, respuesta.getStatusCode().value());
        assertEquals("demo@example.com", respuesta.getBody().correo());
    }

    @Test
    void solicitarRecuperacionNoRevelaSiExisteCorreo() {
        RecuperacionPasswordService servicio = mock(RecuperacionPasswordService.class);
        var resultado = new RecuperacionPasswordController(servicio)
                .solicitar(new RecuperacionPasswordController.SolicitarRequest("demo@example.com"));
        assertEquals(200, resultado.getStatusCode().value());
        assertTrue(resultado.getBody().containsKey("mensaje"));
        verify(servicio).solicitarRecuperacion("demo@example.com");
    }

    @Test
    void restablecerPasswordDevuelve204() {
        RecuperacionPasswordService servicio = mock(RecuperacionPasswordService.class);
        var resultado = new RecuperacionPasswordController(servicio)
                .restablecer(new RecuperacionPasswordController.RestablecerRequest(
                        "demo@example.com", "12345678", "NuevaClave2026!"));
        assertEquals(204, resultado.getStatusCode().value());
        verify(servicio).restablecerClave("demo@example.com", "12345678", "NuevaClave2026!");
    }

    @Test
    void iniciarSesionInvalidaSesionAnteriorYCreaNueva() {
        UsuarioService servicio = mock(UsuarioService.class);
        when(servicio.iniciarSesion(any(LoginRequest.class))).thenReturn(crearUsuario());
        HttpServletRequest req = mock(HttpServletRequest.class);
        HttpSession anterior = mock(HttpSession.class);
        HttpSession nueva = mock(HttpSession.class);
        when(req.getSession(false)).thenReturn(anterior);
        when(req.getSession(true)).thenReturn(nueva);
        var resultado = new SesionController(servicio)
                .iniciarSesion(new LoginRequest("demo@example.com", "Clave2026!"), req);
        assertEquals(5L, resultado.id());
        verify(anterior).invalidate();
        verify(nueva).setAttribute("NEXO_USUARIO_ID", 5L);
        verify(nueva).setMaxInactiveInterval(3600);
    }

    @Test
    void iniciarSesionSinSesionAnterior() {
        UsuarioService servicio = mock(UsuarioService.class);
        when(servicio.iniciarSesion(any(LoginRequest.class))).thenReturn(crearUsuario());
        HttpServletRequest req = mock(HttpServletRequest.class);
        HttpSession nueva = mock(HttpSession.class);
        when(req.getSession(true)).thenReturn(nueva);
        new SesionController(servicio)
                .iniciarSesion(new LoginRequest("demo@example.com", "Clave2026!"), req);
        verify(nueva).setAttribute("NEXO_USUARIO_ID", 5L);
    }

    @Test
    void obtenerSesionSinCookieDevuelve401() {
        UsuarioService servicio = mock(UsuarioService.class);
        HttpServletRequest req = mock(HttpServletRequest.class);
        HttpServletResponse resp = mock(HttpServletResponse.class);
        var error = assertThrows(ResponseStatusException.class,
                () -> new SesionController(servicio).obtenerSesion(req, resp));
        assertEquals(HttpStatus.UNAUTHORIZED, error.getStatusCode());
    }

    @Test
    void obtenerSesionSinIdentificadorValidoDevuelve401() {
        UsuarioService servicio = mock(UsuarioService.class);
        HttpServletRequest req = mock(HttpServletRequest.class);
        HttpServletResponse resp = mock(HttpServletResponse.class);
        HttpSession sesion = mock(HttpSession.class);
        when(req.getSession(false)).thenReturn(sesion);
        when(sesion.getAttribute("NEXO_USUARIO_ID")).thenReturn("5");
        var error = assertThrows(ResponseStatusException.class,
                () -> new SesionController(servicio).obtenerSesion(req, resp));
        assertEquals(HttpStatus.UNAUTHORIZED, error.getStatusCode());
    }

    @Test
    void obtenerSesionConUsuarioEliminadoDevuelve401() {
        UsuarioService servicio = mock(UsuarioService.class);
        HttpServletRequest req = mock(HttpServletRequest.class);
        HttpServletResponse resp = mock(HttpServletResponse.class);
        HttpSession sesion = mock(HttpSession.class);
        when(req.getSession(false)).thenReturn(sesion);
        when(sesion.getAttribute("NEXO_USUARIO_ID")).thenReturn(5L);
        when(servicio.buscarPorId(5L)).thenReturn(Optional.empty());
        var error = assertThrows(ResponseStatusException.class,
                () -> new SesionController(servicio).obtenerSesion(req, resp));
        assertEquals(HttpStatus.UNAUTHORIZED, error.getStatusCode());
    }

    @Test
    void obtenerSesionExistenteEntregaTokenCsrf() {
        UsuarioService servicio = mock(UsuarioService.class);
        HttpServletRequest req = mock(HttpServletRequest.class);
        HttpServletResponse resp = mock(HttpServletResponse.class);
        HttpSession sesion = mock(HttpSession.class);
        when(req.getSession(false)).thenReturn(sesion);
        when(sesion.getAttribute("NEXO_USUARIO_ID")).thenReturn(5L);
        when(sesion.getAttribute("NEXO_CSRF_TOKEN")).thenReturn("token-existente");
        when(servicio.buscarPorId(5L)).thenReturn(Optional.of(crearUsuario()));
        var resultado = new SesionController(servicio).obtenerSesion(req, resp);
        assertEquals("demo@example.com", resultado.correo());
        verify(resp).setHeader("X-CSRF-Token", "token-existente");
        verify(resp).setHeader("Cache-Control", "no-store");
    }

    @Test
    void obtenerSesionGeneraTokenCsrfCuandoNoExiste() {
        UsuarioService servicio = mock(UsuarioService.class);
        HttpServletRequest req = mock(HttpServletRequest.class);
        HttpServletResponse resp = mock(HttpServletResponse.class);
        HttpSession sesion = mock(HttpSession.class);
        when(req.getSession(false)).thenReturn(sesion);
        when(sesion.getAttribute("NEXO_USUARIO_ID")).thenReturn(5L);
        when(servicio.buscarPorId(5L)).thenReturn(Optional.of(crearUsuario()));
        new SesionController(servicio).obtenerSesion(req, resp);
        verify(sesion).setAttribute(eq("NEXO_CSRF_TOKEN"), argThat(s -> s instanceof String && !((String) s).isBlank()));
        verify(resp).setHeader(eq("X-CSRF-Token"), anyString());
    }

    @Test
    void cerrarSesionSinSesionNoHaceNada() {
        HttpServletRequest req = mock(HttpServletRequest.class);
        new SesionController(mock(UsuarioService.class)).cerrarSesion(req, null);
        verify(req).getSession(false);
    }

    @Test
    void cerrarSesionConTokenFaltanteDevuelve403() {
        HttpServletRequest req = mock(HttpServletRequest.class);
        HttpSession sesion = mock(HttpSession.class);
        when(req.getSession(false)).thenReturn(sesion);
        when(sesion.getAttribute("NEXO_CSRF_TOKEN")).thenReturn("token-esperado");
        var error = assertThrows(ResponseStatusException.class,
                () -> new SesionController(mock(UsuarioService.class)).cerrarSesion(req, null));
        assertEquals(HttpStatus.FORBIDDEN, error.getStatusCode());
    }

    @Test
    void cerrarSesionConTokenErroneoDevuelve403() {
        HttpServletRequest req = mock(HttpServletRequest.class);
        HttpSession sesion = mock(HttpSession.class);
        when(req.getSession(false)).thenReturn(sesion);
        when(sesion.getAttribute("NEXO_CSRF_TOKEN")).thenReturn("token-esperado");
        var error = assertThrows(ResponseStatusException.class,
                () -> new SesionController(mock(UsuarioService.class)).cerrarSesion(req, "incorrecto"));
        assertEquals(HttpStatus.FORBIDDEN, error.getStatusCode());
    }

    @Test
    void cerrarSesionConTokenValidoInvalidaSesion() {
        HttpServletRequest req = mock(HttpServletRequest.class);
        HttpSession sesion = mock(HttpSession.class);
        when(req.getSession(false)).thenReturn(sesion);
        when(sesion.getAttribute("NEXO_CSRF_TOKEN")).thenReturn("token-correcto");
        new SesionController(mock(UsuarioService.class)).cerrarSesion(req, "token-correcto");
        verify(sesion).invalidate();
    }
}
