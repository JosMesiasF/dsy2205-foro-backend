#set( $symbol_pound = '#' )
#set( $symbol_dollar = '$' )
#set( $symbol_escape = '\' )

package ${package}.dto;

public record ActualizarUsuarioRequest(
    String nombre,
    String correo
) {}
