import {
  Component,
  DestroyRef,
  HostListener,
  inject,
  OnDestroy,
  OnInit,
} from '@angular/core';
import { FormsModule } from '@angular/forms';
import { HttpErrorResponse } from '@angular/common/http';
import { Router } from '@angular/router';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { finalize } from 'rxjs';

import {
  ContenidoInicioRequest,
  ContenidoInicioResponse,
  ContenidoInicioService,
} from '../../core/services/contenido-inicio.service';

@Component({
  selector: 'app-admin-inicio',
  standalone: true,
  imports: [FormsModule],
  templateUrl: './admin-inicio.component.html',
  styleUrl: './admin-inicio.component.css',
})
export class AdminInicioComponent implements OnInit, OnDestroy {
  private readonly servicio = inject(ContenidoInicioService);
  private readonly router = inject(Router);
  private readonly destroyRef = inject(DestroyRef);

  formulario: ContenidoInicioRequest = {
    etiqueta: '',
    titulo: '',
    descripcion: '',
    textoEnlace: '',
  };

  private textosGuardados: ContenidoInicioRequest | null = null;

  cargando = false;
  cargado = false;
  guardandoTextos = false;
  subiendoImagen = false;

  errorCarga = '';
  errorTextos = '';
  errorImagen = '';

  mensajeTextos = '';
  mensajeImagen = '';

  imagenActual = '/images/portada.png';
  archivoImagen: File | null = null;
  previewImagen: string | null = null;

  get ocupado(): boolean {
    return this.cargando || this.guardandoTextos || this.subiendoImagen;
  }

  get textosModificados(): boolean {
    if (!this.textosGuardados) {
      return false;
    }

    return (
      this.formulario.etiqueta !== this.textosGuardados.etiqueta ||
      this.formulario.titulo !== this.textosGuardados.titulo ||
      this.formulario.descripcion !== this.textosGuardados.descripcion ||
      this.formulario.textoEnlace !== this.textosGuardados.textoEnlace
    );
  }

  get hayContenidoSinGuardar(): boolean {
    return this.textosModificados || this.archivoImagen !== null;
  }

  get imagenMostrada(): string {
    return this.previewImagen ?? this.imagenActual;
  }

  ngOnInit(): void {
    this.cargar();
  }

  cargar(): void {
    if (this.ocupado) {
      return;
    }

    if (
      this.hayContenidoSinGuardar &&
      !window.confirm(
        'Hay cambios sin guardar. ¿Quieres descartarlos y volver a cargar Inicio?',
      )
    ) {
      return;
    }

    this.cargando = true;
    this.errorCarga = '';

    this.servicio
      .consultarAdmin()
      .pipe(
        takeUntilDestroyed(this.destroyRef),
        finalize(() => (this.cargando = false)),
      )
      .subscribe({
        next: (contenido) => {
          this.aplicarTextos(contenido);
          this.imagenActual = contenido.imagenUrl || '/images/portada.png';
          this.liberarSeleccion();

          this.cargado = true;
          this.mensajeTextos = '';
          this.mensajeImagen = '';
          this.errorTextos = '';
          this.errorImagen = '';
        },
        error: (error: HttpErrorResponse) => {
          this.errorCarga = this.obtenerError(
            error,
            'No se pudo cargar el contenido de Inicio.',
          );
        },
      });
  }

  guardarTextos(): void {
    if (this.ocupado || !this.cargado || !this.textosModificados) {
      return;
    }

    this.errorTextos = '';
    this.mensajeTextos = '';

    const datos: ContenidoInicioRequest = {
      etiqueta: this.formulario.etiqueta.trim(),
      titulo: this.formulario.titulo.trim(),
      descripcion: this.formulario.descripcion.trim(),
      textoEnlace: this.formulario.textoEnlace.trim(),
    };

    if (!datos.etiqueta || !datos.titulo || !datos.textoEnlace) {
      this.errorTextos =
        'Completa la etiqueta, el título y el texto del enlace.';
      return;
    }

    if (
      datos.etiqueta.length > 80 ||
      datos.titulo.length > 120 ||
      datos.descripcion.length > 500 ||
      datos.textoEnlace.length > 80
    ) {
      this.errorTextos = 'Revisa la longitud de los textos.';
      return;
    }

    this.guardandoTextos = true;

    this.servicio
      .guardar(datos)
      .pipe(
        takeUntilDestroyed(this.destroyRef),
        finalize(() => (this.guardandoTextos = false)),
      )
      .subscribe({
        next: (contenido) => {
          this.aplicarTextos(contenido);
          this.imagenActual = contenido.imagenUrl || '/images/portada.png';

          // La fotografía seleccionada se conserva hasta que se suba.
          this.mensajeTextos =
            'Los textos se han guardado y ya están publicados en Inicio.';
        },
        error: (error: HttpErrorResponse) => {
          this.errorTextos = this.obtenerError(
            error,
            'No se pudo confirmar el guardado. Los textos escritos se conservan.',
          );
        },
      });
  }

