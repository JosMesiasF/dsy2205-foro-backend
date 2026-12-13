
import { Component, inject, signal } from '@angular/core';
import { HttpClient, HttpErrorResponse } from '@angular/common/http';
import { firstValueFrom } from 'rxjs';

import { Auth, Usuario } from '../../services/auth';
import { Foro, Comentario } from '../../services/foro';

interface ComentarioApi {
  id: number;
  contenido: string;
  temaId: number;
  usuarioId: number;
  fechaCreacion: string;
}

@Component({
  selector: 'app-admin',
  imports: [],
  templateUrl: './admin.html',
  styleUrl: './admin.css'
})
export class Admin {
  private readonly http = inject(HttpClient);

  auth = inject(Auth);
  foro = inject(Foro);

  private readonly usuariosOracle = signal<Usuario[]>([]);

  cargandoUsuarios = false;
  cargandoComentarios = false;

  errorUsuarios = '';
  errorComentarios = '';

  private eliminandoTemas = new Set<number>();
  private eliminandoComentarios = new Set<number>();

  get usuarios(): Usuario[] {
    return this.usuariosOracle();
  }

  constructor() {
    void this.cargarDatos();
  }

  async cargarDatos(): Promise<void> {
    await this.cargarUsuarios();
    await this.cargarComentarios();
  }

  private autorizacionAdmin(): string | null {
    const usuario = this.auth.usuarioActual();
    const autorizacion = this.auth.obtenerAutorizacion();

    if (!usuario || usuario.rol !== 'ADMIN' || !autorizacion) {
      alert('Debes iniciar sesión como administrador.');
      return null;
    }

    return autorizacion;
  }

  // CONSULTAR USUARIOS REALES
  async cargarUsuarios(): Promise<void> {
    const autorizacion = this.autorizacionAdmin();
    if (!autorizacion) return;

    this.cargandoUsuarios = true;
    this.errorUsuarios = '';

    try {
      const usuarios = await firstValueFrom(
        this.http.get<Usuario[]>('/api/usuarios', {
          headers: { Authorization: autorizacion }
        })
      );

      this.usuariosOracle.set(usuarios);

    } catch (error) {
      console.error('Error al cargar usuarios:', error);
      this.errorUsuarios = 'No se pudieron cargar los usuarios.';
      alert(this.errorUsuarios);
    } finally {
      this.cargandoUsuarios = false;
    }
  }

  // CONSULTAR COMENTARIOS REALES
  async cargarComentarios(): Promise<void> {
    const autorizacion = this.autorizacionAdmin();
    if (!autorizacion) return;

    this.cargandoComentarios = true;
    this.errorComentarios = '';

    try {
      const datos = await firstValueFrom(
        this.http.get<ComentarioApi[]>('/api/comentarios', {
          headers: { Authorization: autorizacion }
        })
      );

      const comentarios: Comentario[] = datos.map(c => {
        const autor = this.usuariosOracle()
          .find(u => u.id === c.usuarioId);

        return {
          id: c.id,
          temaId: c.temaId,
          contenido: c.contenido,
          autorId: c.usuarioId,
          autor: autor?.nombre ?? `Usuario #${c.usuarioId}`,
          fecha: c.fechaCreacion
            ? new Date(c.fechaCreacion).toLocaleDateString('es-CL')
            : ''
        };
      });

      this.foro.comentarios.set(comentarios);

    } catch (error) {
      console.error('Error al cargar comentarios:', error);
      this.errorComentarios =
        'No se pudieron cargar los comentarios.';
      alert(this.errorComentarios);
    } finally {
      this.cargandoComentarios = false;
    }
  }

  // MODERACION: ELIMINAR PUBLICACION EN ORACLE
  async eliminarTema(id: number): Promise<void> {
    const autorizacion = this.autorizacionAdmin();

    if (!autorizacion || this.eliminandoTemas.has(id)) return;

    if (!confirm(
      '¿Eliminar esta publicación definitivamente desde Oracle?'
    )) {
      return;
    }

    this.eliminandoTemas.add(id);

    try {
      await firstValueFrom(
        this.http.delete<void>(`/api/moderacion/temas/${id}`, {
          headers: { Authorization: autorizacion }
        })
      );

      // Actualizar listado de Angular
      this.foro.temas.update(temas =>
        temas.filter(t => t.id !== id)
      );

      this.foro.comentarios.update(comentarios =>
        comentarios.filter(c => c.temaId !== id)
      );

      alert('Publicación eliminada correctamente de Oracle.');

    } catch (error) {
      console.error('Error al eliminar publicación:', error);

      if (error instanceof HttpErrorResponse &&
        error.status === 403) {
        alert('No tienes permisos para eliminar esta publicación.');
      } else {
        alert(
          'No se pudo eliminar la publicación. ' +
          'Comprueba si tiene comentarios asociados.'
        );
      }
    } finally {
      this.eliminandoTemas.delete(id);
    }
  }

  // MODERACION: ELIMINAR COMENTARIO EN ORACLE
  async eliminarComentario(id: number): Promise<void> {
    const autorizacion = this.autorizacionAdmin();

    if (!autorizacion || this.eliminandoComentarios.has(id)) return;

    if (!confirm(
      '¿Eliminar este comentario definitivamente desde Oracle?'
    )) {
      return;
    }

    this.eliminandoComentarios.add(id);

    try {
      await firstValueFrom(
        this.http.delete<void>(`/api/moderacion/comentarios/${id}`, {
          headers: { Authorization: autorizacion }
        })
      );

      // Actualizar listado de Angular
      this.foro.comentarios.update(comentarios =>
        comentarios.filter(c => c.id !== id)
      );

      alert('Comentario eliminado correctamente de Oracle.');

    } catch (error) {
      console.error('Error al eliminar comentario:', error);

      if (error instanceof HttpErrorResponse &&
        error.status === 403) {
        alert('No tienes permisos para eliminar este comentario.');
      } else {
        alert('No se pudo eliminar el comentario de Oracle.');
      }
    } finally {
      this.eliminandoComentarios.delete(id);
    }
  }
}
