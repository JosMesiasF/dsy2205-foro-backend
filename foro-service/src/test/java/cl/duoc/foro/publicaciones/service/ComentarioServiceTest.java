package cl.duoc.foro.publicaciones.service;

import cl.duoc.foro.publicaciones.dto.ActualizarComentarioRequest;
import cl.duoc.foro.publicaciones.dto.CrearComentarioRequest;
import cl.duoc.foro.publicaciones.model.Comentario;
import cl.duoc.foro.publicaciones.repository.ComentarioRepository;
import cl.duoc.foro.publicaciones.repository.TemaRepository;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.http.HttpStatus;
import org.springframework.web.server.ResponseStatusException;
import java.util.List;
import java.util.Optional;
import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.ArgumentMatchers.*;
import static org.mockito.Mockito.*;

class ComentarioServiceTest {
    private ComentarioRepository comentarios;
    private TemaRepository temas;
    private UsuarioAutenticacionService autenticacion;
    private ComentarioService servicio;
    private static final String AUTH = "Basic demo";
    @BeforeEach void preparar() {
        comentarios = mock(ComentarioRepository.class);
        temas = mock(TemaRepository.class);
        autenticacion = mock(UsuarioAutenticacionService.class);
        servicio = new ComentarioService(comentarios, temas, autenticacion);
        when(autenticacion.obtenerUsuarioId(AUTH)).thenReturn(7L);
    }
    private Comentario comentario(long autor) {
        Comentario c = new Comentario();
        c.setId(3L); c.setTemaId(5L); c.setUsuarioId(autor); c.setContenido("Original");
        return c;
    }
    private void error(HttpStatus estado, Runnable accion) {
        assertEquals(estado, assertThrows(ResponseStatusException.class, accion::run).getStatusCode());
    }
    @Test void listarTodos() {
        when(comentarios.findAll()).thenReturn(List.of(comentario(7)));
        assertEquals(1, servicio.listarComentarios(null).size());
    }
    @Test void listarPorTema() {
        servicio.listarComentarios(5L); verify(comentarios).findByTemaId(5L);
    }
    @Test void buscarComentarioExistente() {
        when(comentarios.findById(3L)).thenReturn(Optional.of(comentario(7)));
        assertTrue(servicio.buscarPorId(3L).isPresent());
    }
    @Test void buscarComentarioInexistente() { assertTrue(servicio.buscarPorId(80L).isEmpty()); }
    @Test void crearComentarioValido() {
        when(temas.existsById(5L)).thenReturn(true);
        when(comentarios.save(any(Comentario.class))).thenAnswer(i -> i.getArgument(0));
        Comentario c = servicio.crearComentario(new CrearComentarioRequest(" Hola ", 5L), AUTH);
        assertEquals("Hola", c.getContenido()); assertEquals(5L, c.getTemaId());
        assertEquals(7L, c.getUsuarioId());
    }
    @Test void crearComentarioPermiteLimite() {
        when(temas.existsById(5L)).thenReturn(true);
        when(comentarios.save(any(Comentario.class))).thenAnswer(i -> i.getArgument(0));
        assertNotNull(servicio.crearComentario(new CrearComentarioRequest("a".repeat(2000), 5L), AUTH));
    }
    @Test void crearComentarioRechazaDtoNulo() { error(HttpStatus.BAD_REQUEST, () -> servicio.crearComentario(null, AUTH)); }
    @Test void crearComentarioRechazaContenidoNulo() { error(HttpStatus.BAD_REQUEST, () -> servicio.crearComentario(new CrearComentarioRequest(null, 5L), AUTH)); }
    @Test void crearComentarioRechazaContenidoBlanco() { error(HttpStatus.BAD_REQUEST, () -> servicio.crearComentario(new CrearComentarioRequest(" ", 5L), AUTH)); }
    @Test void crearComentarioRechazaContenidoLargo() { error(HttpStatus.BAD_REQUEST, () -> servicio.crearComentario(new CrearComentarioRequest("x".repeat(2001), 5L), AUTH)); }
    @Test void crearComentarioRechazaTemaNulo() { error(HttpStatus.BAD_REQUEST, () -> servicio.crearComentario(new CrearComentarioRequest("Texto", null), AUTH)); }
    @Test void crearComentarioRechazaTemaInexistente() { error(HttpStatus.BAD_REQUEST, () -> servicio.crearComentario(new CrearComentarioRequest("Texto", 99L), AUTH)); }
    @Test void actualizarComentarioInexistente() {
        error(HttpStatus.NOT_FOUND, () -> servicio.actualizarComentario(3L, new ActualizarComentarioRequest("Nuevo"), AUTH));
    }
    @Test void actualizarComentarioDeOtroUsuario() {
        when(comentarios.findById(3L)).thenReturn(Optional.of(comentario(99)));
        error(HttpStatus.FORBIDDEN, () -> servicio.actualizarComentario(3L, new ActualizarComentarioRequest("Nuevo"), AUTH));
        verify(comentarios, never()).save(any());
    }
    @Test void actualizarComentarioValido() {
        when(comentarios.findById(3L)).thenReturn(Optional.of(comentario(7)));
        when(comentarios.save(any(Comentario.class))).thenAnswer(i -> i.getArgument(0));
        assertEquals("Nuevo", servicio.actualizarComentario(3L, new ActualizarComentarioRequest(" Nuevo "), AUTH).getContenido());
    }
    private void actualizarInvalido(ActualizarComentarioRequest dto) {
        when(comentarios.findById(3L)).thenReturn(Optional.of(comentario(7)));
        error(HttpStatus.BAD_REQUEST, () -> servicio.actualizarComentario(3L, dto, AUTH));
    }
    @Test void actualizarComentarioRechazaDtoNulo() { actualizarInvalido(null); }
    @Test void actualizarComentarioRechazaContenidoNulo() { actualizarInvalido(new ActualizarComentarioRequest(null)); }
    @Test void actualizarComentarioRechazaContenidoBlanco() { actualizarInvalido(new ActualizarComentarioRequest(" ")); }
    @Test void actualizarComentarioRechazaContenidoLargo() { actualizarInvalido(new ActualizarComentarioRequest("x".repeat(2001))); }
}
