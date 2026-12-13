
package cl.duoc.foro.usuarios.service;

import cl.duoc.foro.usuarios.model.Usuario;
import cl.duoc.foro.usuarios.repository.UsuarioRepository;
import cl.duoc.foro.usuarios.util.PasswordUtil;

import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.web.server.ResponseStatusException;

import java.nio.charset.StandardCharsets;
import java.security.MessageDigest;
import java.security.NoSuchAlgorithmException;
import java.security.SecureRandom;
import java.time.Duration;
import java.time.Instant;
import java.util.HashMap;
import java.util.Locale;
import java.util.Map;
import java.util.regex.Pattern;

@Service
public class RecuperacionPasswordService {

    private static final Logger LOG = LoggerFactory.getLogger(RecuperacionPasswordService.class);

    private static final Duration VIGENCIA = Duration.ofMinutes(10);

    private static final Duration ESPERA = Duration.ofSeconds(60);

    private static final int MAX_INTENTOS = 5;

    private static final Pattern PATRON_CLAVE = Pattern.compile(
            "^(?=.*[a-z])(?=.*[A-Z])(?=.*[0-9])" +
                    "(?=.*[^A-Za-z0-9]).{8,20}$");

    private final UsuarioRepository usuarioRepository;
    private final SecureRandom random = new SecureRandom();

    private final Map<String, Solicitud> solicitudes = new HashMap<>();

    @Value("${APP_RECUPERACION_DEMO:false}")
    private boolean modoDemo;

    public RecuperacionPasswordService(
            UsuarioRepository usuarioRepository) {
        this.usuarioRepository = usuarioRepository;
    }

    private static class Solicitud {
        final byte[] salt;
        final byte[] hash;
        final Instant vencimiento;
        final Instant proximaSolicitud;
        int intentos;

        Solicitud(
                byte[] salt,
                byte[] hash,
                Instant vencimiento,
                Instant proximaSolicitud) {

            this.salt = salt;
            this.hash = hash;
            this.vencimiento = vencimiento;
            this.proximaSolicitud = proximaSolicitud;
            this.intentos = 0;
        }
    }

    private void verificarModoDemo() {
        if (!modoDemo) {
            throw new ResponseStatusException(
                    HttpStatus.SERVICE_UNAVAILABLE,
                    "Recuperacion no configurada");
        }
    }

    private String normalizarCorreo(String correo) {
        if (correo == null || correo.isBlank()) {
            return null;
        }

        return correo.trim().toLowerCase(Locale.ROOT);
    }

    private byte[] generarHuella(String codigo, byte[] salt) {
        try {
            MessageDigest digest = MessageDigest.getInstance("SHA-256");

            digest.update(salt);

            return digest.digest(
                    codigo.getBytes(StandardCharsets.UTF_8));

        } catch (NoSuchAlgorithmException e) {
            throw new IllegalStateException(
                    "No se pudo generar la huella", e);
        }
    }

    private ResponseStatusException codigoInvalido() {
        return new ResponseStatusException(
                HttpStatus.BAD_REQUEST,
                "Codigo invalido o expirado");
    }

    public synchronized void solicitarRecuperacion(String correo) {
        verificarModoDemo();

        String email = normalizarCorreo(correo);

        if (email == null) {
            return;
        }

        // No revelar si existe o no la cuenta.
        if (usuarioRepository.findByCorreo(email).isEmpty()) {
            return;
        }

        Instant ahora = Instant.now();

        Solicitud anterior = solicitudes.get(email);

        // Evitar generar demasiados codigos seguidos.
        if (anterior != null &&
                ahora.isBefore(anterior.proximaSolicitud)) {
            return;
        }

        String codigo = String.format(
                Locale.ROOT,
                "%08d",
                random.nextInt(100_000_000));

        byte[] salt = new byte[16];
        random.nextBytes(salt);

        solicitudes.put(
                email,
                new Solicitud(
                        salt,
                        generarHuella(codigo, salt),
                        ahora.plus(VIGENCIA),
                        ahora.plus(ESPERA)));

        // Solo para demostracion en entorno local.
        // Nunca devolver este codigo al navegador.
        LOG.warn(
                "[DEMO LOCAL] Recuperacion para {} - codigo: {}",
                email,
                codigo);
    }

    public synchronized void restablecerClave(
            String correo,
            String codigo,
            String nuevaClave) {

        verificarModoDemo();

        String email = normalizarCorreo(correo);

        if (email == null ||
                codigo == null ||
                nuevaClave == null ||
                !PATRON_CLAVE.matcher(nuevaClave).matches()) {

            throw new ResponseStatusException(
                    HttpStatus.BAD_REQUEST,
                    "Datos de recuperacion invalidos");
        }

        Solicitud solicitud = solicitudes.get(email);

        if (solicitud == null) {
            throw codigoInvalido();
        }

        if (!Instant.now().isBefore(solicitud.vencimiento) ||
                solicitud.intentos >= MAX_INTENTOS) {

            solicitudes.remove(email);
            throw codigoInvalido();
        }

        solicitud.intentos++;

        byte[] huellaIngresada = generarHuella(codigo.trim(), solicitud.salt);

        if (!MessageDigest.isEqual(
                solicitud.hash, huellaIngresada)) {

            if (solicitud.intentos >= MAX_INTENTOS) {
                solicitudes.remove(email);
            }

            throw codigoInvalido();
        }

        Usuario usuario = usuarioRepository
                .findByCorreo(email)
                .orElseThrow(this::codigoInvalido);

        usuario.setPasswordHash(
                PasswordUtil.generarHash(nuevaClave));

        usuarioRepository.save(usuario);

        // El codigo no puede reutilizarse.
        solicitudes.remove(email);
    }
}
