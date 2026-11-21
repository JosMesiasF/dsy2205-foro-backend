
import { Component, inject } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { Router, RouterLink } from '@angular/router';
import { Auth } from '../../services/auth';

@Component({
  selector: 'app-registro',
  imports: [FormsModule, RouterLink],
  templateUrl: './registro.html',
  styleUrl: './registro.css'
})
export class Registro {

  private auth = inject(Auth);
  private router = inject(Router);

  nombre = '';
  correo = '';
  clave = '';
  confirmarClave = '';
  error = '';

  readonly patronClave =
    '^(?=.*[a-z])(?=.*[A-Z])(?=.*[0-9])(?=.*[^A-Za-z0-9]).{8,20}$';

  registrar(): void {
    this.error = '';

    if (this.clave !== this.confirmarClave) {
      this.error = 'Las contraseñas no coinciden.';
      return;
    }

    const creado = this.auth.registrar(
      this.nombre,
      this.correo,
      this.clave
    );

    if (!creado) {
      this.error = 'El correo ya está registrado.';
      return;
    }

    this.router.navigateByUrl('/');
  }
}
