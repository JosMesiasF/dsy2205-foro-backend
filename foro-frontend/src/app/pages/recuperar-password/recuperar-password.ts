
import { ChangeDetectorRef, Component, inject } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { Auth } from '../../services/auth';

@Component({
  selector: 'app-recuperar-password',
  imports: [FormsModule, RouterLink],
  templateUrl: './recuperar-password.html',
  styleUrl: './recuperar-password.css'
})
export class RecuperarPassword {

  private readonly auth = inject(Auth);
  private readonly cdr = inject(ChangeDetectorRef);

  correo = '';
  codigo = '';
  nuevaClave = '';
  confirmarClave = '';

  error = '';
  exito = '';

  // Control de la interfaz
  solicitudEnviada = false;
  procesando = false;

  // Temporal: compatibilidad con el HTML anterior.
  // Ya no contiene ni muestra codigos reales.
  codigoDemo = '';

  patronClave =
    '^(?=.*[a-z])(?=.*[A-Z])(?=.*[0-9])(?=.*[^A-Za-z0-9]).{8,20}$';

  // Solicitar codigo al microservicio Spring Boot
  async solicitar(): Promise<void> {

    if (this.procesando) return;

    this.error = '';
    this.exito = '';

    if (!this.correo.trim()) {
      this.error = 'Ingresa tu correo electrónico.';
      return;
    }

    this.procesando = true;

    try {
      const correcto =
        await this.auth.solicitarRecuperacionApi(this.correo);

      if (!correcto) {
        this.error =
          'No fue posible procesar la solicitud. Inténtalo nuevamente.';
        return;
      }

      // No revelar si el correo existe en Oracle.
      this.solicitudEnviada = true;

      this.codigo = '';
      this.nuevaClave = '';
      this.confirmarClave = '';

      this.exito =
        'Solicitud procesada. Si la cuenta existe, ' +
        'podrás ingresar el código de recuperación.';

    } finally {
      this.procesando = false;
      this.cdr.markForCheck();
    }
  }

  // Restablecer contrasena en Oracle
  async restablecer(): Promise<void> {

    if (this.procesando) return;

    this.error = '';
    this.exito = '';

    if (this.nuevaClave !== this.confirmarClave) {
      this.error = 'Las contraseñas no coinciden.';
      return;
    }

    if (!/^\d{8}$/.test(this.codigo.trim())) {
      this.error =
        'El código debe contener exactamente 8 dígitos.';
      return;
    }

    const patron = new RegExp(this.patronClave);

    if (!patron.test(this.nuevaClave)) {
      this.error =
        'La contraseña debe tener entre 8 y 20 caracteres, ' +
        'mayúscula, minúscula, número y símbolo.';
      return;
    }

    this.procesando = true;

    try {
      const correcto =
        await this.auth.restablecerClaveApi(
          this.correo,
          this.codigo,
          this.nuevaClave
        );

      if (!correcto) {
        this.error =
          'No se pudo restablecer la contraseña. ' +
          'Verifica el código o solicita uno nuevo.';
        return;
      }

      // Limpiar los datos sensibles
      this.codigo = '';
      this.nuevaClave = '';
      this.confirmarClave = '';

      this.solicitudEnviada = false;

      this.exito =
        'Contraseña actualizada correctamente. ' +
        'Ya puedes iniciar sesión.';

    } finally {
      this.procesando = false;
      this.cdr.markForCheck();
    }
  }
}
