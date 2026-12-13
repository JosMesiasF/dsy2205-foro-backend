
import { Component, inject } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { HttpClient } from '@angular/common/http';
import { firstValueFrom } from 'rxjs';

import { Auth } from '../../services/auth';
import { Foro, Comentario } from '../../services/foro';

interface ComentarioApi {
  id: number;
  contenido: string;
  temaId: number;
  usuarioId: number;
  fechaCreacion: string;
}

@Component({
  selector: 'app-tema-detalle',
  imports: [FormsModule, RouterLink],
  templateUrl: './tema-detalle.html',
  styleUrl: './tema-detalle.css'
})
export class TemaDetalle {
  private readonly route = inject(ActivatedRoute);
  private readonly router = inject(Router);
  private readonly http = inject(HttpClient);

  auth = inject(Auth);
  foro = inject(Foro);

  nuevoComentario = '';

  editandoTema = false;
  tituloEditado = '';
  contenidoEditado = '';
  categoriaEditada = 0;
  guardandoTema = false;
  eliminandoTema = false;

  editandoComentarioId: number | null = null;
  comentarioEditado = '';

  get id(): number {
    return Number(this.route.snapshot.paramMap.get('id'));
  }

  get tema() {
    return this.foro.obtenerTema(this.id);
  }

  constructor() {
    this.route.paramMap.subscribe(params => {
      const temaId = Number(params.get('id'));
      if (temaId > 0) {
        void this.cargarComentarios(temaId);
      }
    });
  }

  puedeEliminar(autorId: number): boolean {
    const usuario = this.auth.usuarioActual();
    return !!usuario && usuario.id === autorId;
  }

  puedeModificarTema(autorId: number): boolean {
    const usuario = this.auth.usuarioActual();
    return !!usuario && usuario.id === autorId;
  }

  // OBTENER COMENTARIOS DESDE ORACLE
  private async cargarComentarios(temaId: number): Promise<void> {
    try {
      const datos = await firstValueFrom(
        this.http.get<ComentarioApi[]>(
          `/api/comentarios?temaId=${temaId}`
        )
      );

      const comentarios: Comentario[] = datos.map(c => ({
        id: c.id,
        temaId: c.temaId,
        contenido: c.contenido,
        autorId: c.usuarioId,
        autor: `Usuario #${c.usuarioId}`,
        fecha: c.fechaCreacion
          ? new Date(c.fechaCreacion).toLocaleDateString('es-CL')
          : ''
      }));

      this.foro.comentarios.set(comentarios);
    } catch (error) {
      console.error('Error al cargar comentarios:', error);
      alert('No se pudieron cargar los comentarios desde Oracle.');
    }
  }

  // PUBLICAR COMENTARIO EN ORACLE
  async comentar(): Promise<void> {
    const usuario = this.auth.usuarioActual();
    const autorizacion = this.auth.obtenerAutorizacion();

    if (!usuario || !autorizacion) {
      await this.router.navigateByUrl('/login');
      return;
    }

    const contenido = this.nuevoComentario.trim();

    if (contenido.length < 2 || contenido.length > 2000) {
      alert('El comentario debe tener entre 2 y 2000 caracteres.');
      return;
    }

    try {
      await firstValueFrom(
        this.http.post('/api/comentarios', {
          temaId: this.id,
          contenido
        }, {
          headers: {
            Authorization: autorizacion
          }
        })
      );

      this.nuevoComentario = '';
      await this.cargarComentarios(this.id);

    } catch (error) {
      console.error('Error al publicar comentario:', error);
      alert('No se pudo guardar el comentario en Oracle.');
    }
  }

  // ELIMINAR COMENTARIO EN ORACLE
  async eliminarComentario(id: number): Promise<void> {
    const comentario = this.foro.comentarios().find(c => c.id === id);
    const usuario = this.auth.usuarioActual();
    const autorizacion = this.auth.obtenerAutorizacion();

    if (!comentario || !usuario ||
        comentario.autorId !== usuario.id || !autorizacion) {
      alert('No tienes autorización para eliminar este comentario.');
      return;
    }

    if (!confirm('¿Eliminar comentario?')) return;

    try {
      await firstValueFrom(
        this.http.delete(`/api/comentarios/${id}`, {
          headers: {
            Authorization: autorizacion
          }
        })
      );

      await this.cargarComentarios(this.id);

    } catch (error) {
      console.error('Error al eliminar comentario:', error);
      alert('No se pudo eliminar el comentario en Oracle.');
    }
  }

