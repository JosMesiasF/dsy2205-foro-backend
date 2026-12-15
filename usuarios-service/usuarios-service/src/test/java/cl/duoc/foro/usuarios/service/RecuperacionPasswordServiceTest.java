package cl.duoc.foro.usuarios.service;

import ch.qos.logback.classic.Logger;
import ch.qos.logback.classic.spi.ILoggingEvent;
import ch.qos.logback.core.read.ListAppender;
import cl.duoc.foro.usuarios.model.Usuario;
import cl.duoc.foro.usuarios.repository.UsuarioRepository;
import cl.duoc.foro.usuarios.util.PasswordUtil;
import org.junit.jupiter.api.AfterEach;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.slf4j.LoggerFactory;
import org.springframework.http.HttpStatus;
import org.springframework.test.util.ReflectionTestUtils;
import org.springframework.web.server.ResponseStatusException;

import java.util.Optional;
import java.util.regex.Matcher;
import java.util.regex.Pattern;

import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.Mockito.*;

class RecuperacionPasswordServiceTest {
    private UsuarioRepository repo;
    private RecuperacionPasswordService servicio;
    private Usuario usuario;
    private Logger logger;
    private ListAppender<ILoggingEvent> appender;
    private static final String CORREO = "demo@example.com";

    @BeforeEach
    void preparar() {
        repo = mock(UsuarioRepository.class);
        servicio = new RecuperacionPasswordService(repo);
        ReflectionTestUtils.setField(servicio, "modoDemo", true);
        usuario = new Usuario();
        usuario.setId(5L);
        usuario.setNombre("Demo");
        usuario.setCorreo(CORREO);
        usuario.setPasswordHash(PasswordUtil.generarHash("ClaveActual2026!"));
        usuario.setRol("USER");
        when(repo.findByCorreo(CORREO)).thenReturn(Optional.of(usuario));
        logger = (Logger) LoggerFactory.getLogger(RecuperacionPasswordService.class);
        appender = new ListAppender<>();
        appender.start();
        logger.addAppender(appender);
    }

    @AfterEach
    void limpiar() {
        logger.detachAppender(appender);
        appender.stop();
    }

    private String solicitarYLeerCodigo() {
        servicio.solicitarRecuperacion(CORREO);
        for (ILoggingEvent evento : appender.list) {
            Matcher matcher = Pattern.compile("codigo: (\\d{8})").matcher(evento.getFormattedMessage());
            if (matcher.find()) {
                return matcher.group(1);
            }
        }
        fail("No se capturo el codigo de demostracion en el logger");
        return null;
    }

    @Test
    void sinModoDemoNoPermiteSolicitar() {
        ReflectionTestUtils.setField(servicio, "modoDemo", false);
        var ex = assertThrows(ResponseStatusException.class,
                () -> servicio.solicitarRecuperacion(CORREO));
        assertEquals(HttpStatus.SERVICE_UNAVAILABLE, ex.getStatusCode());
    }

    @Test
    void sinModoDemoNoPermiteRestablecer() {
        ReflectionTestUtils.setField(servicio, "modoDemo", false);
        var ex = assertThrows(ResponseStatusException.class,
                () -> servicio.restablecerClave(CORREO, "12345678", "NuevaClave2026!"));
        assertEquals(HttpStatus.SERVICE_UNAVAILABLE, ex.getStatusCode());
    }

    @Test
    void correoNuloNoGeneraCodigo() {
        servicio.solicitarRecuperacion(null);
        verifyNoInteractions(repo);
        assertTrue(appender.list.isEmpty());
    }

    @Test
    void correoVacioNoGeneraCodigo() {
        servicio.solicitarRecuperacion("   ");
        verifyNoInteractions(repo);
        assertTrue(appender.list.isEmpty());
    }

    @Test
    void correoInexistenteNoRevelaCuenta() {
        servicio.solicitarRecuperacion("inexistente@example.com");
        assertTrue(appender.list.isEmpty());
    }

    @Test
    void generaCodigoDeOchoDigitos() {
        assertTrue(solicitarYLeerCodigo().matches("\\d{8}"));
    }

    @Test
    void normalizaCorreoAlSolicitar() {
        servicio.solicitarRecuperacion("  DEMO@EXAMPLE.COM  ");
        verify(repo).findByCorreo(CORREO);
        assertFalse(appender.list.isEmpty());
    }

