
package cl.duoc.foro.usuarios.controller;

import cl.duoc.foro.usuarios.service.RecuperacionPasswordService;

import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.Map;

@RestController
@RequestMapping("/api/usuarios/recuperacion")
public class RecuperacionPasswordController {

    private final RecuperacionPasswordService recuperacionService;

    public RecuperacionPasswordController(
            RecuperacionPasswordService recuperacionService) {
        this.recuperacionService = recuperacionService;
    }

    // Datos para solicitar un codigo de recuperacion
    public record SolicitarRequest(
            String correo) {
    }

    // Datos para cambiar la contrasena
    public record RestablecerRequest(
            String correo,
            String codigo,
            String nuevaClave) {
    }

    // POST /api/usuarios/recuperacion/solicitar
    @PostMapping("/solicitar")
    public ResponseEntity<Map<String, String>> solicitar(
            @RequestBody SolicitarRequest datos) {

        recuperacionService.solicitarRecuperacion(
                datos.correo());

        // No revelar si el correo existe en Oracle.
        return ResponseEntity.ok(
                Map.of(
                        "mensaje",
                        "Si la cuenta existe, se procesara " +
                                "la solicitud de recuperacion."));
    }

    // POST /api/usuarios/recuperacion/restablecer
    @PostMapping("/restablecer")
    public ResponseEntity<Void> restablecer(
            @RequestBody RestablecerRequest datos) {

        recuperacionService.restablecerClave(
                datos.correo(),
                datos.codigo(),
                datos.nuevaClave());

        return ResponseEntity.noContent().build();
    }
}
