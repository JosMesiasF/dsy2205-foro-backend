
import { Component, inject } from '@angular/core';
import { Auth } from '../../services/auth';
import { Foro } from '../../services/foro';

@Component({
  selector: 'app-admin',
  imports: [],
  templateUrl: './admin.html',
  styleUrl: './admin.css'
})
export class Admin {
  auth = inject(Auth);
  foro = inject(Foro);

  get usuarios() {
    return this.auth.listarUsuarios();
  }

  eliminarTema(id: number): void {
    const usuario = this.auth.usuarioActual();

    if (usuario?.rol === 'ADMIN' &&
        confirm('¿Eliminar esta publicación?')) {
      this.foro.eliminarTema(id, usuario);
    }
  }

  eliminarComentario(id: number): void {
    const usuario = this.auth.usuarioActual();

    if (usuario?.rol === 'ADMIN' &&
        confirm('¿Eliminar este comentario?')) {
      this.foro.eliminarComentario(id, usuario);
    }
  }
}
