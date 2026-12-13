
import { Component, inject } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { Router } from '@angular/router';
import { HttpClient, HttpErrorResponse } from '@angular/common/http';
import { firstValueFrom } from 'rxjs';

import { Auth, Usuario } from '../../services/auth';

@Component({
  selector: 'app-perfil',
  imports: [FormsModule],
  templateUrl: './perfil.html',
  styleUrl: './perfil.css'
})
export class Perfil {
  private readonly http = inject(HttpClient);
  private readonly router = inject(Router);

  auth = inject(Auth);

  nombre = this.auth.usuarioActual()?.nombre ?? '';
  correo = this.auth.usuarioActual()?.correo ?? '';

  error = '';
  exito = '';
  guardando = false;

  async guardar(): Promise<void> {
    if (this.guardando) return;

    this.error = '';
    this.exito = '';

    const usuario = this.auth.usuarioActual();
    const autorizacion = this.auth.obtenerAutorizacion();

    if (!usuario || !autorizacion) {
      this.error = 'Debes iniciar sesión nuevamente.';
      return;
    }

    const nombre = this.nombre.trim();
    const correo = this.correo.trim().toLowerCase();

    if (
      nombre.length < 3 ||
      nombre.length > 100 ||
      !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(correo)
    ) {
      this.error = 'Revisa el nombre y el correo ingresados.';
      return;
    }

    this.guardando = true;

    try {
      // Actualizar los datos del usuario en Oracle
      const actualizado = await firstValueFrom(
        this.http.put<Usuario>(
          `/api/usuarios/${usuario.id}`,
          {
            nombre,
            correo
          },
          {
            headers: {
              Authorization: autorizacion
            }
          }
        )
      );

      // Si cambia el correo, es necesario iniciar sesion
      // nuevamente porque se utiliza autenticacion Basic.
      if (actualizado.correo !== usuario.correo) {
        this.auth.cerrarSesion();

        alert(
          'Perfil actualizado en Oracle. ' +
          'Inicia sesión con tu nuevo correo.'
        );

        await this.router.navigateByUrl('/login');
        return;
      }

      // Actualizar los datos visibles de Angular
      this.auth.usuarioActual.set(actualizado);

      this.nombre = actualizado.nombre;
      this.correo = actualizado.correo;

      this.exito = 'Perfil actualizado correctamente en Oracle.';

    } catch (error) {
      console.error('Error al actualizar perfil:', error);

      if (error instanceof HttpErrorResponse) {
        if (error.status === 409) {
          this.error = 'El correo ya está registrado.';
        } else if (error.status === 401 || error.status === 403) {
          this.error = 'No tienes autorización para modificar este perfil.';
        } else {
          this.error = 'No se pudo actualizar el perfil en Oracle.';
        }
      } else {
        this.error = 'Ocurrió un error al actualizar el perfil.';
      }

    } finally {
      this.guardando = false;
    }
  }
}
