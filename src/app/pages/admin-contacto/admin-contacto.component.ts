import {
  Component,
  DestroyRef,
  HostListener,
  inject,
  OnInit,
} from '@angular/core';
import { FormsModule } from '@angular/forms';
import { HttpErrorResponse } from '@angular/common/http';
import { Router } from '@angular/router';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { finalize } from 'rxjs';

import {
  ContenidoContactoRequest,
  ContenidoContactoResponse,
  ContenidoContactoService,
} from '../../core/services/contenido-contacto.service';

@Component({
  selector: 'app-admin-contacto',
  standalone: true,
  imports: [FormsModule],
  templateUrl: './admin-contacto.component.html',
  styleUrl: './admin-contacto.component.css',
})
export class AdminContactoComponent implements OnInit {
  private readonly servicio = inject(ContenidoContactoService);
  private readonly router = inject(Router);
  private readonly destroyRef = inject(DestroyRef);

  formulario: ContenidoContactoRequest = {
    titulo: '',
    tituloDestacado: '',
    introduccion: '',
    email: '',
    telefono: '',
    instagram: '',
    detalleEmail: '',
    detalleTelefono: '',
    detalleInstagram: '',
    firma: '',
    detallePie: '',
  };

  private contenidoGuardado: ContenidoContactoRequest | null = null;

  private readonly limites: Record<
    keyof ContenidoContactoRequest,
    number
  > = {
    titulo: 120,
    tituloDestacado: 160,
    introduccion: 500,
    email: 254,
    telefono: 30,
    instagram: 30,
    detalleEmail: 200,
    detalleTelefono: 200,
    detalleInstagram: 200,
    firma: 120,
    detallePie: 120,
  };

  cargando = false;
  cargado = false;
  guardando = false;

  errorCarga = '';
  errorGuardado = '';
  mensajeGuardado = '';

  get ocupado(): boolean {
    return this.cargando || this.guardando;
  }

  get hayContenidoSinGuardar(): boolean {
    const guardado = this.contenidoGuardado;

    if (!guardado) {
      return false;
    }

    return (
      Object.keys(this.formulario) as (keyof ContenidoContactoRequest)[]
    ).some(
      (campo) => this.formulario[campo] !== guardado[campo],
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
        'Hay cambios sin guardar. ¿Quieres descartarlos y volver a cargar Contacto?',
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
          this.aplicarContenido(contenido);
          this.cargado = true;
          this.errorGuardado = '';
          this.mensajeGuardado = '';
        },
        error: (error: HttpErrorResponse) => {
          this.errorCarga = this.obtenerError(
            error,
            'No se pudo cargar el contenido de Contacto.',
          );
        },
      });
  }

  guardar(): void {
    if (
      this.ocupado ||
      !this.cargado ||
      !this.hayContenidoSinGuardar
    ) {
      return;
    }

    this.errorGuardado = '';
    this.mensajeGuardado = '';

    const datos: ContenidoContactoRequest = {
      ...this.formulario,
    };

    for (
      const campo of Object.keys(datos) as (keyof ContenidoContactoRequest)[]
    ) {
      datos[campo] = datos[campo].trim();

      if (datos[campo].length > this.limites[campo]) {
        this.errorGuardado =
          'Uno de los campos supera la longitud permitida.';
        return;
      }
    }

    if (
      !datos.titulo ||
      !datos.tituloDestacado ||
      !datos.email ||
      !datos.telefono ||
      !datos.instagram ||
      !datos.firma
    ) {
      this.errorGuardado =
        'Completa las dos partes del título, el correo, el teléfono, Instagram y la firma.';
      return;
    }

    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(datos.email)) {
      this.errorGuardado =
        'Introduce una dirección de correo válida.';
      return;
    }

    if (
      !/^\+?(?:[ ()-]*[0-9]){7,15}[ ()-]*$/.test(datos.telefono)
    ) {
      this.errorGuardado =
        'Introduce un teléfono de entre 7 y 15 dígitos. Puedes utilizar + al principio, espacios, paréntesis y guiones.';
      return;
    }

    if (!/^[A-Za-z0-9._]{1,30}$/.test(datos.instagram)) {
      this.errorGuardado =
        'Introduce el usuario de Instagram sin @ ni URL. Solo admite letras, números, puntos y guiones bajos.';
      return;
    }

    this.guardando = true;

    this.servicio
      .guardar(datos)
      .pipe(
        takeUntilDestroyed(this.destroyRef),
        finalize(() => (this.guardando = false)),
      )
      .subscribe({
        next: (contenido) => {
          this.aplicarContenido(contenido);
          this.mensajeGuardado =
            'Los cambios se han guardado y ya aparecen en Contacto.';
        },
        error: (error: HttpErrorResponse) => {
          this.errorGuardado = this.obtenerError(
            error,
            'No se pudo confirmar el guardado. Los datos escritos se conservan.',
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
      window.alert(
        'Espera a que termine la operación antes de salir.',
      );
      return false;
    }

    if (!this.hayContenidoSinGuardar) {
      return true;
    }

    return window.confirm(
      'Tienes cambios sin guardar. ¿Quieres salir y descartarlos?',
    );
  }

  @HostListener('window:beforeunload', ['$event'])
  avisarAntesDeCerrar(event: BeforeUnloadEvent): void {
    if (this.hayContenidoSinGuardar || this.ocupado) {
      event.preventDefault();
      event.returnValue = '';
    }
  }

  private aplicarContenido(
    contenido: ContenidoContactoResponse,
  ): void {
    this.formulario = {
      titulo: contenido.titulo,
      tituloDestacado: contenido.tituloDestacado,
      introduccion: contenido.introduccion,
      email: contenido.email,
      telefono: contenido.telefono,
      instagram: contenido.instagram,
      detalleEmail: contenido.detalleEmail,
      detalleTelefono: contenido.detalleTelefono,
      detalleInstagram: contenido.detalleInstagram,
      firma: contenido.firma,
      detallePie: contenido.detallePie,
    };

    this.contenidoGuardado = { ...this.formulario };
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
        return 'Revisa los textos, el correo, el teléfono y el usuario de Instagram.';
      default:
        return mensajePredeterminado;
    }
  }
}