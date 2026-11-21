
import { Component, inject } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { Router, RouterLink } from '@angular/router';
import { Auth } from '../../services/auth';
import { Foro } from '../../services/foro';

@Component({
  selector: 'app-crear-tema',
  imports: [FormsModule, RouterLink],
  templateUrl: './crear-tema.html',
  styleUrl: './crear-tema.css'
})
export class CrearTema {
  private router = inject(Router);
  private auth = inject(Auth);
  foro = inject(Foro);

  titulo = '';
  contenido = '';
  categoriaId: number | null = null;
  error = '';

  publicar(): void {
    this.error = '';
    const usuario = this.auth.usuarioActual();

    if (!usuario) {
      this.error = 'Debes iniciar sesión.';
      return;
    }

    if (this.titulo.trim().length < 5 ||
        this.contenido.trim().length < 10 ||
        this.categoriaId === null ||
        !this.foro.categorias.some(c => c.id === this.categoriaId)) {
      this.error = 'Completa correctamente todos los campos.';
      return;
    }

    const id = this.foro.publicar(
      this.titulo,
      this.contenido,
      this.categoriaId,
      usuario
    );

    this.router.navigate(['/temas', id]);
  }
}
