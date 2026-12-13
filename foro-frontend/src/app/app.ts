
import { Component, inject } from '@angular/core';
import { Router, RouterLink, RouterOutlet } from '@angular/router';

import { Auth } from './services/auth';

@Component({
  selector: 'app-root',
  imports: [RouterOutlet, RouterLink],
  templateUrl: './app.html',
  styleUrl: './app.css'
})
export class App {

  auth = inject(Auth);

  private readonly router = inject(Router);

  cerrarSesion(): void {
    // Limpiar la sesion del usuario
    this.auth.cerrarSesion();

    // Redirigir al inicio de sesion
    void this.router.navigateByUrl('/login');
  }
}
