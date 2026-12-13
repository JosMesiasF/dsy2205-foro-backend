
package cl.duoc.foro.publicaciones.service;

import org.springframework.http.HttpStatus;
import org.springframework.http.MediaType;
import org.springframework.stereotype.Service;
import org.springframework.web.client.HttpClientErrorException;
import org.springframework.web.client.RestClient;
import org.springframework.web.client.RestClientException;
import org.springframework.web.server.ResponseStatusException;

import java.nio.charset.StandardCharsets;
import java.util.Base64;
import java.util.Map;

@Service
public class UsuarioAutenticacionService {

        private final RestClient cliente = RestClient.create(
                        System.getenv().getOrDefault(
                                        "USUARIOS_SERVICE_URL",
                                        "http://localhost:8081"));

        public record UsuarioRemoto(
                        Long id,
                        String nombre,
                        String correo,
                        String rol) {
        }

        // Autenticacion Basic: conservada para el CRUD actual.
        public Long obtenerUsuarioId(String authorization) {
                return obtenerUsuarioAutenticado(authorization).id();
        }

        public UsuarioRemoto obtenerUsuarioAutenticado(
                        String authorization) {

                if (authorization == null
                                || !authorization.startsWith("Basic ")) {
                        throw new ResponseStatusException(
                                        HttpStatus.UNAUTHORIZED,
                                        "Debes iniciar sesion");
                }

                String credenciales;

                try {
                        credenciales = new String(
                                        Base64.getDecoder().decode(
                                                        authorization.substring(6).trim()),
                                        StandardCharsets.UTF_8);
                } catch (IllegalArgumentException e) {
                        throw new ResponseStatusException(
                                        HttpStatus.UNAUTHORIZED,
                                        "Autenticacion invalida");
                }

                String[] partes = credenciales.split(":", 2);

                if (partes.length != 2
                                || partes[0].isBlank()
                                || partes[1].isBlank()) {
                        throw new ResponseStatusException(
                                        HttpStatus.UNAUTHORIZED,
                                        "Credenciales incompletas");
                }

                try {
                        UsuarioRemoto usuario = cliente.post()
                                        .uri("/api/usuarios/login")
                                        .contentType(MediaType.APPLICATION_JSON)
                                        .body(Map.of(
                                                        "correo", partes[0],
                                                        "contrasena", partes[1]))
                                        .retrieve()
                                        .body(UsuarioRemoto.class);

                        if (usuario == null || usuario.id() == null) {
                                throw new ResponseStatusException(
                                                HttpStatus.SERVICE_UNAVAILABLE,
                                                "Respuesta invalida del servicio");
                        }

                        return usuario;

                } catch (HttpClientErrorException e) {
                        throw new ResponseStatusException(
                                        HttpStatus.UNAUTHORIZED,
                                        "Credenciales incorrectas");
                } catch (RestClientException e) {
                        throw new ResponseStatusException(
                                        HttpStatus.SERVICE_UNAVAILABLE,
                                        "Error de comunicacion con usuarios-service");
                }
        }

        // NUEVO: validar la cookie con usuarios-service.
        public UsuarioRemoto obtenerUsuarioDesdeSesion(
                        String sessionId) {

                if (sessionId == null
                                || !sessionId.matches("[A-Za-z0-9._-]{16,200}")) {
                        throw new ResponseStatusException(
                                        HttpStatus.UNAUTHORIZED,
                                        "Sesion no valida");
                }

                try {
                        // No confiamos en un ID suministrado por Angular.
                        // usuarios-service valida la sesion y devuelve
                        // la identidad real almacenada en Oracle.
                        UsuarioRemoto usuario = cliente.get()
                                        .uri("/api/usuarios/sesion")
                                        .header("Cookie", "JSESSIONID=" + sessionId)
                                        .retrieve()
                                        .body(UsuarioRemoto.class);

                        if (usuario == null || usuario.id() == null) {
                                throw new ResponseStatusException(
                                                HttpStatus.UNAUTHORIZED,
                                                "Sesion no disponible");
                        }

                        return usuario;

                } catch (HttpClientErrorException e) {
                        throw new ResponseStatusException(
                                        HttpStatus.UNAUTHORIZED,
                                        "Sesion expirada o invalida");

                } catch (RestClientException e) {
                        throw new ResponseStatusException(
                                        HttpStatus.SERVICE_UNAVAILABLE,
                                        "No se pudo validar la sesion");
                }
        }
}
