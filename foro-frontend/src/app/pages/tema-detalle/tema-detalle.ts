
import { Component, inject } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { Auth } from '../../services/auth';
import { Foro } from '../../services/foro';

@Component({
  selector: 'app-tema-detalle',
  imports: [FormsModule, RouterLink],
  templateUrl: './tema-detalle.html',
  styleUrl: './tema-detalle.css'
})
export class TemaDetalle {
  private route = inject(ActivatedRoute);
  private router = inject(Router);

  auth = inject(Auth);
  foro = inject(Foro);

  nuevoComentario = '';

  get id(): number {
    return Number(this.route.snapshot.paramMap.get('id'));
  }

  get tema() {
    return this.foro.obtenerTema(this.id);
  }

  puedeEliminar(autorId: number): boolean {
    const usuario = this.auth.usuarioActual();

    return !!usuario &&
      (usuario.id === autorId || usuario.rol === 'ADMIN');
  }

  comentar(): void {
    const usuario = this.auth.usuarioActual();

    if (!usuario) {
      this.router.navigateByUrl('/login');
      return;
    }

    if (!this.nuevoComentario.trim()) return;

    this.foro.comentar(this.id, this.nuevoComentario, usuario);
    this.nuevoComentario = '';
  }

  eliminarTema(): void {
    const usuario = this.auth.usuarioActual();

    if (usuario && confirm('¿Eliminar esta publicación?')) {
      if (this.foro.eliminarTema(this.id, usuario)) {
        this.router.navigateByUrl('/temas');
      }
    }
  }

  eliminarComentario(id: number): void {
    const usuario = this.auth.usuarioActual();

    if (usuario && confirm('¿Eliminar comentario?')) {
      this.foro.eliminarComentario(id, usuario);
    }
  }


  editandoTema = false;
  tituloEditado = '';
  contenidoEditado = '';
  categoriaEditada = 0;

  iniciarEdicionTema(): void {
    const tema = this.tema;
    if (!tema || !this.puedeEliminar(tema.autorId)) return;

    this.tituloEditado = tema.titulo;
    this.contenidoEditado = tema.contenido;
    this.categoriaEditada = tema.categoriaId;
    this.editandoTema = true;
  }

  guardarTema(): void {
    const usuario = this.auth.usuarioActual();
    if (!usuario) return;

    const actualizado = this.foro.editarTema(
      this.id,
      this.tituloEditado,
      this.contenidoEditado,
      this.categoriaEditada,
      usuario
    );

    if (actualizado) this.editandoTema = false;
  }

  editandoComentarioId: number | null = null;
  comentarioEditado = '';

  iniciarEdicionComentario(id: number): void {
    const comentario = this.foro.comentarios().find(c => c.id === id);
    if (!comentario || !this.puedeEliminar(comentario.autorId)) return;

    this.editandoComentarioId = id;
    this.comentarioEditado = comentario.contenido;
  }

  guardarComentario(): void {
    const usuario = this.auth.usuarioActual();
    if (!usuario || this.editandoComentarioId === null) return;

    const actualizado = this.foro.editarComentario(
      this.editandoComentarioId,
      this.comentarioEditado,
      usuario
    );

    if (actualizado) this.editandoComentarioId = null;
  }


}
