import { Component, inject, OnDestroy } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { Router } from '@angular/router';
import { HttpErrorResponse } from '@angular/common/http';
import { finalize, concatMap, from, tap } from 'rxjs';

import { AuthService } from '../../core/services/auth.service';

import {
  Categoria,
  FotografiaResponse,
  ReportajeService,
} from '../../core/services/reportaje.service';

interface FotoSeleccionada {
  archivo: File;
  preview: string;
  guardada?: FotografiaResponse;
}

@Component({
  selector: 'app-admin',
  standalone: true,
  imports: [FormsModule],
  templateUrl: './admin.component.html',
  styleUrl: './admin.component.css',
})
export class AdminComponent implements OnDestroy {
  titulo = '';
  categoria = '';
  descripcion = '';

  categorias = [
    'Retrato',
    'Arquitectura',
    'Eventos',
    'Viajes',
    'Deportiva',
    'Producto',
    'Artística',
  ];

  fotos: FotoSeleccionada[] = [];
  errores: string[] = [];

  seleccionarFotos(event: Event): void {
    if (this.subiendo) {
      return;
    }
    const input = event.target as HTMLInputElement;
    const archivos = Array.from(input.files ?? []);

    this.errores = [];

    for (const archivo of archivos) {
      const formatosPermitidos = ['image/jpeg', 'image/png', 'image/webp'];

      if (!formatosPermitidos.includes(archivo.type)) {
        this.errores.push(`${archivo.name}: utiliza JPG, PNG o WebP.`);
        continue;
      }

      if (archivo.size > 10 * 1024 * 1024) {
        this.errores.push(`${archivo.name}: supera el máximo de 10 MB.`);
        continue;
      }

      this.fotos.push({
        archivo,
        preview: URL.createObjectURL(archivo),
      });
    }

    input.value = '';
  }

  eliminarFoto(indice: number): void {
    if (this.subiendo || this.fotos[indice].guardada) {
      return;
    }
    URL.revokeObjectURL(this.fotos[indice].preview);
    this.fotos.splice(indice, 1);
  }

  ngOnDestroy(): void {
    this.fotos.forEach((foto) => {
      URL.revokeObjectURL(foto.preview);
    });
  }
  private readonly auth = inject(AuthService);
  private readonly router = inject(Router);

  cerrandoSesion = false;
  errorSesion = '';

  cerrarSesion(): void {
    if (this.cerrandoSesion) {
      return;
    }

    this.cerrandoSesion = true;
    this.errorSesion = '';

    this.auth
      .cerrarSesion()
      .pipe(finalize(() => (this.cerrandoSesion = false)))
      .subscribe({
        next: () => {
          void this.router.navigateByUrl('/acceso');
        },
        error: (error: HttpErrorResponse) => {
          if (error.status === 401) {
            void this.router.navigateByUrl('/acceso');
            return;
          }

          this.errorSesion =
            'No se ha podido cerrar la sesión. Inténtalo de nuevo.';
        },
      });
  }
  private readonly reportajeService = inject(ReportajeService);

  guardando = false;
  reportajeId: number | null = null;
  mensajeGuardado = '';
  errorGuardado = '';

  private readonly categoriasApi: Record<string, Categoria> = {
    Retrato: 'RETRATO',
    Arquitectura: 'ARQUITECTURA',
    Eventos: 'EVENTOS',
    Viajes: 'VIAJES',
    Deportiva: 'DEPORTIVA',
    Producto: 'PRODUCTO',
    Artística: 'ARTISTICA',
  };

  guardarBorrador(): void {
    if (this.guardando || this.reportajeId !== null) {
      return;
    }

    this.mensajeGuardado = '';
    this.errorGuardado = '';

    const categoriaApi = this.categoriasApi[this.categoria];

    if (!this.titulo.trim() || !categoriaApi) {
      this.errorGuardado = 'Introduce el título y selecciona una categoría.';
      return;
    }

    this.guardando = true;

    this.reportajeService
      .crearBorrador({
        titulo: this.titulo.trim(),
        descripcion: this.descripcion.trim(),
        categoria: categoriaApi,
      })
      .pipe(finalize(() => (this.guardando = false)))
      .subscribe({
        next: (reportaje) => {
          this.reportajeId = reportaje.id;
          this.mensajeGuardado = `Borrador #${reportaje.id} guardado. Las fotografías todavía no se han subido.`;
        },
        error: (error: HttpErrorResponse) => {
          if (error.status === 401) {
            this.errorGuardado =
              'Tu sesión ha caducado. Inicia sesión de nuevo.';
          } else if (error.status === 403) {
            this.errorGuardado =
              'No se ha autorizado el guardado. Inténtalo de nuevo.';
          } else if (error.status === 400) {
            this.errorGuardado =
              'Revisa los datos: título de hasta 120 caracteres y descripción de hasta 2000.';
          } else {
            this.errorGuardado =
              'No se pudo confirmar el guardado. Comprueba los reportajes en MySQL antes de volver a intentarlo.';
          }
        },
      });
  }

  subiendo = false;
  mensajeSubida = '';
  errorSubida = '';

  get pendientes(): number {
    return this.fotos.filter((foto) => !foto.guardada).length;
  }

  get totalSubidas(): number {
    return this.fotos.filter((foto) => foto.guardada).length;
  }

  subirFotografias(): void {
    if (
      this.subiendo ||
      this.guardando ||
      this.cerrandoSesion ||
      this.reportajeId === null
    ) {
      return;
    }

    const pendientes = this.fotos.filter((foto) => !foto.guardada);

    if (!pendientes.length) {
      return;
    }

    const reportajeId = this.reportajeId;

    this.subiendo = true;
    this.mensajeSubida = '';
    this.errorSubida = '';

    from(pendientes)
      .pipe(
        concatMap((foto) =>
          this.reportajeService.subirFotografia(reportajeId, foto.archivo).pipe(
            tap((respuesta) => {
              foto.guardada = respuesta;
            }),
          ),
        ),
        finalize(() => (this.subiendo = false)),
      )
      .subscribe({
        complete: () => {
          this.mensajeSubida =
            'Las fotografías se han guardado en el borrador.';
        },
        error: (error: HttpErrorResponse) => {
          if (error.status === 401) {
            this.errorSubida =
              'Tu sesión ha caducado. Las fotos confirmadas ya están guardadas.';
          } else {
            this.errorSubida =
              'La subida se ha detenido. Las fotos confirmadas están guardadas. Si hubo un corte de conexión, comprueba MySQL antes de reintentar para evitar duplicados.';
          }
        },
      });
  }
}
