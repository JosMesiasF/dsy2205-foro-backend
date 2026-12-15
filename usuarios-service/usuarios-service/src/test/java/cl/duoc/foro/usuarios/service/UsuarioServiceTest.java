package cl.duoc.foro.usuarios.service;

import cl.duoc.foro.usuarios.dto.ActualizarUsuarioRequest;
import cl.duoc.foro.usuarios.dto.LoginRequest;
import cl.duoc.foro.usuarios.dto.RegistroUsuarioRequest;
import cl.duoc.foro.usuarios.model.Usuario;
import cl.duoc.foro.usuarios.repository.UsuarioRepository;
import cl.duoc.foro.usuarios.util.PasswordUtil;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.http.HttpStatus;
import org.springframework.web.server.ResponseStatusException;

import java.util.List;
import java.util.Optional;

import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.*;

/**
 * Pruebas unitarias de la logica de usuarios, sin conexion a Oracle.
 * El repositorio JPA se reemplaza por un mock de Mockito.
 */
class UsuarioServiceTest {

    private UsuarioRepository repositorio;
    private UsuarioService servicio;

    @BeforeEach
    void preparar() {
        repositorio = mock(UsuarioRepository.class);
        servicio = new UsuarioService(repositorio);
    }

    private Usuario usuarioExistente() {
        Usuario usuario = new Usuario();
        usuario.setId(1L);
        usuario.setNombre("Ana Prueba");
        usuario.setCorreo("ana@example.com");
        usuario.setRol("USER");
        return usuario;
    }

    private void verificarError(HttpStatus estado, org.junit.jupiter.api.function.Executable accion) {
        ResponseStatusException error = assertThrows(ResponseStatusException.class, accion);
        assertEquals(estado, error.getStatusCode());
    }

    @Test
    void listarUsuariosRetornaListaDelRepositorio() {
        Usuario usuario = usuarioExistente();
        when(repositorio.findAll()).thenReturn(List.of(usuario));
        assertEquals(List.of(usuario), servicio.listarUsuarios());
        verify(repositorio).findAll();
    }

    @Test
    void buscarPorIdRetornaUsuarioExistente() {
        Usuario usuario = usuarioExistente();
        when(repositorio.findById(1L)).thenReturn(Optional.of(usuario));
        assertEquals(Optional.of(usuario), servicio.buscarPorId(1L));
    }

    @Test
    void buscarPorIdRetornaVacioSiNoExiste() {
        when(repositorio.findById(9L)).thenReturn(Optional.empty());
        assertTrue(servicio.buscarPorId(9L).isEmpty());
    }

    @Test
    void buscarPorCorreoRetornaResultadoDelRepositorio() {
        Usuario usuario = usuarioExistente();
        when(repositorio.findByCorreo("ana@example.com")).thenReturn(Optional.of(usuario));
        assertEquals(Optional.of(usuario), servicio.buscarPorCorreo("ana@example.com"));
    }

    @Test
    void existeCorreoDevuelveVerdadero() {
        when(repositorio.existsByCorreo("ana@example.com")).thenReturn(true);
        assertTrue(servicio.existeCorreo("ana@example.com"));
    }

    @Test
    void existeCorreoDevuelveFalso() {
        assertFalse(servicio.existeCorreo("ausente@example.com"));
    }

    @Test
    void registrarUsuarioValidoNormalizaCorreoGeneraHashYAsignaRol() {
        when(repositorio.save(any(Usuario.class))).thenAnswer(invocacion -> invocacion.getArgument(0));
        Usuario usuario = servicio.registrarUsuario(
                new RegistroUsuarioRequest("  Ana Prueba  ", "  ANA@EXAMPLE.COM  ", "ClaveSegura123!"));

        assertEquals("Ana Prueba", usuario.getNombre());
        assertEquals("ana@example.com", usuario.getCorreo());
        assertEquals("USER", usuario.getRol());
        assertNotEquals("ClaveSegura123!", usuario.getPasswordHash());
        assertTrue(PasswordUtil.verificarContrasena("ClaveSegura123!", usuario.getPasswordHash()));
        verify(repositorio).existsByCorreo("ana@example.com");
        verify(repositorio).save(any(Usuario.class));
    }

    @Test
    void registrarRechazaNombreNulo() {
        verificarError(HttpStatus.BAD_REQUEST, () -> servicio.registrarUsuario(
                new RegistroUsuarioRequest(null, "ana@example.com", "ClaveSegura123!")));
        verifyNoInteractions(repositorio);
    }

    @Test
    void registrarRechazaNombreEnBlanco() {
        verificarError(HttpStatus.BAD_REQUEST, () -> servicio.registrarUsuario(
                new RegistroUsuarioRequest("   ", "ana@example.com", "ClaveSegura123!")));
    }

