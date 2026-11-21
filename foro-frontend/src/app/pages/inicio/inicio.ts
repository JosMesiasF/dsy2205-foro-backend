
import { Component } from '@angular/core';
import { RouterLink } from '@angular/router';

@Component({
  selector: 'app-inicio',
  imports: [RouterLink],
  templateUrl: './inicio.html',
  styleUrl: './inicio.css'
})
export class Inicio {

  categorias = [
    {
      id: 1,
      nombre: 'Tecnología',
      descripcion: 'Programación, desarrollo de software, hardware y nuevas tecnologías.',
      icono: 'bi bi-code-slash',
      color: 'blue'
    },
    {
      id: 2,
      nombre: 'Videojuegos',
      descripcion: 'Comparte tus juegos favoritos, recomendaciones y novedades.',
      icono: 'bi bi-controller',
      color: 'purple'
    },
    {
      id: 3,
      nombre: 'Educación',
      descripcion: 'Aprende, comparte conocimientos y resuelve tus dudas.',
      icono: 'bi bi-mortarboard',
      color: 'green'
    },
    {
      id: 4,
      nombre: 'Entretenimiento',
      descripcion: 'Conversemos sobre películas, series, música y cultura.',
      icono: 'bi bi-film',
      color: 'orange'
    },
    {
      id: 5,
      nombre: 'General',
      descripcion: 'Un espacio abierto para conversar y compartir ideas.',
      icono: 'bi bi-chat-left-text',
      color: 'pink'
    }
  ];

}
