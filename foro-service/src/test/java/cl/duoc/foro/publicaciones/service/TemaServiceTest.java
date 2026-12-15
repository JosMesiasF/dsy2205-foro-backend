package cl.duoc.foro.publicaciones.service;

import cl.duoc.foro.publicaciones.dto.ActualizarTemaRequest;
import cl.duoc.foro.publicaciones.dto.CrearTemaRequest;
import cl.duoc.foro.publicaciones.model.Tema;
import cl.duoc.foro.publicaciones.repository.CategoriaRepository;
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

class TemaServiceTest {
    private TemaRepository temas;
    private CategoriaRepository categorias;
    private UsuarioAutenticacionService autenticacion;
    private TemaService servicio;
    private static final String AUTH = "Basic demo";

    @BeforeEach
    void preparar() {
        temas = mock(TemaRepository.class);
        categorias = mock(CategoriaRepository.class);
        autenticacion = mock(UsuarioAutenticacionService.class);
        servicio = new TemaService(temas, categorias, autenticacion);
        when(autenticacion.obtenerUsuarioId(AUTH)).thenReturn(7L);
    }

    private Tema tema(long autor) {
        Tema t = new Tema();
        t.setId(5L); t.setUsuarioId(autor); t.setCategoriaId(1L);
        t.setTitulo("Original"); t.setContenido("Contenido original");
        return t;
    }

    private void error(HttpStatus esperado, Runnable accion) {
        ResponseStatusException e = assertThrows(ResponseStatusException.class, accion::run);
        assertEquals(esperado, e.getStatusCode());
    }

