package cl.duoc.foro.moderacion.service;

import cl.duoc.foro.moderacion.controller.ModeracionController;
import com.sun.net.httpserver.HttpExchange;
import com.sun.net.httpserver.HttpServer;
import org.junit.jupiter.api.AfterEach;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.function.Executable;
import org.springframework.http.HttpStatus;
import org.springframework.web.server.ResponseStatusException;

import java.io.IOException;
import java.io.OutputStream;
import java.net.InetSocketAddress;
import java.nio.charset.StandardCharsets;
import java.util.Base64;

import static org.junit.jupiter.api.Assertions.*;

/**
 * Pruebas de moderacion sin Oracle ni servicios Docker:
 * se simulan las APIs HTTP de usuarios-service y foro-service.
 */
class ModeracionServiceTest {

    private HttpServer servidorUsuarios;
    private HttpServer servidorForo;
    private ModeracionService servicio;
    private volatile int estadoUsuarios;
    private volatile String respuestaUsuarios;
    private volatile int estadoForo;
    private volatile String ultimaRutaForo;
    private volatile String ultimaAutorizacionForo;
    private volatile String ultimoMetodoForo;

    private static final String ADMIN_JSON =
            "{\"id\":1,\"nombre\":\"Administrador\",\"correo\":\"admin@ejemplo.cl\",\"rol\":\"ADMIN\"}";

    @BeforeEach
    void preparar() throws IOException {
        estadoUsuarios = 200;
        respuestaUsuarios = ADMIN_JSON;
        estadoForo = 204;
        ultimaRutaForo = null;
        ultimaAutorizacionForo = null;
        ultimoMetodoForo = null;

        servidorUsuarios = HttpServer.create(new InetSocketAddress("127.0.0.1", 0), 0);
        servidorUsuarios.createContext("/api/usuarios/login", intercambio -> {
            intercambio.getRequestBody().readAllBytes();
            responder(intercambio, estadoUsuarios, respuestaUsuarios);
        });
        servidorUsuarios.start();

        servidorForo = HttpServer.create(new InetSocketAddress("127.0.0.1", 0), 0);
        servidorForo.createContext("/api/", intercambio -> {
            ultimaRutaForo = intercambio.getRequestURI().getPath();
            ultimoMetodoForo = intercambio.getRequestMethod();
            ultimaAutorizacionForo = intercambio.getRequestHeaders().getFirst("Authorization");
            intercambio.getRequestBody().readAllBytes();
            responder(intercambio, estadoForo, "{\"error\":\"Prueba\"}");
        });
        servidorForo.start();

        servicio = new ModeracionService(
                "http://127.0.0.1:" + servidorUsuarios.getAddress().getPort(),
                "http://127.0.0.1:" + servidorForo.getAddress().getPort()
        );
    }

    @AfterEach
    void cerrar() {
        if (servidorUsuarios != null) servidorUsuarios.stop(0);
        if (servidorForo != null) servidorForo.stop(0);
    }

    private static String basic(String usuario, String clave) {
        String credenciales = usuario + ":" + clave;
        return "Basic " + Base64.getEncoder().encodeToString(
                credenciales.getBytes(StandardCharsets.UTF_8));
    }

    private static void responder(HttpExchange intercambio, int estado, String cuerpo) throws IOException {
        intercambio.getResponseHeaders().set("Content-Type", "application/json");
        if (estado == 204) {
            intercambio.sendResponseHeaders(204, -1);
            intercambio.close();
            return;
        }
        byte[] contenido = cuerpo.getBytes(StandardCharsets.UTF_8);
        intercambio.sendResponseHeaders(estado, contenido.length);
        try (OutputStream salida = intercambio.getResponseBody()) {
            salida.write(contenido);
        }
    }

    private static void comprobarEstado(HttpStatus esperado, Executable accion) {
        ResponseStatusException error = assertThrows(ResponseStatusException.class, accion);
        assertEquals(esperado.value(), error.getStatusCode().value());
    }

    @Test
    void administradorPuedeEliminarTema() {
        String autorizacion = basic("admin@ejemplo.cl", "Clave123!");
        assertDoesNotThrow(() -> servicio.eliminarTema(12L, autorizacion));
        assertEquals("/api/temas/12", ultimaRutaForo);
        assertEquals("DELETE", ultimoMetodoForo);
        assertEquals(autorizacion, ultimaAutorizacionForo);
    }

    @Test
    void administradorPuedeEliminarComentario() {
        assertDoesNotThrow(() -> servicio.eliminarComentario(5L, basic("admin", "clave")));
        assertEquals("/api/comentarios/5", ultimaRutaForo);
        assertEquals("DELETE", ultimoMetodoForo);
    }

