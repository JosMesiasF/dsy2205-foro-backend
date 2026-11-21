
import { Component, inject } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { Router, RouterLink } from '@angular/router';
import { Auth } from '../../services/auth';

@Component({
  selector: 'app-login',
  imports: [FormsModule, RouterLink],
  templateUrl: './login.html',
  styleUrl: './login.css'
})
export class Login {

  private auth = inject(Auth);
  private router = inject(Router);

  correo = '';
  clave = '';
  error = '';

  ingresar(): void {
    this.error = '';

    if (!this.auth.iniciarSesion(this.correo, this.clave)) {
      this.error = 'Correo o contraseña incorrectos.';
      return;
    }

    this.router.navigateByUrl('/');
  }
}