    @Test
    void registrarRechazaNombreExcesivamenteLargo() {
        verificarError(HttpStatus.BAD_REQUEST, () -> servicio.registrarUsuario(
                new RegistroUsuarioRequest("A".repeat(101), "ana@example.com", "ClaveSegura123!")));
    }

    @Test
    void registrarRechazaCorreoNulo() {
        verificarError(HttpStatus.BAD_REQUEST, () -> servicio.registrarUsuario(
                new RegistroUsuarioRequest("Ana", null, "ClaveSegura123!")));
    }

    @Test
    void registrarRechazaCorreoEnBlanco() {
        verificarError(HttpStatus.BAD_REQUEST, () -> servicio.registrarUsuario(
                new RegistroUsuarioRequest("Ana", "   ", "ClaveSegura123!")));
    }

    @Test
    void registrarRechazaCorreoExcesivamenteLargo() {
        verificarError(HttpStatus.BAD_REQUEST, () -> servicio.registrarUsuario(
                new RegistroUsuarioRequest("Ana", "a".repeat(151), "ClaveSegura123!")));
    }

    @Test
    void registrarRechazaContrasenaNula() {
        verificarError(HttpStatus.BAD_REQUEST, () -> servicio.registrarUsuario(
                new RegistroUsuarioRequest("Ana", "ana@example.com", null)));
    }

    @Test
    void registrarRechazaContrasenaCorta() {
        verificarError(HttpStatus.BAD_REQUEST, () -> servicio.registrarUsuario(
                new RegistroUsuarioRequest("Ana", "ana@example.com", "1234567")));
    }

    @Test
    void registrarRechazaCorreoDuplicadoNormalizado() {
        when(repositorio.existsByCorreo("ana@example.com")).thenReturn(true);
        verificarError(HttpStatus.CONFLICT, () -> servicio.registrarUsuario(
                new RegistroUsuarioRequest("Ana", " ANA@EXAMPLE.COM ", "ClaveSegura123!")));
        verify(repositorio, never()).save(any());
    }

    @Test
    void actualizarUsuarioValidoModificaNombreYCorreo() {
        Usuario usuario = usuarioExistente();
        when(repositorio.findById(1L)).thenReturn(Optional.of(usuario));
        when(repositorio.save(any(Usuario.class))).thenAnswer(invocacion -> invocacion.getArgument(0));

        Usuario actualizado = servicio.actualizarUsuario(1L,
                new ActualizarUsuarioRequest("  Ana Actualizada ", " NUEVO@EXAMPLE.COM "));

        assertEquals("Ana Actualizada", actualizado.getNombre());
        assertEquals("nuevo@example.com", actualizado.getCorreo());
        verify(repositorio).existsByCorreo("nuevo@example.com");
        verify(repositorio).save(usuario);
    }

    @Test
    void actualizarConMismoCorreoNoBuscaDuplicados() {
        Usuario usuario = usuarioExistente();
        when(repositorio.findById(1L)).thenReturn(Optional.of(usuario));
        when(repositorio.save(any(Usuario.class))).thenAnswer(invocacion -> invocacion.getArgument(0));

        Usuario actualizado = servicio.actualizarUsuario(1L,
                new ActualizarUsuarioRequest("Ana Editada", " ANA@EXAMPLE.COM "));

        assertEquals("Ana Editada", actualizado.getNombre());
        verify(repositorio, never()).existsByCorreo(any());
    }

    @Test
    void actualizarRechazaUsuarioInexistente() {
        when(repositorio.findById(9L)).thenReturn(Optional.empty());
        verificarError(HttpStatus.NOT_FOUND, () -> servicio.actualizarUsuario(9L,
                new ActualizarUsuarioRequest("Ana", "ana@example.com")));
    }

    @Test
    void actualizarRechazaSolicitudNula() {
        when(repositorio.findById(1L)).thenReturn(Optional.of(usuarioExistente()));
        verificarError(HttpStatus.BAD_REQUEST, () -> servicio.actualizarUsuario(1L, null));
    }

    @Test
    void actualizarRechazaNombreNulo() {
        when(repositorio.findById(1L)).thenReturn(Optional.of(usuarioExistente()));
        verificarError(HttpStatus.BAD_REQUEST, () -> servicio.actualizarUsuario(1L,
                new ActualizarUsuarioRequest(null, "ana@example.com")));
    }

    @Test
    void actualizarRechazaNombreEnBlanco() {
        when(repositorio.findById(1L)).thenReturn(Optional.of(usuarioExistente()));
        verificarError(HttpStatus.BAD_REQUEST, () -> servicio.actualizarUsuario(1L,
                new ActualizarUsuarioRequest("   ", "ana@example.com")));
    }

    @Test
    void actualizarRechazaNombreExcesivamenteLargo() {
        when(repositorio.findById(1L)).thenReturn(Optional.of(usuarioExistente()));
        verificarError(HttpStatus.BAD_REQUEST, () -> servicio.actualizarUsuario(1L,
                new ActualizarUsuarioRequest("A".repeat(101), "ana@example.com")));
    }