    @Test void listarTodosSinFiltros() {
        when(temas.findAll()).thenReturn(List.of(tema(7)));
        assertEquals(1, servicio.listarTemas(null, null).size());
        verify(temas).findAll();
    }
    @Test void listarTodosConBusquedaEnBlanco() {
        servicio.listarTemas("  ", null); verify(temas).findAll();
    }
    @Test void buscarPorTituloRecortaEspacios() {
        servicio.listarTemas(" Java ", null);
        verify(temas).findByTituloContainingIgnoreCase("Java");
    }
    @Test void buscarPorCategoria() {
        servicio.listarTemas(null, 2L); verify(temas).findByCategoriaId(2L);
    }
    @Test void buscarPorCategoriaYTitulo() {
        servicio.listarTemas(" Spring ", 2L);
        verify(temas).findByCategoriaIdAndTituloContainingIgnoreCase(2L, "Spring");
    }
    @Test void buscarPorIdExistente() {
        when(temas.findById(5L)).thenReturn(Optional.of(tema(7)));
        assertTrue(servicio.buscarPorId(5L).isPresent());
    }
    @Test void buscarPorIdInexistente() {
        assertTrue(servicio.buscarPorId(99L).isEmpty());
    }
    @Test void crearTemaValidoNormalizaContenido() {
        when(categorias.existsById(1L)).thenReturn(true);
        when(temas.save(any(Tema.class))).thenAnswer(i -> i.getArgument(0));
        Tema t = servicio.crearTema(new CrearTemaRequest(" Hola ", " Texto ", 1L), AUTH);
        assertEquals("Hola", t.getTitulo()); assertEquals("Texto", t.getContenido());
        assertEquals(7L, t.getUsuarioId()); assertEquals(1L, t.getCategoriaId());
        verify(temas).save(any(Tema.class));
    }
    @Test void crearTemaPermiteLimitesValidos() {
        when(categorias.existsById(1L)).thenReturn(true);
        when(temas.save(any(Tema.class))).thenAnswer(i -> i.getArgument(0));
        assertNotNull(servicio.crearTema(new CrearTemaRequest("a".repeat(200), "b".repeat(2000), 1L), AUTH));
    }
    @Test void crearTemaRechazaDatosNulos() {
        error(HttpStatus.BAD_REQUEST, () -> servicio.crearTema(null, AUTH));
    }
    @Test void crearTemaRechazaTituloNulo() {
        error(HttpStatus.BAD_REQUEST, () -> servicio.crearTema(new CrearTemaRequest(null, "ok", 1L), AUTH));
    }
    @Test void crearTemaRechazaTituloVacio() {
        error(HttpStatus.BAD_REQUEST, () -> servicio.crearTema(new CrearTemaRequest(" ", "ok", 1L), AUTH));
    }
    @Test void crearTemaRechazaTituloLargo() {
        error(HttpStatus.BAD_REQUEST, () -> servicio.crearTema(new CrearTemaRequest("x".repeat(201), "ok", 1L), AUTH));
    }
    @Test void crearTemaRechazaContenidoNulo() {
        error(HttpStatus.BAD_REQUEST, () -> servicio.crearTema(new CrearTemaRequest("Titulo", null, 1L), AUTH));
    }
    @Test void crearTemaRechazaContenidoVacio() {
        error(HttpStatus.BAD_REQUEST, () -> servicio.crearTema(new CrearTemaRequest("Titulo", " ", 1L), AUTH));
    }
    @Test void crearTemaRechazaContenidoLargo() {
        error(HttpStatus.BAD_REQUEST, () -> servicio.crearTema(new CrearTemaRequest("Titulo", "x".repeat(2001), 1L), AUTH));
    }
    @Test void crearTemaRechazaCategoriaNula() {
        error(HttpStatus.BAD_REQUEST, () -> servicio.crearTema(new CrearTemaRequest("Titulo", "Contenido", null), AUTH));
    }
    @Test void crearTemaRechazaCategoriaInexistente() {
        error(HttpStatus.BAD_REQUEST, () -> servicio.crearTema(new CrearTemaRequest("Titulo", "Contenido", 44L), AUTH));
    }
    @Test void actualizarTemaInexistente() {
        error(HttpStatus.NOT_FOUND, () -> servicio.actualizarTema(5L, new ActualizarTemaRequest("Nuevo", "Texto", 1L), AUTH));
    }
    @Test void actualizarTemaDeOtroUsuario() {
        when(temas.findById(5L)).thenReturn(Optional.of(tema(22)));
        error(HttpStatus.FORBIDDEN, () -> servicio.actualizarTema(5L, new ActualizarTemaRequest("Nuevo", "Texto", 1L), AUTH));
        verify(temas, never()).save(any());
    }
    @Test void actualizarTemaValido() {
        when(temas.findById(5L)).thenReturn(Optional.of(tema(7)));
        when(categorias.existsById(2L)).thenReturn(true);
        when(temas.save(any(Tema.class))).thenAnswer(i -> i.getArgument(0));
        Tema t = servicio.actualizarTema(5L, new ActualizarTemaRequest(" Nuevo ", " Nuevo texto ", 2L), AUTH);
        assertEquals("Nuevo", t.getTitulo()); assertEquals("Nuevo texto", t.getContenido());
        assertEquals(2L, t.getCategoriaId());
    }
    private void actualizarInvalido(ActualizarTemaRequest datos) {
        when(temas.findById(5L)).thenReturn(Optional.of(tema(7)));
        error(HttpStatus.BAD_REQUEST, () -> servicio.actualizarTema(5L, datos, AUTH));
    }
    @Test void actualizarTemaRechazaDtoNulo() { actualizarInvalido(null); }
    @Test void actualizarTemaRechazaTituloNulo() { actualizarInvalido(new ActualizarTemaRequest(null, "texto", 1L)); }
    @Test void actualizarTemaRechazaTituloVacio() { actualizarInvalido(new ActualizarTemaRequest("  ", "texto", 1L)); }
    @Test void actualizarTemaRechazaTituloLargo() { actualizarInvalido(new ActualizarTemaRequest("x".repeat(201), "texto", 1L)); }
    @Test void actualizarTemaRechazaContenidoNulo() { actualizarInvalido(new ActualizarTemaRequest("Titulo", null, 1L)); }
    @Test void actualizarTemaRechazaContenidoVacio() { actualizarInvalido(new ActualizarTemaRequest("Titulo", "  ", 1L)); }
    @Test void actualizarTemaRechazaContenidoLargo() { actualizarInvalido(new ActualizarTemaRequest("Titulo", "x".repeat(2001), 1L)); }
    @Test void actualizarTemaRechazaCategoriaNula() { actualizarInvalido(new ActualizarTemaRequest("Titulo", "texto", null)); }
    @Test void actualizarTemaRechazaCategoriaInexistente() { actualizarInvalido(new ActualizarTemaRequest("Titulo", "texto", 8L)); }
}
