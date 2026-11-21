
import { Component, inject } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { RouterLink, ActivatedRoute } from '@angular/router';
import { Foro } from '../../services/foro';

@Component({
  selector: 'app-temas',
  imports: [FormsModule, RouterLink],
  templateUrl: './temas.html',
  styleUrl: './temas.css'
})
export class Temas {
  foro = inject(Foro);
  private route = inject(ActivatedRoute);

  busqueda = '';
  categoriaId = Number(this.route.snapshot.queryParamMap.get('categoriaId') || 0);

  get temasFiltrados() {
    const buscar = this.busqueda.trim().toLowerCase();

    return this.foro.temas().filter(tema => {
      const coincideCategoria =
        this.categoriaId === 0 || tema.categoriaId === this.categoriaId;

      const coincideTexto =
        !buscar ||
        tema.titulo.toLowerCase().includes(buscar) ||
        tema.contenido.toLowerCase().includes(buscar);

      return coincideCategoria && coincideTexto;
    });
  }
}
