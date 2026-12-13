
import { Component, inject } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { Router, RouterLink } from '@angular/router';
import { HttpClient, HttpErrorResponse } from '@angular/common/http';
import { firstValueFrom } from 'rxjs';

@Component({
  selector: 'app-registro',
  imports: [FormsModule, RouterLink],
  templateUrl: './registro.html',
  styleUrl: './registro.css'
})
export class Registro {
  private readonly http = inject(HttpClient);
  private readonly router = inject(Router);

  nombre = '';
  correo = '';
  clave = '';
  confirmarClave = '';
  error = '';
  cargando = false;

  readonly patronClave =
    '^(?=.*[a-z])(?=.*[A-Z])(?=.*[0-9])(?=.*[^A-Za-z0-9]).{8,20}$';

  async registrar(): Promise<void> {
    if (this.cargando) return;

    this.error = '';

    const nombre = this.nombre.trim();
    const correo = this.correo.trim().toLowerCase();

    if (this.clave !== this.confirmarClave) {
      this.error = 'Las contraseñas no coinciden.';
      return;
    }

    if (
      nombre.length < 3 ||
      nombre.length > 100 ||
      !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(correo) ||
      !new RegExp(this.patronClave).test(this.clave)
    ) {
      this.error = 'Revisa los datos del formulario.';
      return;
    }

    this.cargando = true;

    try {
      // Registrar usuario realmente en Oracle
      await firstValueFrom(
        this.http.post('/api/usuarios', {
          nombre: nombre,
          correo: correo,
          contrasena: this.clave
        })
      );

      // No crear una sesion local simulada
      alert(
        'Cuenta creada correctamente. ' +
        'Ahora inicia sesión con tus credenciales.'
      );

      await this.router.navigateByUrl('/login');

    } catch (error) {
      console.error('Error al registrar usuario:', error);

      if (error instanceof HttpErrorResponse) {
        switch (error.status) {
          case 409:
            this.error = 'El correo ya está registrado.';
            break;
          case 400:
            this.error = 'Los datos ingresados no son válidos.';
            break;
          case 0:
          case 404:
          case 502:
          case 503:
            this.error = 'No se pudo conectar con el servicio de usuarios.';
            break;
          default:
            this.error = 'No se pudo registrar el usuario en Oracle.';
        }
      } else {
        this.error = 'Ocurrió un error al registrar el usuario.';
      }
    } finally {
      this.cargando = false;
    }
  }
}
