
import { Component, inject } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { Router, RouterLink } from '@angular/router';
import { Auth } from '../../services/auth';

@Component({
  selector: 'app-login',
  imports: [FormsModule, RouterLink],
  templateUrl: './login.html',
  styleUrl: './login.css'
})
export class Login {
  private readonly auth = inject(Auth);
  private readonly router = inject(Router);

  correo = '';
  clave = '';
  error = '';
  cargando = false;

  async ingresar(): Promise<void> {
    if (this.cargando) return;

    this.error = '';
    this.cargando = true;

    try {
      const correcto = await this.auth.iniciarSesion(
        this.correo,
        this.clave
      );

      if (!correcto) {
        this.error = 'Correo o contraseña incorrectos, o servicio no disponible.';
        return;
      }

      await this.router.navigateByUrl('/');
    } finally {
      this.cargando = false;
    }
  }
}
