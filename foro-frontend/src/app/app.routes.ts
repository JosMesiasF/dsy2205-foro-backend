
import { Routes, CanActivateFn, Router } from '@angular/router';
import { inject } from '@angular/core';
import { Auth } from './services/auth';

import { Inicio } from './pages/inicio/inicio';
import { Login } from './pages/login/login';
import { Registro } from './pages/registro/registro';
import { RecuperarPassword } from './pages/recuperar-password/recuperar-password';
import { Perfil } from './pages/perfil/perfil';
import { Temas } from './pages/temas/temas';
import { TemaDetalle } from './pages/tema-detalle/tema-detalle';
import { CrearTema } from './pages/crear-tema/crear-tema';
import { Admin } from './pages/admin/admin';

const requiereSesion: CanActivateFn = () =>
  inject(Auth).usuarioActual()
    ? true
    : inject(Router).createUrlTree(['/login']);

const requiereAdmin: CanActivateFn = () =>
  inject(Auth).usuarioActual()?.rol === 'ADMIN'
    ? true
    : inject(Router).createUrlTree(['/']);

export const routes: Routes = [
  { path: '', component: Inicio },
  { path: 'login', component: Login },
  { path: 'registro', component: Registro },
  { path: 'recuperar-password', component: RecuperarPassword },
  { path: 'perfil', component: Perfil, canActivate: [requiereSesion] },
  { path: 'temas', component: Temas },
  { path: 'temas/:id', component: TemaDetalle },
  { path: 'crear-tema', component: CrearTema, canActivate: [requiereSesion] },
  { path: 'admin', component: Admin, canActivate: [requiereAdmin] },
  { path: '**', redirectTo: '' }
];
