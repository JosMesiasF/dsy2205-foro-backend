#set( $symbol_pound = '#' )
#set( $symbol_dollar = '$' )
#set( $symbol_escape = '\' )

package ${package}.dto;

import ${package}.model.Usuario;

public record UsuarioResponse(
    Long id,
    String nombre,
    String correo,
    String rol
) {
    public static UsuarioResponse desdeEntidad(Usuario usuario) {
        return new UsuarioResponse(
            usuario.getId(),
            usuario.getNombre(),
            usuario.getCorreo(),
            usuario.getRol()
        );
    }
}