    @Test
    void autorizacionNulaEs401() {
        comprobarEstado(HttpStatus.UNAUTHORIZED, () -> servicio.eliminarTema(1L, null));
    }

    @Test
    void autorizacionSinBasicEs401() {
        comprobarEstado(HttpStatus.UNAUTHORIZED, () -> servicio.eliminarTema(1L, "Bearer token"));
    }

    @Test
    void base64InvalidoEs401() {
        comprobarEstado(HttpStatus.UNAUTHORIZED, () -> servicio.eliminarTema(1L, "Basic !!!"));
    }

    @Test
    void credencialSinSeparadorEs401() {
        String token = Base64.getEncoder().encodeToString("soloUsuario".getBytes(StandardCharsets.UTF_8));
        comprobarEstado(HttpStatus.UNAUTHORIZED, () -> servicio.eliminarTema(1L, "Basic " + token));
    }

    @Test
    void usuarioVacioEs401() {
        comprobarEstado(HttpStatus.UNAUTHORIZED, () -> servicio.eliminarTema(1L, basic("", "clave")));
    }

    @Test
    void contrasenaVaciaEs401() {
        comprobarEstado(HttpStatus.UNAUTHORIZED, () -> servicio.eliminarTema(1L, basic("usuario", "")));
    }

    @Test
    void loginRechazadoEs401() {
        estadoUsuarios = 401;
        comprobarEstado(HttpStatus.UNAUTHORIZED, () -> servicio.eliminarTema(1L, basic("usuario", "mala")));
    }

    @Test
    void errorDelServicioUsuariosEs502() {
        estadoUsuarios = 500;
        comprobarEstado(HttpStatus.BAD_GATEWAY, () -> servicio.eliminarTema(1L, basic("usuario", "clave")));
    }

    @Test
    void usuariosNoDisponibleEs502() {
        servidorUsuarios.stop(0);
        comprobarEstado(HttpStatus.BAD_GATEWAY, () -> servicio.eliminarTema(1L, basic("usuario", "clave")));
    }

    @Test
    void respuestaSinUsuarioEs401() {
        respuestaUsuarios = "null";
        comprobarEstado(HttpStatus.UNAUTHORIZED, () -> servicio.eliminarTema(1L, basic("usuario", "clave")));
    }

    @Test
    void respuestaSinIdEs401() {
        respuestaUsuarios = "{\"id\":null,\"rol\":\"ADMIN\"}";
        comprobarEstado(HttpStatus.UNAUTHORIZED, () -> servicio.eliminarTema(1L, basic("usuario", "clave")));
    }

    @Test
    void rolUserNoPuedeModerar() {
        respuestaUsuarios = "{\"id\":2,\"rol\":\"USER\"}";
        comprobarEstado(HttpStatus.FORBIDDEN, () -> servicio.eliminarTema(1L, basic("usuario", "clave")));
        assertNull(ultimaRutaForo);
    }

    @Test
    void rolAdminNoDistingueMayusculas() {
        respuestaUsuarios = "{\"id\":1,\"rol\":\"admin\"}";
        assertDoesNotThrow(() -> servicio.eliminarTema(1L, basic("usuario", "clave")));
    }

    @Test
    void foroDevuelve404YSeConservaElEstado() {
        estadoForo = 404;
        comprobarEstado(HttpStatus.NOT_FOUND, () -> servicio.eliminarTema(99L, basic("usuario", "clave")));
    }

    @Test
    void foroDevuelve500YSeConservaElEstado() {
        estadoForo = 500;
        comprobarEstado(HttpStatus.INTERNAL_SERVER_ERROR,
                () -> servicio.eliminarComentario(4L, basic("usuario", "clave")));
    }

    @Test
    void foroNoDisponibleEs502() {
        servidorForo.stop(0);
        comprobarEstado(HttpStatus.BAD_GATEWAY,
                () -> servicio.eliminarTema(1L, basic("usuario", "clave")));
    }

    @Test
    void controladorDelegaEliminarTema() {
        ModeracionController controlador = new ModeracionController(servicio);
        assertDoesNotThrow(() -> controlador.eliminarTema(8L, basic("usuario", "clave")));
        assertEquals("/api/temas/8", ultimaRutaForo);
    }

    @Test
    void controladorDelegaEliminarComentario() {
        ModeracionController controlador = new ModeracionController(servicio);
        assertDoesNotThrow(() -> controlador.eliminarComentario(3L, basic("usuario", "clave")));
        assertEquals("/api/comentarios/3", ultimaRutaForo);
    }
}