    @Test
    void actualizarRechazaCorreoNulo() {
        when(repositorio.findById(1L)).thenReturn(Optional.of(usuarioExistente()));
        verificarError(HttpStatus.BAD_REQUEST, () -> servicio.actualizarUsuario(1L,
                new ActualizarUsuarioRequest("Ana", null)));
    }

    @Test
    void actualizarRechazaCorreoEnBlanco() {
        when(repositorio.findById(1L)).thenReturn(Optional.of(usuarioExistente()));
        verificarError(HttpStatus.BAD_REQUEST, () -> servicio.actualizarUsuario(1L,
                new ActualizarUsuarioRequest("Ana", "  ")));
    }

    @Test
    void actualizarRechazaCorreoExcesivamenteLargo() {
        when(repositorio.findById(1L)).thenReturn(Optional.of(usuarioExistente()));
        verificarError(HttpStatus.BAD_REQUEST, () -> servicio.actualizarUsuario(1L,
                new ActualizarUsuarioRequest("Ana", "x".repeat(151))));
    }

    @Test
    void actualizarRechazaCorreoDuplicado() {
        when(repositorio.findById(1L)).thenReturn(Optional.of(usuarioExistente()));
        when(repositorio.existsByCorreo("otro@example.com")).thenReturn(true);
        verificarError(HttpStatus.CONFLICT, () -> servicio.actualizarUsuario(1L,
                new ActualizarUsuarioRequest("Ana", "OTRO@EXAMPLE.COM")));
        verify(repositorio, never()).save(any());
    }

    @Test
    void eliminarUsuarioExistenteLlamaAlRepositorio() {
        Usuario usuario = usuarioExistente();
        when(repositorio.findById(1L)).thenReturn(Optional.of(usuario));
        servicio.eliminarUsuario(1L);
        verify(repositorio).delete(usuario);
    }

    @Test
    void eliminarUsuarioInexistenteDevuelve404() {
        when(repositorio.findById(9L)).thenReturn(Optional.empty());
        verificarError(HttpStatus.NOT_FOUND, () -> servicio.eliminarUsuario(9L));
        verify(repositorio, never()).delete(any());
    }

    @Test
    void iniciarSesionCorrectaNormalizaCorreo() {
        Usuario usuario = usuarioExistente();
        usuario.setPasswordHash(PasswordUtil.generarHash("ClaveSegura123!"));
        when(repositorio.findByCorreo("ana@example.com")).thenReturn(Optional.of(usuario));

        Usuario autenticado = servicio.iniciarSesion(
                new LoginRequest(" ANA@EXAMPLE.COM ", "ClaveSegura123!"));

        assertSame(usuario, autenticado);
        verify(repositorio).findByCorreo("ana@example.com");
    }

    @Test
    void iniciarSesionRechazaSolicitudNula() {
        verificarError(HttpStatus.BAD_REQUEST, () -> servicio.iniciarSesion(null));
    }

    @Test
    void iniciarSesionRechazaCorreoNulo() {
        verificarError(HttpStatus.BAD_REQUEST, () -> servicio.iniciarSesion(
                new LoginRequest(null, "ClaveSegura123!")));
    }

    @Test
    void iniciarSesionRechazaCorreoEnBlanco() {
        verificarError(HttpStatus.BAD_REQUEST, () -> servicio.iniciarSesion(
                new LoginRequest("   ", "ClaveSegura123!")));
    }

    @Test
    void iniciarSesionRechazaContrasenaNula() {
        verificarError(HttpStatus.BAD_REQUEST, () -> servicio.iniciarSesion(
                new LoginRequest("ana@example.com", null)));
    }

    @Test
    void iniciarSesionRechazaContrasenaEnBlanco() {
        verificarError(HttpStatus.BAD_REQUEST, () -> servicio.iniciarSesion(
                new LoginRequest("ana@example.com", "   ")));
    }

    @Test
    void iniciarSesionRechazaCorreoNoRegistrado() {
        when(repositorio.findByCorreo("ausente@example.com")).thenReturn(Optional.empty());
        verificarError(HttpStatus.UNAUTHORIZED, () -> servicio.iniciarSesion(
                new LoginRequest("ausente@example.com", "ClaveSegura123!")));
    }

    @Test
    void iniciarSesionRechazaContrasenaIncorrecta() {
        Usuario usuario = usuarioExistente();
        usuario.setPasswordHash(PasswordUtil.generarHash("ClaveSegura123!"));
        when(repositorio.findByCorreo("ana@example.com")).thenReturn(Optional.of(usuario));
        verificarError(HttpStatus.UNAUTHORIZED, () -> servicio.iniciarSesion(
                new LoginRequest("ana@example.com", "ClaveIncorrecta123!")));
    }
}
