package cl.duoc.foro.moderacion.controller;

import cl.duoc.foro.moderacion.service.ModeracionService;
import org.springframework.http.HttpHeaders;
import org.springframework.http.HttpStatus;
import org.springframework.web.bind.annotation.*;

@RestController
@RequestMapping("/api/moderacion")
public class ModeracionController {

    private final ModeracionService moderacionService;

    public ModeracionController(ModeracionService moderacionService) {
        this.moderacionService = moderacionService;
    }

    @DeleteMapping("/temas/{id}")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void eliminarTema(
            @PathVariable Long id,
            @RequestHeader(
                    value = HttpHeaders.AUTHORIZATION,
                    required = false) String authorization) {

        moderacionService.eliminarTema(id, authorization);
    }

    @DeleteMapping("/comentarios/{id}")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void eliminarComentario(
            @PathVariable Long id,
            @RequestHeader(
                    value = HttpHeaders.AUTHORIZATION,
                    required = false) String authorization) {

        moderacionService.eliminarComentario(id, authorization);
    }
}