  seleccionarImagen(event: Event): void {
    const input = event.target as HTMLInputElement;
    const archivo = input.files?.[0];

    input.value = '';

    if (this.ocupado || !this.cargado || !archivo) {
      return;
    }

    this.errorImagen = '';
    this.mensajeImagen = '';

    const formatos = ['image/jpeg', 'image/png', 'image/webp'];

    if (!formatos.includes(archivo.type)) {
      this.errorImagen = 'Selecciona una imagen JPG, PNG o WebP.';
      return;
    }

    if (archivo.size === 0) {
      this.errorImagen = 'El archivo está vacío.';
      return;
    }

    if (archivo.size > 10 * 1024 * 1024) {
      this.errorImagen = 'La fotografía supera los 10 MB.';
      return;
    }

    this.liberarSeleccion();

    this.archivoImagen = archivo;
    this.previewImagen = URL.createObjectURL(archivo);
  }

  cancelarSeleccion(): void {
    if (this.ocupado) {
      return;
    }

    this.liberarSeleccion();
    this.errorImagen = '';
    this.mensajeImagen = '';
  }

  subirImagen(): void {
    if (this.ocupado || !this.cargado || !this.archivoImagen) {
      return;
    }

    this.errorImagen = '';
    this.mensajeImagen = '';
    this.subiendoImagen = true;

    this.servicio
      .cambiarImagen(this.archivoImagen)
      .pipe(
        takeUntilDestroyed(this.destroyRef),
        finalize(() => (this.subiendoImagen = false)),
      )
      .subscribe({
        next: (contenido) => {
          this.imagenActual = contenido.imagenUrl || '/images/portada.png';
          this.liberarSeleccion();

          /*
           * Solo actualizamos la imagen.
           * Los textos que todavía no se han guardado se conservan.
           */
          this.mensajeImagen =
            'La fotografía se ha actualizado y ya aparece en Inicio.';
        },
        error: (error: HttpErrorResponse) => {
          this.errorImagen = this.obtenerError(
            error,
            'No se pudo confirmar la subida. La fotografía seleccionada se conserva.',
          );
        },
      });
  }

  volver(): void {
    if (this.ocupado) {
      return;
    }

    // El guard de la ruta comprueba los cambios pendientes.
    void this.router.navigateByUrl('/admin');
  }

  puedeSalir(): boolean {
    if (this.ocupado) {
      window.alert('Espera a que termine la operación antes de salir.');
      return false;
    }

    if (!this.hayContenidoSinGuardar) {
      return true;
    }

    return window.confirm(
      'Tienes textos sin guardar o una fotografía pendiente de subir. ¿Quieres salir y descartarlos?',
    );
  }

  @HostListener('window:beforeunload', ['$event'])
  avisarAntesDeCerrar(event: BeforeUnloadEvent): void {
    if (this.hayContenidoSinGuardar || this.ocupado) {
      event.preventDefault();
      event.returnValue = '';
    }
  }

  private aplicarTextos(contenido: ContenidoInicioResponse): void {
    this.formulario = {
      etiqueta: contenido.etiqueta,
      titulo: contenido.titulo,
      descripcion: contenido.descripcion,
      textoEnlace: contenido.textoEnlace,
    };

    this.textosGuardados = { ...this.formulario };
  }

  private liberarSeleccion(): void {
    if (this.previewImagen) {
      URL.revokeObjectURL(this.previewImagen);
    }

    this.previewImagen = null;
    this.archivoImagen = null;
  }

  private obtenerError(
    error: HttpErrorResponse,
    mensajePredeterminado: string,
  ): string {
    switch (error.status) {
      case 401:
        return 'Tu sesión ha caducado. Inicia sesión de nuevo.';
      case 403:
        return 'No se ha autorizado la operación. Inténtalo de nuevo.';
      case 400:
        return 'Revisa los datos o el formato de la fotografía.';
      case 413:
        return 'La fotografía supera el tamaño permitido.';
      default:
        return mensajePredeterminado;
    }
  }

  ngOnDestroy(): void {
    this.liberarSeleccion();
  }
}
