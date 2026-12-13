
package cl.duoc.foro.usuarios.controller;

import cl.duoc.foro.usuarios.dto.LoginRequest;
import cl.duoc.foro.usuarios.dto.UsuarioResponse;
import cl.duoc.foro.usuarios.service.UsuarioService;

import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;
import jakarta.servlet.http.HttpSession;

import org.springframework.http.HttpStatus;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.server.ResponseStatusException;

import java.nio.charset.StandardCharsets;
import java.security.MessageDigest;
import java.security.SecureRandom;
import java.util.Base64;

@RestController
@RequestMapping("/api/usuarios/sesion")
public class SesionController {

    private static final String USUARIO_ID = "NEXO_USUARIO_ID";
    private static final String CSRF_TOKEN = "NEXO_CSRF_TOKEN";

    private static final SecureRandom RANDOM = new SecureRandom();

    private final UsuarioService usuarioService;

    public SesionController(UsuarioService usuarioService) {
        this.usuarioService = usuarioService;
    }

    // POST: Iniciar sesion con credenciales reales
    @PostMapping
    public UsuarioResponse iniciarSesion(
            @RequestBody LoginRequest datos,
            HttpServletRequest request) {

        var usuario = usuarioService.iniciarSesion(datos);

        HttpSession anterior = request.getSession(false);

        if (anterior != null) {
            anterior.invalidate();
        }

        HttpSession sesion = request.getSession(true);

        sesion.setAttribute(USUARIO_ID, usuario.getId());

        // Una hora de inactividad
        sesion.setMaxInactiveInterval(3600);

        return UsuarioResponse.desdeEntidad(usuario);
    }

    // GET: Recuperar sesion y entregar token CSRF
    @GetMapping
    public UsuarioResponse obtenerSesion(
            HttpServletRequest request,
            HttpServletResponse response) {

        HttpSession sesion = request.getSession(false);

        if (sesion == null) {
            throw new ResponseStatusException(
                    HttpStatus.UNAUTHORIZED,
                    "No existe una sesion activa");
        }

        Object id = sesion.getAttribute(USUARIO_ID);

        if (!(id instanceof Long)) {
            throw new ResponseStatusException(
                    HttpStatus.UNAUTHORIZED,
                    "Sesion invalida");
        }

        var usuario = usuarioService.buscarPorId((Long) id)
                .orElseThrow(() -> new ResponseStatusException(
                        HttpStatus.UNAUTHORIZED,
                        "Usuario no disponible"));

        String token = obtenerOCrearToken(sesion);

        // Angular podra leer este encabezado para
        // las operaciones protegidas.
        response.setHeader("X-CSRF-Token", token);
        response.setHeader("Cache-Control", "no-store");

        return UsuarioResponse.desdeEntidad(usuario);
    }

    // DELETE: Cerrar sesion con proteccion CSRF
    @DeleteMapping
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void cerrarSesion(
            HttpServletRequest request,
            @RequestHeader(value = "X-CSRF-Token", required = false) String tokenRecibido) {

        HttpSession sesion = request.getSession(false);

        if (sesion == null) {
            return;
        }

        String esperado = (String) sesion.getAttribute(CSRF_TOKEN);

        if (!tokenValido(esperado, tokenRecibido)) {
            throw new ResponseStatusException(
                    HttpStatus.FORBIDDEN,
                    "Token CSRF invalido");
        }

        sesion.invalidate();
    }

    private String obtenerOCrearToken(HttpSession sesion) {
        synchronized (sesion) {
            String token = (String) sesion.getAttribute(CSRF_TOKEN);

            if (token == null) {
                byte[] bytes = new byte[32];
                RANDOM.nextBytes(bytes);

                token = Base64.getUrlEncoder()
                        .withoutPadding()
                        .encodeToString(bytes);

                sesion.setAttribute(CSRF_TOKEN, token);
            }

            return token;
        }
    }

    private boolean tokenValido(
            String esperado,
            String recibido) {

        if (esperado == null || recibido == null) {
            return false;
        }

        return MessageDigest.isEqual(
                esperado.getBytes(StandardCharsets.UTF_8),
                recibido.getBytes(StandardCharsets.UTF_8));
    }
}
