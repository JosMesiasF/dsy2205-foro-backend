#set( $symbol_pound = '#' )
#set( $symbol_dollar = '$' )
#set( $symbol_escape = '\' )
package ${package}.dto;

public record RegistroUsuarioRequest(
    String nombre,
    String correo,
    String contrasena
) {}