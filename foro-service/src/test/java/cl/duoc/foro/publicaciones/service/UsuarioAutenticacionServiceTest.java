package cl.duoc.foro.publicaciones.service;

import com.sun.net.httpserver.HttpExchange;
import com.sun.net.httpserver.HttpServer;
import org.junit.jupiter.api.AfterEach;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.function.Executable;
import org.springframework.http.HttpStatus;
import org.springframework.web.client.RestClient;
import org.springframework.web.server.ResponseStatusException;

import java.io.IOException;
import java.io.OutputStream;
import java.lang.reflect.Field;
import java.net.InetSocketAddress;
import java.nio.charset.StandardCharsets;
import java.util.Base64;

import static org.junit.jupiter.api.Assertions.*;

/**
 * Pruebas unitarias del servicio de autenticacion utilizando un servidor HTTP
 * local de prueba. No se necesita Oracle ni ejecutar usuarios-service.
 */
class UsuarioAutenticacionServiceTest {

    private static final String USUARIO_JSON =
            "{\"id\":42,\"nombre\":\"Usuario prueba\",\"correo\":\"prueba@example.com\",\"rol\":\"USER\"}";
    private static final String SESSION_ID = "abcdefghijklmnop";

    private HttpServer servidor;
    private UsuarioAutenticacionService servicio;
    private volatile int codigoHttp;
    private volatile String respuestaJson;
    private volatile String ultimaRuta;
    private volatile String ultimoMetodo;
    private volatile String ultimaCookie;
    private volatile String ultimoCuerpo;
    private volatile String ultimoContentType;

    @BeforeEach
    void preparar() throws Exception {
        codigoHttp = 200;
        respuestaJson = USUARIO_JSON;
        servidor = HttpServer.create(new InetSocketAddress("127.0.0.1", 0), 0);
        servidor.createContext("/api/usuarios/", intercambio -> {
            ultimaRuta = intercambio.getRequestURI().getPath();
            ultimoMetodo = intercambio.getRequestMethod();
            ultimaCookie = intercambio.getRequestHeaders().getFirst("Cookie");
            ultimoContentType = intercambio.getRequestHeaders().getFirst("Content-Type");
            ultimoCuerpo = new String(intercambio.getRequestBody().readAllBytes(), StandardCharsets.UTF_8);
            responder(intercambio, codigoHttp, respuestaJson);
        });
        servidor.start();

        servicio = new UsuarioAutenticacionService();
        // El cliente es privado y final en el codigo original. Solo se sustituye
        // en esta instancia de prueba por una API HTTP local, sin modificar produccion.
        Field campo = UsuarioAutenticacionService.class.getDeclaredField("cliente");
        campo.setAccessible(true);
        campo.set(servicio, RestClient.create("http://127.0.0.1:" + servidor.getAddress().getPort()));
    }

    @AfterEach
    void cerrar() {
        if (servidor != null) servidor.stop(0);
    }

    private static void responder(HttpExchange intercambio, int estado, String json) throws IOException {
        intercambio.getResponseHeaders().set("Content-Type", "application/json");
        if (estado == 204) {
            intercambio.sendResponseHeaders(204, -1);
            intercambio.close();
            return;
        }
        byte[] bytes = json.getBytes(StandardCharsets.UTF_8);
        intercambio.sendResponseHeaders(estado, bytes.length);
        try (OutputStream salida = intercambio.getResponseBody()) {
            salida.write(bytes);
        }
    }

    private static String basic(String correo, String clave) {
        return "Basic " + Base64.getEncoder().encodeToString(
                (correo + ":" + clave).getBytes(StandardCharsets.UTF_8));
    }

    private static void esperarEstado(HttpStatus estado, Executable accion) {
        ResponseStatusException error = assertThrows(ResponseStatusException.class, accion);
        assertEquals(estado.value(), error.getStatusCode().value());
    }

    @Test void basicDevuelveUsuarioAutenticado() {
        var usuario = servicio.obtenerUsuarioAutenticado(basic("prueba@example.com", "Clave123!"));
        assertEquals(42L, usuario.id());
        assertEquals("Usuario prueba", usuario.nombre());
        assertEquals("prueba@example.com", usuario.correo());
        assertEquals("USER", usuario.rol());
        assertEquals("/api/usuarios/login", ultimaRuta);
        assertEquals("POST", ultimoMetodo);
        assertTrue(ultimoContentType.startsWith("application/json"));
        assertTrue(ultimoCuerpo.contains("prueba@example.com"));
        assertTrue(ultimoCuerpo.contains("Clave123!"));
    }

