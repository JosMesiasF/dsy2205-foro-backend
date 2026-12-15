package cl.duoc.foro.publicaciones.controller;

import cl.duoc.foro.publicaciones.dto.*;
import cl.duoc.foro.publicaciones.model.*;
import cl.duoc.foro.publicaciones.service.*;
import org.junit.jupiter.api.Test;
import org.springframework.http.HttpStatus;
import java.util.List;
import java.util.Optional;
import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.Mockito.*;

class ForoControladoresTest {
    @Test void listarTemas() {
        TemaService s = mock(TemaService.class);
        when(s.listarTemas("java", 1L)).thenReturn(List.of(new Tema()));
        assertEquals(1, new TemaController(s).listarTemas("java", 1L).size());
    }
    @Test void obtenerTemaExistente() {
        TemaService s = mock(TemaService.class); Tema t = new Tema();
        when(s.buscarPorId(5L)).thenReturn(Optional.of(t));
        assertSame(t, new TemaController(s).obtenerTema(5L).getBody());
    }
    @Test void obtenerTemaNoEncontrado() {
        TemaService s = mock(TemaService.class);
        assertEquals(HttpStatus.NOT_FOUND, new TemaController(s).obtenerTema(5L).getStatusCode());
    }
    @Test void publicarTemaDevuelve201() {
        TemaService s = mock(TemaService.class); Tema t = new Tema();
        CrearTemaRequest dto = new CrearTemaRequest("Titulo", "Contenido", 1L);
        when(s.crearTema(dto, "auth")).thenReturn(t);
        var r = new TemaController(s).crearTema(dto, "auth");
        assertEquals(HttpStatus.CREATED, r.getStatusCode()); assertSame(t, r.getBody());
    }
    @Test void actualizarTemaDevuelve200() {
        TemaService s = mock(TemaService.class); Tema t = new Tema();
        ActualizarTemaRequest dto = new ActualizarTemaRequest("Titulo", "Contenido", 1L);
        when(s.actualizarTema(5L, dto, "auth")).thenReturn(t);
        assertSame(t, new TemaController(s).actualizarTema(5L, dto, "auth").getBody());
    }
    @Test void eliminarTemaDevuelve204() {
        TemaService s = mock(TemaService.class);
        assertEquals(HttpStatus.NO_CONTENT, new TemaController(s).eliminarTema(5L, "auth").getStatusCode());
        verify(s).eliminarTema(5L, "auth");
    }
    @Test void listarComentarios() {
        ComentarioService s = mock(ComentarioService.class);
        when(s.listarComentarios(5L)).thenReturn(List.of(new Comentario()));
        assertEquals(1, new ComentarioController(s).listarComentarios(5L).size());
    }
    @Test void obtenerComentarioExistente() {
        ComentarioService s = mock(ComentarioService.class); Comentario c = new Comentario();
        when(s.buscarPorId(3L)).thenReturn(Optional.of(c));
        assertSame(c, new ComentarioController(s).obtenerComentario(3L).getBody());
    }
    @Test void obtenerComentarioNoEncontrado() {
        ComentarioService s = mock(ComentarioService.class);
        assertEquals(HttpStatus.NOT_FOUND, new ComentarioController(s).obtenerComentario(3L).getStatusCode());
    }
    @Test void publicarComentarioDevuelve201() {
        ComentarioService s = mock(ComentarioService.class); Comentario c = new Comentario();
        CrearComentarioRequest dto = new CrearComentarioRequest("Texto", 5L);
        when(s.crearComentario(dto, "auth")).thenReturn(c);
        var r = new ComentarioController(s).crearComentario(dto, "auth");
        assertEquals(HttpStatus.CREATED, r.getStatusCode()); assertSame(c, r.getBody());
    }
    @Test void actualizarComentarioDevuelve200() {
        ComentarioService s = mock(ComentarioService.class); Comentario c = new Comentario();
        ActualizarComentarioRequest dto = new ActualizarComentarioRequest("Nuevo");
        when(s.actualizarComentario(3L, dto, "auth")).thenReturn(c);
        assertSame(c, new ComentarioController(s).actualizarComentario(3L, dto, "auth").getBody());
    }
    @Test void eliminarComentarioDevuelve204() {
        ComentarioService s = mock(ComentarioService.class);
        assertEquals(HttpStatus.NO_CONTENT, new ComentarioController(s).eliminarComentario(3L, "auth").getStatusCode());
        verify(s).eliminarComentario(3L, "auth");
    }
    @Test void listarCategorias() {
        CategoriaService s = mock(CategoriaService.class);
        when(s.listarCategorias()).thenReturn(List.of(new Categoria()));
        assertEquals(1, new CategoriaController(s).listarCategorias().size());
    }
    @Test void obtenerCategoriaExistente() {
        CategoriaService s = mock(CategoriaService.class); Categoria c = new Categoria();
        when(s.buscarPorId(1L)).thenReturn(Optional.of(c));
        assertSame(c, new CategoriaController(s).obtenerCategoria(1L).getBody());
    }
    @Test void obtenerCategoriaNoEncontrada() {
        CategoriaService s = mock(CategoriaService.class);
        assertEquals(HttpStatus.NOT_FOUND, new CategoriaController(s).obtenerCategoria(1L).getStatusCode());
    }
}