    @Test
    void impideSolicitarDosVecesDentroDeUnMinuto() {
        servicio.solicitarRecuperacion(CORREO);
        servicio.solicitarRecuperacion(CORREO);
        assertEquals(1, appender.list.stream()
                .filter(e -> e.getFormattedMessage().contains("[DEMO LOCAL]")).count());
    }

    @Test
    void noPermiteRestablecerSinSolicitud() {
        var ex = assertThrows(ResponseStatusException.class,
                () -> servicio.restablecerClave(CORREO, "12345678", "NuevaClave2026!"));
        assertEquals(HttpStatus.BAD_REQUEST, ex.getStatusCode());
    }

    @Test
    void rechazaCorreoNuloAlRestablecer() {
        assertThrows(ResponseStatusException.class,
                () -> servicio.restablecerClave(null, "12345678", "NuevaClave2026!"));
    }

    @Test
    void rechazaCodigoNuloAlRestablecer() {
        assertThrows(ResponseStatusException.class,
                () -> servicio.restablecerClave(CORREO, null, "NuevaClave2026!"));
    }

    @Test
    void rechazaClaveNula() {
        assertThrows(ResponseStatusException.class,
                () -> servicio.restablecerClave(CORREO, "12345678", null));
    }

    @Test
    void rechazaClaveSinMayuscula() {
        assertThrows(ResponseStatusException.class,
                () -> servicio.restablecerClave(CORREO, "12345678", "nuevaclave2026!"));
    }

    @Test
    void rechazaClaveSinNumero() {
        assertThrows(ResponseStatusException.class,
                () -> servicio.restablecerClave(CORREO, "12345678", "NuevaClaveSinNumero!"));
    }

    @Test
    void rechazaClaveSinEspecial() {
        assertThrows(ResponseStatusException.class,
                () -> servicio.restablecerClave(CORREO, "12345678", "NuevaClave2026"));
    }

    @Test
    void rechazaClaveMuyLarga() {
        assertThrows(ResponseStatusException.class,
                () -> servicio.restablecerClave(CORREO, "12345678", "NuevaClaveConMasDeVeinte2026!"));
    }

    @Test
    void rechazaCodigoIncorrecto() {
        String valido = solicitarYLeerCodigo();
        String incorrecto = valido.equals("00000000") ? "11111111" : "00000000";
        var ex = assertThrows(ResponseStatusException.class,
                () -> servicio.restablecerClave(CORREO, incorrecto, "NuevaClave2026!"));
        assertEquals(HttpStatus.BAD_REQUEST, ex.getStatusCode());
    }

    @Test
    void bloqueaDespuesDeCincoCodigosIncorrectos() {
        String valido = solicitarYLeerCodigo();
        String incorrecto = valido.equals("00000000") ? "11111111" : "00000000";
        for (int i = 0; i < 5; i++) {
            assertThrows(ResponseStatusException.class,
                    () -> servicio.restablecerClave(CORREO, incorrecto, "NuevaClave2026!"));
        }
        assertThrows(ResponseStatusException.class,
                () -> servicio.restablecerClave(CORREO, valido, "NuevaClave2026!"));
        verify(repo, never()).save(any(Usuario.class));
    }

    @Test
    void codigoCorrectoActualizaClave() {
        String codigo = solicitarYLeerCodigo();
        servicio.restablecerClave(" DEMO@EXAMPLE.COM ", codigo, "NuevaClave2026!");
        verify(repo).save(usuario);
        assertTrue(PasswordUtil.verificarContrasena("NuevaClave2026!", usuario.getPasswordHash()));
    }

    @Test
    void codigoYaUtilizadoNoPuedeReutilizarse() {
        String codigo = solicitarYLeerCodigo();
        servicio.restablecerClave(CORREO, codigo, "NuevaClave2026!");
        assertThrows(ResponseStatusException.class,
                () -> servicio.restablecerClave(CORREO, codigo, "OtraClave2026!"));
    }

    @Test
    void usuarioEliminadoAntesDeRestablecerRechazaCodigo() {
        String codigo = solicitarYLeerCodigo();
        when(repo.findByCorreo(CORREO)).thenReturn(Optional.empty());
        assertThrows(ResponseStatusException.class,
                () -> servicio.restablecerClave(CORREO, codigo, "NuevaClave2026!"));
    }
}
