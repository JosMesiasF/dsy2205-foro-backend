package cl.duoc.foro.publicaciones.service;

import cl.duoc.foro.publicaciones.model.Categoria;
import cl.duoc.foro.publicaciones.repository.CategoriaRepository;
import org.junit.jupiter.api.Test;
import java.util.List;
import java.util.Optional;
import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.Mockito.*;

class CategoriaServiceTest {
    @Test void listarCategorias() {
        CategoriaRepository repo = mock(CategoriaRepository.class);
        CategoriaService servicio = new CategoriaService(repo);
        when(repo.findAll()).thenReturn(List.of(new Categoria()));
        assertEquals(1, servicio.listarCategorias().size());
    }
    @Test void buscarCategoriaExistente() {
        CategoriaRepository repo = mock(CategoriaRepository.class);
        CategoriaService servicio = new CategoriaService(repo);
        when(repo.findById(1L)).thenReturn(Optional.of(new Categoria()));
        assertTrue(servicio.buscarPorId(1L).isPresent());
    }
    @Test void buscarCategoriaInexistente() {
        CategoriaRepository repo = mock(CategoriaRepository.class);
        assertTrue(new CategoriaService(repo).buscarPorId(2L).isEmpty());
    }
}
