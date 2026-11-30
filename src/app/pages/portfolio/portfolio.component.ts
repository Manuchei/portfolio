import { Component } from '@angular/core';

interface Fotografia {
  id: number;
  titulo: string;
  categoria: string;
  imagen: string;
}

@Component({
  selector: 'app-portfolio',
  standalone: true,
  imports: [],
  templateUrl: './portfolio.component.html',
  styleUrl: './portfolio.component.css',
})
export class PortfolioComponent {
  categorias = [
    'Todas',
    'Retrato',
    'Arquitectura',
    'Eventos',
    'Viajes',
    'Deportiva',
    'Producto',
    'Artística',
  ];

  categoriaSeleccionada = 'Todas';

  seleccionarCategoria(categoria: string): void {
    this.categoriaSeleccionada = categoria;
  }

  fotografias: Fotografia[] = [
    {
      id: 1,
      titulo: 'Imagen de prueba',
      categoria: 'Viajes',
      imagen: '/images/portada.png',
    },
  ];

  get fotografiasFiltradas(): Fotografia[] {
    if (this.categoriaSeleccionada === 'Todas') {
      return this.fotografias;
    }

    return this.fotografias.filter(
      (foto) => foto.categoria === this.categoriaSeleccionada,
    );
  }

  fotografiaSeleccionada: Fotografia | null = null;

  abrirFotografia(foto: Fotografia, visor: HTMLDialogElement): void {
    this.fotografiaSeleccionada = foto;
    visor.showModal();
  }

  cerrarVisor(visor: HTMLDialogElement): void {
    visor.close();
  }

  cerrarDesdeFondo(event: MouseEvent, visor: HTMLDialogElement): void {
    if (event.target === visor) {
      visor.close();
    }
  }
}
