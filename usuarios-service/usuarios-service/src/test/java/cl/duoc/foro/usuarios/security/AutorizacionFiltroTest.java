package cl.duoc.foro.usuarios.security;

import cl.duoc.foro.usuarios.model.Usuario;
import cl.duoc.foro.usuarios.repository.UsuarioRepository;
import cl.duoc.foro.usuarios.util.PasswordUtil;
import jakarta.servlet.FilterChain;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;

import java.nio.charset.StandardCharsets;
import java.util.Base64;
import java.util.Optional;

import static org.mockito.ArgumentMatchers.*;
import static org.mockito.Mockito.*;

class AutorizacionFiltroTest {
    private UsuarioRepository repo;
    private AutorizacionFiltro filtro;
    private HttpServletRequest req;
    private HttpServletResponse resp;
    private FilterChain chain;

    @BeforeEach
    void preparar() {
        repo = mock(UsuarioRepository.class);
        filtro = new AutorizacionFiltro(repo);
        req = mock(HttpServletRequest.class);
        resp = mock(HttpServletResponse.class);
        chain = mock(FilterChain.class);
    }

    private void ruta(String metodo, String path) {
        when(req.getMethod()).thenReturn(metodo);
        when(req.getServletPath()).thenReturn(path);
    }

    private String credencial(String correo, String clave) {
        return "Basic " + Base64.getEncoder().encodeToString(
                (correo + ":" + clave).getBytes(StandardCharsets.UTF_8));
    }

    private void usuario(String rol, long id) {
        Usuario u = new Usuario();
        u.setId(id);
        u.setNombre("Demo");
        u.setCorreo("demo@example.com");
        u.setRol(rol);
        u.setPasswordHash(PasswordUtil.generarHash("Clave2026!"));
        when(repo.findByCorreo("demo@example.com")).thenReturn(Optional.of(u));
        when(req.getHeader("Authorization")).thenReturn(credencial(" DEMO@EXAMPLE.COM ", "Clave2026!"));
    }

    @Test
    void rutasFueraDeUsuariosSonPublicas() throws Exception {
        ruta("GET", "/health");
        filtro.doFilter(req, resp, chain);
        verify(chain).doFilter(req, resp);
    }

    @Test
    void registroPublico() throws Exception {
        ruta("POST", "/api/usuarios");
        filtro.doFilter(req, resp, chain);
        verify(chain).doFilter(req, resp);
    }

    @Test
    void loginPublico() throws Exception {
        ruta("POST", "/api/usuarios/login");
        filtro.doFilter(req, resp, chain);
        verify(chain).doFilter(req, resp);
    }

    @Test
    void sinAuthorizationDevuelve401() throws Exception {
        ruta("GET", "/api/usuarios");
        filtro.doFilter(req, resp, chain);
        verify(resp).sendError(eq(401), anyString());
        verify(resp).setHeader(eq("WWW-Authenticate"), contains("Basic"));
        verifyNoInteractions(chain);
    }

    @Test
    void authorizationNoBasicDevuelve401() throws Exception {
        ruta("GET", "/api/usuarios");
        when(req.getHeader("Authorization")).thenReturn("Bearer token");
        filtro.doFilter(req, resp, chain);
        verify(resp).sendError(eq(401), anyString());
    }

    @Test
    void basicMalFormadoDevuelve401() throws Exception {
        ruta("GET", "/api/usuarios");
        when(req.getHeader("Authorization")).thenReturn("Basic !!!");
        filtro.doFilter(req, resp, chain);
        verify(resp).sendError(eq(401), anyString());
    }

    @Test
    void basicSinSeparadorDevuelve401() throws Exception {
        ruta("GET", "/api/usuarios");
        when(req.getHeader("Authorization")).thenReturn("Basic " +
                Base64.getEncoder().encodeToString("sin-dos-puntos".getBytes(StandardCharsets.UTF_8)));
        filtro.doFilter(req, resp, chain);
        verify(resp).sendError(eq(401), anyString());
    }

    @Test
    void usuarioInexistenteDevuelve401() throws Exception {
        ruta("GET", "/api/usuarios");
        when(req.getHeader("Authorization")).thenReturn(credencial("noexiste@example.com", "Clave2026!"));
        filtro.doFilter(req, resp, chain);
        verify(resp).sendError(eq(401), anyString());
    }

    @Test
    void passwordIncorrectoDevuelve401() throws Exception {
        ruta("GET", "/api/usuarios");
        usuario("USER", 5L);
        when(req.getHeader("Authorization")).thenReturn(credencial("demo@example.com", "incorrecto"));
        filtro.doFilter(req, resp, chain);
        verify(resp).sendError(eq(401), anyString());
    }

    @Test
    void administradorPuedeConsultarUsuarios() throws Exception {
        ruta("GET", "/api/usuarios");
        usuario("ADMIN", 5L);
        filtro.doFilter(req, resp, chain);
        verify(chain).doFilter(req, resp);
    }

    @Test
    void usuarioPuedeConsultarSuPerfil() throws Exception {
        ruta("GET", "/api/usuarios/5");
        usuario("USER", 5L);
        filtro.doFilter(req, resp, chain);
        verify(chain).doFilter(req, resp);
    }

    @Test
    void usuarioPuedeActualizarSuPerfil() throws Exception {
        ruta("PUT", "/api/usuarios/5");
        usuario("USER", 5L);
        filtro.doFilter(req, resp, chain);
        verify(chain).doFilter(req, resp);
    }

    @Test
    void usuarioNoPuedeModificarOtroPerfil() throws Exception {
        ruta("PUT", "/api/usuarios/7");
        usuario("USER", 5L);
        filtro.doFilter(req, resp, chain);
        verify(resp).sendError(eq(403), anyString());
    }

    @Test
    void usuarioNoPuedeListarTodos() throws Exception {
        ruta("GET", "/api/usuarios");
        usuario("USER", 5L);
        filtro.doFilter(req, resp, chain);
        verify(resp).sendError(eq(403), anyString());
    }

    @Test
    void usuarioNoPuedeEliminarUsuarios() throws Exception {
        ruta("DELETE", "/api/usuarios/5");
        usuario("USER", 5L);
        filtro.doFilter(req, resp, chain);
        verify(resp).sendError(eq(403), anyString());
    }
}
