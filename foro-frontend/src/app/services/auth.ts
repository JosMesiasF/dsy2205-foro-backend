
import { Injectable, signal } from '@angular/core';

export type Rol = 'ADMIN' | 'USER';

export interface Usuario {
  id: number;
  nombre: string;
  correo: string;
  rol: Rol;
}

interface UsuarioInterno extends Usuario {
  clave: string;
}

@Injectable({ providedIn: 'root' })
export class Auth {
  private usuarios: UsuarioInterno[] = [
    {
      id: 1,
      nombre: 'Administrador',
      correo: 'admin@foro.demo',
      clave: 'Admin2026!',
      rol: 'ADMIN'
    },
    {
      id: 2,
      nombre: 'Usuario Demo',
      correo: 'usuario@foro.demo',
      clave: 'Usuario2026!',
      rol: 'USER'
    }
  ];

  private codigos = new Map<string, string>();

  usuarioActual = signal<Usuario | null>(null);

  private publico(usuario: UsuarioInterno): Usuario {
    return {
      id: usuario.id,
      nombre: usuario.nombre,
      correo: usuario.correo,
      rol: usuario.rol
    };
  }

  iniciarSesion(correo: string, clave: string): boolean {
    const usuario = this.usuarios.find(u =>
      u.correo.toLowerCase() === correo.trim().toLowerCase() &&
      u.clave === clave
    );

    if (!usuario) return false;

    this.usuarioActual.set(this.publico(usuario));
    return true;
  }

  registrar(nombre: string, correo: string, clave: string): boolean {
    const email = correo.trim().toLowerCase();

    if (this.usuarios.some(u => u.correo === email)) return false;

    const nuevo: UsuarioInterno = {
      id: Math.max(0, ...this.usuarios.map(u => u.id)) + 1,
      nombre: nombre.trim(),
      correo: email,
      clave,
      rol: 'USER'
    };

    this.usuarios.push(nuevo);
    this.usuarioActual.set(this.publico(nuevo));
    return true;
  }

  cerrarSesion(): void {
    this.usuarioActual.set(null);
  }

  actualizarPerfil(nombre: string, correo: string): boolean {
    const actual = this.usuarioActual();
    if (!actual || !nombre.trim() || !correo.trim()) return false;

    const email = correo.trim().toLowerCase();

    if (this.usuarios.some(u =>
      u.correo === email && u.id !== actual.id
    )) return false;

    const usuario = this.usuarios.find(u => u.id === actual.id);
    if (!usuario) return false;

    usuario.nombre = nombre.trim();
    usuario.correo = email;

    this.usuarioActual.set(this.publico(usuario));
    return true;
  }

  solicitarRecuperacion(correo: string): string | null {
    const email = correo.trim().toLowerCase();
    const usuario = this.usuarios.find(u => u.correo === email);

    if (!usuario) return null;

    // Codigo visible exclusivamente para esta simulacion local.
    const codigo = String(Math.floor(100000 + Math.random() * 900000));
    this.codigos.set(email, codigo);
    return codigo;
  }

  restablecerClave(
    correo: string,
    codigo: string,
    nuevaClave: string
  ): boolean {
    const email = correo.trim().toLowerCase();
    const usuario = this.usuarios.find(u => u.correo === email);

    const patron = /^(?=.*[a-z])(?=.*[A-Z])(?=.*[0-9])(?=.*[^A-Za-z0-9]).{8,20}$/;

    if (!usuario ||
        !this.codigos.has(email) ||
        this.codigos.get(email) !== codigo.trim() ||
        !patron.test(nuevaClave)) {
      return false;
    }

    usuario.clave = nuevaClave;
    this.codigos.delete(email);
    return true;
  }

  listarUsuarios(): Usuario[] {
    if (this.usuarioActual()?.rol !== 'ADMIN') return [];
    return this.usuarios.map(u => this.publico(u));
  }
}
