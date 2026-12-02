import { Component, DestroyRef, inject, signal } from '@angular/core';
import { HttpErrorResponse } from '@angular/common/http';
import { Router, RouterLink } from '@angular/router';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { finalize } from 'rxjs';

import { AuthService } from '../../core/services/auth.service';

@Component({
  selector: 'app-panel-admin',
  standalone: true,
  imports: [RouterLink],
  templateUrl: './panel-admin.component.html',
  styleUrl: './panel-admin.component.css',
})
export class PanelAdminComponent {
  private readonly auth = inject(AuthService);
  private readonly router = inject(Router);
  private readonly destroyRef = inject(DestroyRef);

  private salidaAutorizada = false;

  readonly cerrandoSesion = signal(false);
  readonly errorSesion = signal('');

  readonly secciones = [
    {
      numero: '01',
      titulo: 'Reportajes',
      descripcion:
        'Crea nuevas historias, organiza tus fotografías y publica tus trabajos.',
      accion: 'Gestionar reportajes',
      ruta: '/admin/reportajes',
    },
    {
      numero: '02',
      titulo: 'Inicio',
      descripcion:
        'Elige la fotografía y los textos que dan la bienvenida a tu web.',
      accion: 'Editar Inicio',
      ruta: '/admin/inicio',
    },
    {
      numero: '03',
      titulo: 'Sobre mí',
      descripcion:
        'Actualiza tu presentación, tu biografía y la fotografía que te representa.',
      accion: 'Editar Sobre mí',
      ruta: '/admin/sobre-mi',
    },
    {
      numero: '04',
      titulo: 'Contacto',
      descripcion:
        'Mantén al día tu correo, tu teléfono, Instagram y los textos de contacto.',
      accion: 'Editar Contacto',
      ruta: '/admin/contacto',
    },
  ];

  abrir(ruta: string): void {
    if (this.cerrandoSesion()) {
      return;
    }

    void this.router.navigateByUrl(ruta);
  }

  puedeSalir(): boolean {
    return this.salidaAutorizada || !this.cerrandoSesion();
  }

  cerrarSesion(): void {
    if (this.cerrandoSesion()) {
      return;
    }

    this.cerrandoSesion.set(true);
    this.errorSesion.set('');

    this.auth
      .cerrarSesion()
      .pipe(
        takeUntilDestroyed(this.destroyRef),
        finalize(() => this.cerrandoSesion.set(false)),
      )
      .subscribe({
        next: () => {
          this.salidaAutorizada = true;
          void this.router.navigateByUrl('/acceso');
        },
        error: (error: HttpErrorResponse) => {
          if (error.status === 401) {
            this.salidaAutorizada = true;
            void this.router.navigateByUrl('/acceso');
            return;
          }

          this.errorSesion.set(
            'No se ha podido cerrar la sesión. Inténtalo de nuevo.',
          );
        },
      });
  }
}
