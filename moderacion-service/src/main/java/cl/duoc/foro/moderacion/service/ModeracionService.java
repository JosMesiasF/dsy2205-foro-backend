package cl.duoc.foro.moderacion.service;

import org.springframework.beans.factory.annotation.Value;
import org.springframework.http.HttpHeaders;
import org.springframework.http.HttpStatus;
import org.springframework.http.MediaType;
import org.springframework.stereotype.Service;
import org.springframework.web.client.RestClient;
import org.springframework.web.client.RestClientException;
import org.springframework.web.client.RestClientResponseException;
import org.springframework.web.server.ResponseStatusException;

import java.nio.charset.StandardCharsets;
import java.util.Base64;
import java.util.Map;

@Service
public class ModeracionService {

    private final RestClient usuariosClient;
    private final RestClient foroClient;

    public record UsuarioRemoto(
            Long id,
            String nombre,
            String correo,
            String rol
    ) {}

    public ModeracionService(
            @Value("${nexo.usuarios-service-url}") String usuariosUrl,
            @Value("${nexo.foro-service-url}") String foroUrl) {

        this.usuariosClient = RestClient.builder()
                .baseUrl(usuariosUrl)
                .build();

        this.foroClient = RestClient.builder()
                .baseUrl(foroUrl)
                .build();
    }

    public void eliminarTema(Long id, String authorization) {
        validarAdministrador(authorization);
        eliminarContenido("/api/temas/{id}", id, authorization);
    }

    public void eliminarComentario(Long id, String authorization) {
        validarAdministrador(authorization);
        eliminarContenido("/api/comentarios/{id}", id, authorization);
    }

    private void validarAdministrador(String authorization) {

        if (authorization == null ||
                !authorization.startsWith("Basic ")) {
            throw new ResponseStatusException(
                    HttpStatus.UNAUTHORIZED,
                    "Debe iniciar sesion");
        }

        String credenciales;

        try {
            credenciales = new String(
                    Base64.getDecoder().decode(
                            authorization.substring(6).trim()),
                    StandardCharsets.UTF_8
            );
        } catch (IllegalArgumentException e) {
            throw new ResponseStatusException(
                    HttpStatus.UNAUTHORIZED,
                    "Credenciales invalidas");
        }

        String[] partes = credenciales.split(":", 2);

        if (partes.length != 2 ||
                partes[0].isBlank() ||
                partes[1].isBlank()) {
            throw new ResponseStatusException(
                    HttpStatus.UNAUTHORIZED,
                    "Credenciales incompletas");
        }

        UsuarioRemoto usuario;

        try {
            usuario = usuariosClient.post()
                    .uri("/api/usuarios/login")
                    .contentType(MediaType.APPLICATION_JSON)
                    .body(Map.of(
                            "correo", partes[0],
                            "contrasena", partes[1]))
                    .retrieve()
                    .body(UsuarioRemoto.class);

        } catch (RestClientResponseException e) {
            if (e.getStatusCode().is4xxClientError()) {
                throw new ResponseStatusException(
                        HttpStatus.UNAUTHORIZED,
                        "Credenciales incorrectas");
            }

            throw new ResponseStatusException(
                    HttpStatus.BAD_GATEWAY,
                    "Error en usuarios-service");

        } catch (RestClientException e) {
            throw new ResponseStatusException(
                    HttpStatus.BAD_GATEWAY,
                    "usuarios-service no disponible");
        }

        if (usuario == null || usuario.id() == null) {
            throw new ResponseStatusException(
                    HttpStatus.UNAUTHORIZED,
                    "Usuario no encontrado");
        }

        if (!"ADMIN".equalsIgnoreCase(usuario.rol())) {
            throw new ResponseStatusException(
                    HttpStatus.FORBIDDEN,
                    "Solo ADMIN puede moderar");
        }
    }

    private void eliminarContenido(
            String endpoint,
            Long id,
            String authorization) {

        try {
            foroClient.delete()
                    .uri(endpoint, id)
                    .header(HttpHeaders.AUTHORIZATION, authorization)
                    .retrieve()
                    .toBodilessEntity();

        } catch (RestClientResponseException e) {
            throw new ResponseStatusException(
                    e.getStatusCode(),
                    "foro-service rechazo la operacion");

        } catch (RestClientException e) {
            throw new ResponseStatusException(
                    HttpStatus.BAD_GATEWAY,
                    "foro-service no disponible");
        }
    }
}