    @Test void obtenerUsuarioIdDelegaEnAutenticacion() {
        assertEquals(42L, servicio.obtenerUsuarioId(basic("prueba@example.com", "Clave123!")));
    }

    @Test void passwordPuedeContenerDosPuntos() {
        servicio.obtenerUsuarioAutenticado(basic("prueba@example.com", "clave:con:dos:puntos"));
        assertTrue(ultimoCuerpo.contains("clave:con:dos:puntos"));
    }

    @Test void autorizacionNulaEs401() {
        esperarEstado(HttpStatus.UNAUTHORIZED, () -> servicio.obtenerUsuarioAutenticado(null));
    }

    @Test void encabezadoBearerEs401() {
        esperarEstado(HttpStatus.UNAUTHORIZED, () -> servicio.obtenerUsuarioAutenticado("Bearer abc"));
    }

    @Test void encabezadoBasicEnMinusculasEs401() {
        esperarEstado(HttpStatus.UNAUTHORIZED, () -> servicio.obtenerUsuarioAutenticado("basic abc"));
    }

    @Test void base64InvalidoEs401() {
        esperarEstado(HttpStatus.UNAUTHORIZED, () -> servicio.obtenerUsuarioAutenticado("Basic !!!!!"));
    }

    @Test void basicSinSeparadorEs401() {
        String valor = Base64.getEncoder().encodeToString("sinSeparador".getBytes(StandardCharsets.UTF_8));
        esperarEstado(HttpStatus.UNAUTHORIZED, () -> servicio.obtenerUsuarioAutenticado("Basic " + valor));
    }

    @Test void basicConCorreoVacioEs401() {
        esperarEstado(HttpStatus.UNAUTHORIZED, () -> servicio.obtenerUsuarioAutenticado(basic("", "clave")));
    }

    @Test void basicConClaveVaciaEs401() {
        esperarEstado(HttpStatus.UNAUTHORIZED, () -> servicio.obtenerUsuarioAutenticado(basic("correo@example.com", "")));
    }

    @Test void basicConCorreoEnBlancoEs401() {
        esperarEstado(HttpStatus.UNAUTHORIZED, () -> servicio.obtenerUsuarioAutenticado(basic("   ", "clave")));
    }

    @Test void loginRechazadoPorUsuariosServiceEs401() {
        codigoHttp = 401;
        respuestaJson = "{\"error\":\"incorrecto\"}";
        esperarEstado(HttpStatus.UNAUTHORIZED,
                () -> servicio.obtenerUsuarioAutenticado(basic("correo@example.com", "incorrecta")));
    }

    @Test void loginProhibidoPorUsuariosServiceEs401() {
        codigoHttp = 403;
        esperarEstado(HttpStatus.UNAUTHORIZED,
                () -> servicio.obtenerUsuarioAutenticado(basic("correo@example.com", "clave")));
    }

    @Test void loginRespuestaNulaEs503() {
        respuestaJson = "null";
        esperarEstado(HttpStatus.SERVICE_UNAVAILABLE,
                () -> servicio.obtenerUsuarioAutenticado(basic("correo@example.com", "clave")));
    }

    @Test void loginRespuestaSinIdEs503() {
        respuestaJson = "{\"id\":null,\"nombre\":\"Sin id\",\"rol\":\"USER\"}";
        esperarEstado(HttpStatus.SERVICE_UNAVAILABLE,
                () -> servicio.obtenerUsuarioAutenticado(basic("correo@example.com", "clave")));
    }

    @Test void loginRespuesta204Es503() {
        codigoHttp = 204;
        esperarEstado(HttpStatus.SERVICE_UNAVAILABLE,
                () -> servicio.obtenerUsuarioAutenticado(basic("correo@example.com", "clave")));
    }

    @Test void loginErrorServidorEs503() {
        codigoHttp = 500;
        esperarEstado(HttpStatus.SERVICE_UNAVAILABLE,
                () -> servicio.obtenerUsuarioAutenticado(basic("correo@example.com", "clave")));
    }

