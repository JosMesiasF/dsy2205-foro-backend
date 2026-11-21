
import { Component, inject } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { Auth } from '../../services/auth';

@Component({
  selector: 'app-perfil',
  imports: [FormsModule],
  templateUrl: './perfil.html',
  styleUrl: './perfil.css'
})
export class Perfil {
  auth = inject(Auth);

  nombre = this.auth.usuarioActual()?.nombre ?? '';
  correo = this.auth.usuarioActual()?.correo ?? '';
  error = '';
  exito = '';

  guardar(): void {
    this.error = '';
    this.exito = '';

    const actualizado = this.auth.actualizarPerfil(
      this.nombre,
      this.correo
    );

    if (!actualizado) {
      this.error = 'No se pudo actualizar. Revisa los datos o el correo.';
      return;
    }

    this.exito = 'Perfil actualizado correctamente.';
  }
}
