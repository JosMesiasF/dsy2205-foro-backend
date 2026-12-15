package cl.duoc.foro.publicaciones.model;

import org.junit.jupiter.api.Test;
import static org.junit.jupiter.api.Assertions.*;

class ForoModelosTest {
    @Test void temaGuardaPropiedadesYFecha() {
        Tema t = new Tema();
        t.setId(3L); t.setUsuarioId(4L); t.setCategoriaId(5L);
        t.setTitulo("Titulo"); t.setContenido("Contenido");
        t.asignarFechaCreacion();
        var fecha = t.getFechaCreacion();
        t.asignarFechaCreacion();
        assertEquals(3L, t.getId()); assertEquals(4L, t.getUsuarioId());
        assertEquals(5L, t.getCategoriaId()); assertEquals("Titulo", t.getTitulo());
        assertEquals("Contenido", t.getContenido()); assertNotNull(fecha);
        assertEquals(fecha, t.getFechaCreacion());
    }
    @Test void comentarioGuardaPropiedadesYFecha() {
        Comentario c = new Comentario();
        c.setId(3L); c.setUsuarioId(4L); c.setTemaId(5L);
        c.setContenido("Texto"); c.asignarFechaCreacion();
        var fecha = c.getFechaCreacion(); c.asignarFechaCreacion();
        assertEquals(3L, c.getId()); assertEquals(4L, c.getUsuarioId());
        assertEquals(5L, c.getTemaId()); assertEquals("Texto", c.getContenido());
        assertNotNull(fecha); assertEquals(fecha, c.getFechaCreacion());
    }
    @Test void categoriaGuardaPropiedades() {
        Categoria c = new Categoria();
        c.setId(1L); c.setNombre("Software"); c.setDescripcion("Desarrollo");
        assertEquals(1L, c.getId()); assertEquals("Software", c.getNombre());
        assertEquals("Desarrollo", c.getDescripcion());
    }
}
