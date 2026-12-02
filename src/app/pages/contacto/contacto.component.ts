import {
  Component,
  computed,
  DestroyRef,
  inject,
  OnInit,
  signal,
} from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';

import {
  ContenidoContactoResponse,
  ContenidoContactoService,
} from '../../core/services/contenido-contacto.service';

@Component({
  selector: 'app-contacto',
  standalone: true,
  imports: [],
  templateUrl: './contacto.component.html',
  styleUrl: './contacto.component.css',
})
export class ContactoComponent implements OnInit {
  private readonly servicio = inject(ContenidoContactoService);
  private readonly destroyRef = inject(DestroyRef);

  readonly contenido = signal<ContenidoContactoResponse>({
    titulo: 'Cada historia empieza',
    tituloDestacado: 'con una conversación.',
    introduccion: 'Cuéntame qué tienes en mente.',
    email: 'evagainza@hotmail.com',
    telefono: '+34 604 06 61 49',
    instagram: 'gainzaphoto',
    detalleEmail: 'Hablemos de tu próximo proyecto',
    detalleTelefono: 'Una conversación para empezar',
    detalleInstagram: 'Mi fotografía en Instagram',
    firma: 'Eva Gainzarain',
    detallePie: 'FOTOGRAFÍA · GALICIA',
  });

  readonly enlaceEmail = computed(() => 'mailto:' + this.contenido().email);

  readonly enlaceTelefono = computed(() => {
    const telefono = this.contenido().telefono.replace(/[^0-9+]/g, '');

    return 'tel:' + telefono;
  });

  readonly enlaceInstagram = computed(
    () =>
      'https://www.instagram.com/' +
      encodeURIComponent(this.contenido().instagram) +
      '/',
  );

  ngOnInit(): void {
    this.servicio
      .consultarPublico()
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: (respuesta) => {
          this.contenido.set(respuesta);
        },
        error: () => {
          // Conserva los valores predeterminados si la API no responde.
        },
      });
  }
}
