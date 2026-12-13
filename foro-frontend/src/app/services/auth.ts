
import { Injectable, inject, signal } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { firstValueFrom } from 'rxjs';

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
  private readonly http = inject(HttpClient);

  // Se mantiene temporalmente para las funcionalidades
  // que aun no se han integrado con el backend.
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

  // La sesion y las credenciales quedan solo en memoria.
  // No se guardan contrasenas en localStorage.
  private credencialesForo: {
    correo: string;
    clave: string;
  } | null = null;

  readonly usuarioActual = signal<Usuario | null>(null);

  private publico(usuario: UsuarioInterno): Usuario {
    return {
      id: usuario.id,
      nombre: usuario.nombre,
      correo: usuario.correo,
      rol: usuario.rol
    };
  }

  // LOGIN REAL MEDIANTE SPRING BOOT
  async iniciarSesion(correo: string, clave: string): Promise<boolean> {
    const email = correo.trim().toLowerCase();

    try {
      const usuario = await firstValueFrom(
        this.http.post<Usuario>('/api/usuarios/login', {
          correo: email,
          contrasena: clave
        })
      );

      this.usuarioActual.set(usuario);
      this.credencialesForo = { correo: email, clave };

      return true;
    } catch (error) {
      console.error('Error en inicio de sesion:', error);
      this.usuarioActual.set(null);
      this.credencialesForo = null;
      return false;
    }
  }

  // Se utilizara en las proximas operaciones CRUD.
  obtenerAutorizacion(): string | null {
    if (!this.credencialesForo) return null;

    const texto =
      `${this.credencialesForo.correo}:${this.credencialesForo.clave}`;

    const bytes = new TextEncoder().encode(texto);
    let binario = '';

    for (const byte of bytes) {
      binario += String.fromCharCode(byte);
    }

    return `Basic ${btoa(binario)}`;
  }

  cerrarSesion(): void {
    this.usuarioActual.set(null);
    this.credencialesForo = null;
  }

  // REGISTRO: pendiente de integracion con Oracle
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
    this.credencialesForo = null;
    return true;
  }

  // PERFIL: pendiente de integracion con Oracle
  actualizarPerfil(nombre: string, correo: string): boolean {
    const actual = this.usuarioActual();

    if (!actual || !nombre.trim() || !correo.trim()) return false;

    const email = correo.trim().toLowerCase();

    if (this.usuarios.some(u =>
      u.correo === email && u.id !== actual.id
    )) {
      return false;
    }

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

    const codigo = String(
      Math.floor(100000 + Math.random() * 900000)
    );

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

    const patron =
      /^(?=.*[a-z])(?=.*[A-Z])(?=.*[0-9])(?=.*[^A-Za-z0-9]).{8,20}$/;

    if (
      !usuario ||
      !this.codigos.has(email) ||
      this.codigos.get(email) !== codigo.trim() ||
      !patron.test(nuevaClave)
    ) {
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

  // Solicitar recuperacion mediante Spring Boot
  async solicitarRecuperacionApi(
    correo: string
  ): Promise<boolean> {
    try {
      await firstValueFrom(
        this.http.post(
          '/api/usuarios/recuperacion/solicitar',
          {
            correo: correo.trim().toLowerCase()
          }
        )
      );

      return true;
    } catch (error) {
      console.error(
        'Error al solicitar recuperacion:',
        error
      );
      return false;
    }
  }

  // Restablecer contrasena mediante Spring Boot y Oracle
  async restablecerClaveApi(
    correo: string,
    codigo: string,
    nuevaClave: string
  ): Promise<boolean> {
    try {
      await firstValueFrom(
        this.http.post(
          '/api/usuarios/recuperacion/restablecer',
          {
            correo: correo.trim().toLowerCase(),
            codigo: codigo.trim(),
            nuevaClave
          }
        )
      );

      return true;
    } catch (error) {
      console.error(
        'Error al restablecer contrasena:',
        error
      );
      return false;
    }
  }

}