  // EDITAR COMENTARIO
  iniciarEdicionComentario(id: number): void {
    const comentario = this.foro.comentarios().find(c => c.id === id);

    if (!comentario || !this.puedeEliminar(comentario.autorId)) {
      return;
    }

    this.editandoComentarioId = id;
    this.comentarioEditado = comentario.contenido;
  }

  async guardarComentario(): Promise<void> {
    const usuario = this.auth.usuarioActual();
    const autorizacion = this.auth.obtenerAutorizacion();
    const id = this.editandoComentarioId;

    if (!usuario || !autorizacion || id === null) return;

    const comentario = this.foro.comentarios().find(c => c.id === id);

    if (!comentario || comentario.autorId !== usuario.id) {
      alert('No tienes autorización para modificar este comentario.');
      return;
    }

    const contenido = this.comentarioEditado.trim();

    if (contenido.length < 2 || contenido.length > 2000) {
      alert('El comentario debe tener entre 2 y 2000 caracteres.');
      return;
    }

    try {
      await firstValueFrom(
        this.http.put(`/api/comentarios/${id}`, {
          contenido
        }, {
          headers: {
            Authorization: autorizacion
          }
        })
      );

      this.editandoComentarioId = null;
      await this.cargarComentarios(this.id);

    } catch (error) {
      console.error('Error al actualizar comentario:', error);
      alert('No se pudo actualizar el comentario en Oracle.');
    }
  }

  // EDITAR PUBLICACIÓN EN ORACLE
  iniciarEdicionTema(): void {
    const tema = this.tema;

    if (!tema || !this.puedeModificarTema(tema.autorId)) return;

    this.tituloEditado = tema.titulo;
    this.contenidoEditado = tema.contenido;
    this.categoriaEditada = tema.categoriaId;
    this.editandoTema = true;
  }

  async guardarTema(): Promise<void> {
    if (this.guardandoTema) return;

    const tema = this.tema;
    const autorizacion = this.auth.obtenerAutorizacion();

    if (!tema ||
        !this.puedeModificarTema(tema.autorId) ||
        !autorizacion) {
      alert('No tienes autorización para editar esta publicación.');
      return;
    }

    if (
      this.tituloEditado.trim().length < 5 ||
      this.contenidoEditado.trim().length < 10 ||
      !this.foro.categorias.some(c => c.id === this.categoriaEditada)
    ) {
      alert('Revisa los datos de la publicación.');
      return;
    }

    this.guardandoTema = true;

    try {
      await firstValueFrom(
        this.http.put(`/api/temas/${this.id}`, {
          titulo: this.tituloEditado.trim(),
          contenido: this.contenidoEditado.trim(),
          categoriaId: this.categoriaEditada
        }, {
          headers: {
            Authorization: autorizacion
          }
        })
      );

      this.foro.temas.update(actuales =>
        actuales.map(t =>
          t.id === this.id
            ? {
                ...t,
                titulo: this.tituloEditado.trim(),
                contenido: this.contenidoEditado.trim(),
                categoriaId: this.categoriaEditada
              }
            : t
        )
      );

      this.editandoTema = false;
      alert('Publicación actualizada correctamente en Oracle.');

    } catch (error) {
      console.error('Error al actualizar tema:', error);
      alert('No se pudo actualizar la publicación.');
    } finally {
      this.guardandoTema = false;
    }
  }

  // ELIMINAR PUBLICACIÓN EN ORACLE
  async eliminarTema(): Promise<void> {
    if (this.eliminandoTema) return;

    const tema = this.tema;
    const autorizacion = this.auth.obtenerAutorizacion();

    if (!tema ||
        !this.puedeModificarTema(tema.autorId) ||
        !autorizacion) {
      alert('No tienes autorización para eliminar esta publicación.');
      return;
    }

    if (!confirm('¿Eliminar esta publicación definitivamente?')) return;

    this.eliminandoTema = true;

    try {
      await firstValueFrom(
        this.http.delete<void>(`/api/temas/${this.id}`, {
          headers: {
            Authorization: autorizacion
          }
        })
      );

      this.foro.temas.update(actuales =>
        actuales.filter(t => t.id !== this.id)
      );

      this.foro.comentarios.update(actuales =>
        actuales.filter(c => c.temaId !== this.id)
      );

      await this.router.navigateByUrl('/temas');

    } catch (error) {
      console.error('Error al eliminar tema:', error);
      alert('No se pudo eliminar la publicación.');
    } finally {
      this.eliminandoTema = false;
    }
  }
}
