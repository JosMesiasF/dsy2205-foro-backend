
import { Component, inject } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { Router, RouterLink } from '@angular/router';
import { HttpClient } from '@angular/common/http';
import { firstValueFrom } from 'rxjs';

import { Auth } from '../../services/auth';
import { Foro } from '../../services/foro';

@Component({
  selector: 'app-crear-tema',
  imports: [FormsModule, RouterLink],
  templateUrl: './crear-tema.html',
  styleUrl: './crear-tema.css'
})
export class CrearTema {
  private readonly router = inject(Router);
  private readonly auth = inject(Auth);
  private readonly http = inject(HttpClient);

  foro = inject(Foro);

  titulo = '';
  contenido = '';
  categoriaId: number | null = null;

  error = '';
  publicando = false;

  async publicar(): Promise<void> {
    if (this.publicando) return;

    this.error = '';

    const usuario = this.auth.usuarioActual();
    const autorizacion = this.auth.obtenerAutorizacion();

    if (!usuario || !autorizacion) {
      this.error = 'Debes iniciar sesión con una cuenta válida.';
      return;
    }

    if (
      this.titulo.trim().length < 5 ||
      this.contenido.trim().length < 10 ||
      this.categoriaId === null ||
      !this.foro.categorias.some(c => c.id === this.categoriaId)
    ) {
      this.error = 'Completa correctamente todos los campos.';
      return;
    }

    this.publicando = true;

    try {
      // POST real a Spring Boot
      await firstValueFrom(
        this.http.post('/api/temas', {
          titulo: this.titulo.trim(),
          contenido: this.contenido.trim(),
          categoriaId: this.categoriaId
        }, {
          headers: {
            Authorization: autorizacion
          }
        })
      );

      // Actualizar publicaciones desde Oracle
      this.foro.cargarTemas();

      // Volver al listado
      await this.router.navigateByUrl('/temas');

    } catch (error) {
      console.error('Error al crear la publicación:', error);

      this.error =
        'No se pudo guardar la publicación en Oracle.';
    } finally {
      this.publicando = false;
    }
  }
}