    @Test void loginSinConexionEs503() {
        servidor.stop(0);
        servidor = null;
        esperarEstado(HttpStatus.SERVICE_UNAVAILABLE,
                () -> servicio.obtenerUsuarioAutenticado(basic("correo@example.com", "clave")));
    }

    @Test void cookieValidaDevuelveUsuario() {
        var usuario = servicio.obtenerUsuarioDesdeSesion(SESSION_ID);
        assertEquals(42L, usuario.id());
        assertEquals("/api/usuarios/sesion", ultimaRuta);
        assertEquals("GET", ultimoMetodo);
        assertEquals("JSESSIONID=" + SESSION_ID, ultimaCookie);
    }

    @Test void sesionNulaEs401() {
        esperarEstado(HttpStatus.UNAUTHORIZED, () -> servicio.obtenerUsuarioDesdeSesion(null));
    }

    @Test void sesionMuyCortaEs401() {
        esperarEstado(HttpStatus.UNAUTHORIZED, () -> servicio.obtenerUsuarioDesdeSesion("abc123"));
    }

    @Test void sesionMuyLargaEs401() {
        esperarEstado(HttpStatus.UNAUTHORIZED, () -> servicio.obtenerUsuarioDesdeSesion("a".repeat(201)));
    }

    @Test void sesionConCaracteresInvalidosEs401() {
        esperarEstado(HttpStatus.UNAUTHORIZED, () -> servicio.obtenerUsuarioDesdeSesion("abcdefghijklmnop/"));
    }

    @Test void sesionConEspaciosEs401() {
        esperarEstado(HttpStatus.UNAUTHORIZED, () -> servicio.obtenerUsuarioDesdeSesion("abcd efghijklmnop"));
    }

    @Test void sesionAdmiteGuionesYGuionesBajos() {
        var usuario = servicio.obtenerUsuarioDesdeSesion("abcd_efgh-ijklmnop");
        assertEquals(42L, usuario.id());
    }

    @Test void sesionRespuestaNulaEs401() {
        respuestaJson = "null";
        esperarEstado(HttpStatus.UNAUTHORIZED, () -> servicio.obtenerUsuarioDesdeSesion(SESSION_ID));
    }

    @Test void sesionRespuestaSinIdEs401() {
        respuestaJson = "{\"id\":null,\"rol\":\"USER\"}";
        esperarEstado(HttpStatus.UNAUTHORIZED, () -> servicio.obtenerUsuarioDesdeSesion(SESSION_ID));
    }

    @Test void sesionSinContenidoEs401() {
        codigoHttp = 204;
        esperarEstado(HttpStatus.UNAUTHORIZED, () -> servicio.obtenerUsuarioDesdeSesion(SESSION_ID));
    }

    @Test void sesionExpiradaEs401() {
        codigoHttp = 401;
        esperarEstado(HttpStatus.UNAUTHORIZED, () -> servicio.obtenerUsuarioDesdeSesion(SESSION_ID));
    }

    @Test void sesionProhibidaEs401() {
        codigoHttp = 403;
        esperarEstado(HttpStatus.UNAUTHORIZED, () -> servicio.obtenerUsuarioDesdeSesion(SESSION_ID));
    }

    @Test void sesionErrorServidorEs503() {
        codigoHttp = 500;
        esperarEstado(HttpStatus.SERVICE_UNAVAILABLE, () -> servicio.obtenerUsuarioDesdeSesion(SESSION_ID));
    }

    @Test void sesionSinConexionEs503() {
        servidor.stop(0);
        servidor = null;
        esperarEstado(HttpStatus.SERVICE_UNAVAILABLE, () -> servicio.obtenerUsuarioDesdeSesion(SESSION_ID));
    }

    @Test void usuarioRemotoConservaSusCampos() {
        var usuario = new UsuarioAutenticacionService.UsuarioRemoto(7L, "Nombre", "x@y.cl", "ADMIN");
        assertEquals(7L, usuario.id());
        assertEquals("Nombre", usuario.nombre());
        assertEquals("x@y.cl", usuario.correo());
        assertEquals("ADMIN", usuario.rol());
        assertEquals(usuario, new UsuarioAutenticacionService.UsuarioRemoto(7L, "Nombre", "x@y.cl", "ADMIN"));
    }
}
