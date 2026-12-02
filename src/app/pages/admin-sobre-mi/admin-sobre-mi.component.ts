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
  ContenidoSobreMiRequest,
  ContenidoSobreMiResponse,
  ContenidoSobreMiService,
} from '../../core/services/contenido-sobre-mi.service';

@Component({
  selector: 'app-admin-sobre-mi',
  standalone: true,
  imports: [FormsModule],
  templateUrl: './admin-sobre-mi.component.html',
  styleUrl: './admin-sobre-mi.component.css',
})
export class AdminSobreMiComponent implements OnInit, OnDestroy {
  private readonly servicio = inject(ContenidoSobreMiService);
  private readonly router = inject(Router);
  private readonly destroyRef = inject(DestroyRef);

  formulario: ContenidoSobreMiRequest = {
    nombre: '',
    apellidos: '',
    detalle: '',
    titulo: '',
    tituloDestacado: '',
    introduccion: '',
    descripcion: '',
    textoEnlace: '',
    textoAlternativo: '',
  };

  private textosGuardados: ContenidoSobreMiRequest | null = null;

  private readonly limites: Record<keyof ContenidoSobreMiRequest, number> = {
    nombre: 80,
    apellidos: 120,
    detalle: 120,
    titulo: 120,
    tituloDestacado: 160,
    introduccion: 1000,
    descripcion: 4000,
    textoEnlace: 80,
    textoAlternativo: 300,
  };

  cargando = false;
  cargado = false;
  guardandoTextos = false;
  subiendoImagen = false;

  errorCarga = '';
  errorTextos = '';
  errorImagen = '';

  mensajeTextos = '';
  mensajeImagen = '';

  imagenActual: string | null = null;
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
      Object.keys(this.formulario) as (keyof ContenidoSobreMiRequest)[]
    ).some((campo) => this.formulario[campo] !== this.textosGuardados![campo]);
  }

  get hayContenidoSinGuardar(): boolean {
    return this.textosModificados || this.archivoImagen !== null;
  }

  get imagenMostrada(): string | null {
    return this.previewImagen ?? this.imagenActual;
  }

  get monograma(): string {
    return (
      (
        this.formulario.nombre.trim().charAt(0) +
        this.formulario.apellidos.trim().charAt(0)
      ).toLowerCase() + '.'
    );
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
        'Hay cambios sin guardar. ¿Quieres descartarlos y volver a cargar Sobre mí?',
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
          this.imagenActual = contenido.imagenUrl;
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
            'No se pudo cargar el contenido de Sobre mí.',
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

    const datos: ContenidoSobreMiRequest = {
      ...this.formulario,
    };

    for (const campo of Object.keys(
      datos,
    ) as (keyof ContenidoSobreMiRequest)[]) {
      datos[campo] = datos[campo].trim();

      if (datos[campo].length > this.limites[campo]) {
        this.errorTextos = 'Uno de los textos supera la longitud permitida.';
        return;
      }
    }

    if (
      !datos.nombre ||
      !datos.apellidos ||
      !datos.detalle ||
      !datos.titulo ||
      !datos.tituloDestacado ||
      !datos.textoEnlace
    ) {
      this.errorTextos =
        'Completa el nombre, los apellidos, el detalle, las dos partes del título y el texto del botón.';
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
          this.imagenActual = contenido.imagenUrl;

          // Conserva cualquier fotografía pendiente de subir.
          this.mensajeTextos =
            'Los textos se han guardado y ya aparecen en Sobre mí.';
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
          this.imagenActual = contenido.imagenUrl;
          this.liberarSeleccion();

          // No sobrescribe los textos que todavía no se han guardado.
          this.mensajeImagen =
            'La fotografía se ha actualizado y ya aparece en Sobre mí.';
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

  private aplicarTextos(contenido: ContenidoSobreMiResponse): void {
    this.formulario = {
      nombre: contenido.nombre,
      apellidos: contenido.apellidos,
      detalle: contenido.detalle,
      titulo: contenido.titulo,
      tituloDestacado: contenido.tituloDestacado,
      introduccion: contenido.introduccion,
      descripcion: contenido.descripcion,
      textoEnlace: contenido.textoEnlace,
      textoAlternativo: contenido.textoAlternativo,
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
        return 'Revisa los textos o el formato de la fotografía.';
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
