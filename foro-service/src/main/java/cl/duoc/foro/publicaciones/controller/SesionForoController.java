
package cl.duoc.foro.publicaciones.controller;

import cl.duoc.foro.publicaciones.service.UsuarioAutenticacionService;
import cl.duoc.foro.publicaciones.service.UsuarioAutenticacionService.UsuarioRemoto;

import org.springframework.web.bind.annotation.CookieValue;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api/sesion-foro")
public class SesionForoController {

    private final UsuarioAutenticacionService autenticacionService;

    public SesionForoController(
            UsuarioAutenticacionService autenticacionService) {
        this.autenticacionService = autenticacionService;
    }

    @GetMapping
    public UsuarioRemoto validarSesion(
            @CookieValue(value = "JSESSIONID", required = false) String sessionId) {

        return autenticacionService
                .obtenerUsuarioDesdeSesion(sessionId);
    }
}
