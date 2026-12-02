import {
  Component,
  computed,
  DestroyRef,
  inject,
  OnInit,
  signal,
} from '@angular/core';
import { RouterLink } from '@angular/router';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';

import {
  ContenidoSobreMiResponse,
  ContenidoSobreMiService,
} from '../../core/services/contenido-sobre-mi.service';

@Component({
  selector: 'app-sobre-mi',
  standalone: true,
  imports: [RouterLink],
  templateUrl: './sobre-mi.component.html',
  styleUrl: './sobre-mi.component.css',
})
export class SobreMiComponent implements OnInit {
  private readonly servicio = inject(ContenidoSobreMiService);
  private readonly destroyRef = inject(DestroyRef);
  private readonly imagenFallida = signal(false);

  readonly contenido = signal<ContenidoSobreMiResponse>({
    nombre: 'Eva',
    apellidos: 'Gainzarain',
    detalle: 'FOTÓGRAFA · GALICIA',
    titulo: 'Imágenes con',
    tituloDestacado: 'identidad propia.',
    introduccion:
      'Soy fotógrafa especializada en crear imágenes con identidad propia.',
    descripcion:
      'Mi trabajo se caracteriza por una estética cuidada, atención al detalle y una narrativa visual clara. Cada proyecto es una oportunidad para contar una historia única.',
    textoEnlace: 'Hablemos de tu proyecto',
    textoAlternativo: 'Retrato de Eva Gainzarain',
    imagenUrl: null,
  });

  readonly imagenUrl = computed(() => {
    if (this.imagenFallida()) {
      return null;
    }

    return this.contenido().imagenUrl;
  });

  readonly nombreCompleto = computed(() => {
    const contenido = this.contenido();

    return `${contenido.nombre} ${contenido.apellidos}`.trim();
  });

  readonly monograma = computed(() => {
    const contenido = this.contenido();

    const nombre = contenido.nombre.trim().charAt(0);
    const apellido = contenido.apellidos.trim().charAt(0);

    return `${nombre}${apellido}.`.toLowerCase();
  });

  readonly especialidades = [
    'Retrato',
    'Arquitectura',
    'Eventos',
    'Viajes',
    'Deportiva',
    'Producto',
    'Artística',
  ];

  ngOnInit(): void {
    this.servicio
      .consultarPublico()
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: (respuesta) => {
          this.imagenFallida.set(false);
          this.contenido.set(respuesta);
        },
        error: () => {
          // Conserva el contenido predeterminado si la API no responde.
        },
      });
  }

  mostrarMonograma(): void {
    this.imagenFallida.set(true);
  }
}
