import {
  Component,
  DestroyRef,
  inject,
  OnInit,
  PLATFORM_ID,
} from '@angular/core';
import { isPlatformBrowser } from '@angular/common';
import { HttpClient } from '@angular/common/http';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { finalize, Subscription } from 'rxjs';

import {
  Categoria,
  FotografiaResponse,
  ReportajeResponse,
} from '../../core/services/reportaje.service';

@Component({
  selector: 'app-portfolio',
  standalone: true,
  imports: [],
  templateUrl: './portfolio.component.html',
  styleUrl: './portfolio.component.css',
})
export class PortfolioComponent implements OnInit {
  private readonly http = inject(HttpClient);
  private readonly destroyRef = inject(DestroyRef);
  private readonly platformId = inject(PLATFORM_ID);

  private peticionFotografias?: Subscription;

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

  private readonly nombresCategorias: Record<Categoria, string> = {
    RETRATO: 'Retrato',
    ARQUITECTURA: 'Arquitectura',
    EVENTOS: 'Eventos',
    VIAJES: 'Viajes',
    DEPORTIVA: 'Deportiva',
    PRODUCTO: 'Producto',
    ARTISTICA: 'Artística',
  };

  categoriaSeleccionada = 'Todas';

  reportajes: ReportajeResponse[] = [];
  cargando = false;
  errorCarga = '';

  reportajeSeleccionado: ReportajeResponse | null = null;
  fotografias: FotografiaResponse[] = [];
  indiceFotografia = 0;
  cargandoFotografias = false;
  errorFotografias = '';

  get reportajesFiltrados(): ReportajeResponse[] {
    if (this.categoriaSeleccionada === 'Todas') {
      return this.reportajes;
    }

    return this.reportajes.filter(
      (reportaje) =>
        this.nombreCategoria(reportaje.categoria) ===
        this.categoriaSeleccionada,
    );
  }

  get fotografiaSeleccionada(): FotografiaResponse | null {
    return this.fotografias[this.indiceFotografia] ?? null;
  }

  ngOnInit(): void {
    // Los datos se consultan en el navegador para que la galería
    // se actualice sin tener que volver a generar la web.
    if (isPlatformBrowser(this.platformId)) {
      this.cargarReportajes();
    }
  }

  cargarReportajes(): void {
    if (this.cargando) {
      return;
    }

    this.cargando = true;
    this.errorCarga = '';

    this.http
      .get<ReportajeResponse[]>('/api/reportajes')
      .pipe(
        takeUntilDestroyed(this.destroyRef),
        finalize(() => (this.cargando = false)),
      )
      .subscribe({
        next: (reportajes) => {
          this.reportajes = reportajes;
        },
        error: () => {
          this.errorCarga =
            'No se pudieron cargar los reportajes. Inténtalo de nuevo.';
        },
      });
  }

  seleccionarCategoria(categoria: string): void {
    this.categoriaSeleccionada = categoria;
  }

  nombreCategoria(categoria: Categoria): string {
    return this.nombresCategorias[categoria] ?? categoria;
  }

  urlPortada(reportajeId: number): string {
    return `/api/reportajes/${reportajeId}/portada`;
  }

  urlFotografia(fotografia: FotografiaResponse): string {
    return (
      `/api/reportajes/${fotografia.reportajeId}` +
      `/fotografias/${fotografia.id}/archivo`
    );
  }

  abrirReportaje(reportaje: ReportajeResponse, visor: HTMLDialogElement): void {
    this.peticionFotografias?.unsubscribe();

    this.reportajeSeleccionado = reportaje;
    this.fotografias = [];
    this.indiceFotografia = 0;
    this.errorFotografias = '';

    if (!visor.open) {
      visor.showModal();
    }

    this.cargarFotografias();
  }

  cargarFotografias(): void {
    const reportaje = this.reportajeSeleccionado;

    if (!reportaje || this.cargandoFotografias) {
      return;
    }

    this.cargandoFotografias = true;
    this.errorFotografias = '';

    this.peticionFotografias = this.http
      .get<FotografiaResponse[]>(`/api/reportajes/${reportaje.id}/fotografias`)
      .pipe(
        takeUntilDestroyed(this.destroyRef),
        finalize(() => (this.cargandoFotografias = false)),
      )
      .subscribe({
        next: (fotografias) => {
          this.fotografias = fotografias;

          const indicePortada = fotografias.findIndex((foto) => foto.portada);

          this.indiceFotografia = indicePortada >= 0 ? indicePortada : 0;
        },
        error: () => {
          this.errorFotografias =
            'No se pudieron cargar las fotografías del reportaje.';
        },
      });
  }

  anterior(): void {
    if (this.fotografias.length < 2) {
      return;
    }

    this.indiceFotografia =
      (this.indiceFotografia - 1 + this.fotografias.length) %
      this.fotografias.length;
  }

  siguiente(): void {
    if (this.fotografias.length < 2) {
      return;
    }

    this.indiceFotografia =
      (this.indiceFotografia + 1) % this.fotografias.length;
  }

  manejarTeclado(event: KeyboardEvent): void {
    if (event.key === 'ArrowLeft') {
      event.preventDefault();
      this.anterior();
    } else if (event.key === 'ArrowRight') {
      event.preventDefault();
      this.siguiente();
    }
  }

  cerrarVisor(visor: HTMLDialogElement): void {
    visor.close();
    this.limpiarVisor();
  }

  cerrarDesdeFondo(event: MouseEvent, visor: HTMLDialogElement): void {
    if (event.target === visor) {
      this.cerrarVisor(visor);
    }
  }

  limpiarVisor(): void {
    this.peticionFotografias?.unsubscribe();
    this.peticionFotografias = undefined;

    this.reportajeSeleccionado = null;
    this.fotografias = [];
    this.indiceFotografia = 0;
    this.errorFotografias = '';
    this.cargandoFotografias = false;
  }
}
