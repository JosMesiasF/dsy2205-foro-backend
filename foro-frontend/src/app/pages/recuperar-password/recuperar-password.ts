
import { Component, inject } from '@angular/core';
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
  private auth = inject(Auth);

  correo = '';
  codigo = '';
  nuevaClave = '';
  confirmarClave = '';
  codigoDemo = '';
  error = '';
  exito = '';

  patronClave =
    '^(?=.*[a-z])(?=.*[A-Z])(?=.*[0-9])(?=.*[^A-Za-z0-9]).{8,20}$';

  solicitar(): void {
    this.error = '';
    this.exito = '';

    const codigo = this.auth.solicitarRecuperacion(this.correo);

    if (!codigo) {
      this.error = 'No encontramos esa cuenta de demostración.';
      return;
    }

    this.codigoDemo = codigo;
  }

  restablecer(): void {
    this.error = '';
    this.exito = '';

    if (this.nuevaClave !== this.confirmarClave) {
      this.error = 'Las contraseñas no coinciden.';
      return;
    }

    const actualizado = this.auth.restablecerClave(
      this.correo,
      this.codigo,
      this.nuevaClave
    );

    if (!actualizado) {
      this.error = 'Código o contraseña no válidos.';
      return;
    }

    this.codigoDemo = '';
    this.codigo = '';
    this.nuevaClave = '';
    this.confirmarClave = '';
    this.exito = 'Contraseña actualizada. Ya puedes iniciar sesión.';
  }
}
