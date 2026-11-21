
import { Injectable, signal } from '@angular/core';
import type { Usuario } from './auth';

export interface Categoria {
    id: number;
    nombre: string;
    descripcion: string;
}

export interface Tema {
    id: number;
    titulo: string;
    contenido: string;
    categoriaId: number;
    autorId: number;
    autor: string;
    fecha: string;
}

export interface Comentario {
    id: number;
    temaId: number;
    contenido: string;
    autorId: number;
    autor: string;
    fecha: string;
}

@Injectable({ providedIn: 'root' })
export class Foro {
    readonly categorias: Categoria[] = [
        { id: 1, nombre: 'Tecnología', descripcion: 'Programación y software' },
        { id: 2, nombre: 'Videojuegos', descripcion: 'Juegos y novedades' },
        { id: 3, nombre: 'Educación', descripcion: 'Estudios y aprendizaje' },
        { id: 4, nombre: 'Entretenimiento', descripcion: 'Películas, series y música' },
        { id: 5, nombre: 'General', descripcion: 'Conversaciones variadas' }
    ];

    readonly temas = signal<Tema[]>(
        this.leer('foro_temas', [
            {
                id: 1,
                titulo: 'Bienvenida al foro',
                contenido: 'Bienvenidos a nuestra comunidad. Comparte tus ideas y conocimientos.',
                categoriaId: 1,
                autorId: 1,
                autor: 'Administrador',
                fecha: '21-11-2026'
            },
            {
                id: 2,
                titulo: '¿Qué videojuegos recomiendan?',
                contenido: 'Busco recomendaciones de videojuegos para PC.',
                categoriaId: 2,
                autorId: 2,
                autor: 'Usuario Demo',
                fecha: '21-11-2026'
            },
            {
                id: 3,
                titulo: 'Aprendiendo Angular y Spring Boot',
                contenido: 'Estoy desarrollando una aplicación con Angular, Java y Oracle.',
                categoriaId: 3,
                autorId: 1,
                autor: 'Administrador',
                fecha: '21-11-2026'
            }
        ])
    );

    readonly comentarios = signal<Comentario[]>(
        this.leer('foro_comentarios', [
            {
                id: 1,
                temaId: 1,
                contenido: 'Excelente iniciativa para compartir conocimientos.',
                autorId: 2,
                autor: 'Usuario Demo',
                fecha: '21-11-2026'
            }
        ])
    );

    private leer<T>(clave: string, inicial: T[]): T[] {
        try {
            const guardado = localStorage.getItem(clave);
            if (guardado) {
                const datos = JSON.parse(guardado);
                if (Array.isArray(datos)) return datos as T[];
            }
        } catch {
            // Utilizar los datos iniciales si el navegador no permite leerlos.
        }
        return inicial;
    }

    private guardar(): void {
        try {
            localStorage.setItem('foro_temas', JSON.stringify(this.temas()));
            localStorage.setItem('foro_comentarios', JSON.stringify(this.comentarios()));
        } catch {
            // La demostracion continua en memoria.
        }
    }

    obtenerTema(id: number): Tema | undefined {
        return this.temas().find(t => t.id === id);
    }

    comentariosDe(temaId: number): Comentario[] {
        return this.comentarios().filter(c => c.temaId === temaId);
    }

    nombreCategoria(id: number): string {
        return this.categorias.find(c => c.id === id)?.nombre ?? 'Sin categoría';
    }

    publicar(titulo: string, contenido: string, categoriaId: number, usuario: Usuario): number {
        const id = Math.max(0, ...this.temas().map(t => t.id)) + 1;

        this.temas.update(actuales => [{
            id,
            titulo: titulo.trim(),
            contenido: contenido.trim(),
            categoriaId,
            autorId: usuario.id,
            autor: usuario.nombre,
            fecha: new Date().toLocaleDateString('es-CL')
        }, ...actuales]);

        this.guardar();
        return id;
    }

    comentar(temaId: number, contenido: string, usuario: Usuario): void {
        if (!this.obtenerTema(temaId) || !contenido.trim()) return;

        const id = Math.max(0, ...this.comentarios().map(c => c.id)) + 1;

        this.comentarios.update(actuales => [...actuales, {
            id,
            temaId,
            contenido: contenido.trim(),
            autorId: usuario.id,
            autor: usuario.nombre,
            fecha: new Date().toLocaleDateString('es-CL')
        }]);

        this.guardar();
    }

    eliminarTema(id: number, usuario: Usuario): boolean {
        const tema = this.obtenerTema(id);
        if (!tema || (tema.autorId !== usuario.id && usuario.rol !== 'ADMIN')) {
            return false;
        }

        this.temas.update(actuales => actuales.filter(t => t.id !== id));
        this.comentarios.update(actuales => actuales.filter(c => c.temaId !== id));
        this.guardar();
        return true;
    }

    eliminarComentario(id: number, usuario: Usuario): boolean {
        const comentario = this.comentarios().find(c => c.id === id);

        if (!comentario ||
            (comentario.autorId !== usuario.id && usuario.rol !== 'ADMIN')) {
            return false;
        }

        this.comentarios.update(actuales => actuales.filter(c => c.id !== id));
        this.guardar();
        return true;
    }


    editarTema(
        id: number,
        titulo: string,
        contenido: string,
        categoriaId: number,
        usuario: Usuario
    ): boolean {
        const tema = this.obtenerTema(id);

        if (!tema ||
            (tema.autorId !== usuario.id && usuario.rol !== 'ADMIN') ||
            titulo.trim().length < 5 ||
            contenido.trim().length < 10 ||
            !this.categorias.some(c => c.id === categoriaId)) {
            return false;
        }

        this.temas.update(actuales =>
            actuales.map(t =>
                t.id === id
                    ? {
                        ...t,
                        titulo: titulo.trim(),
                        contenido: contenido.trim(),
                        categoriaId
                    }
                    : t
            )
        );

        this.guardar();
        return true;
    }

    editarComentario(
        id: number,
        contenido: string,
        usuario: Usuario
    ): boolean {
        const comentario = this.comentarios().find(c => c.id === id);

        if (!comentario ||
            (comentario.autorId !== usuario.id && usuario.rol !== 'ADMIN') ||
            contenido.trim().length < 2) {
            return false;
        }

        this.comentarios.update(actuales =>
            actuales.map(c =>
                c.id === id
                    ? { ...c, contenido: contenido.trim() }
                    : c
            )
        );

        this.guardar();
        return true;
    }


}
