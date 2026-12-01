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
  ContenidoInicioResponse,
  ContenidoInicioService,
} from '../../core/services/contenido-inicio.service';

@Component({
  selector: 'app-inicio',
  standalone: true,
  imports: [RouterLink],
  templateUrl: './inicio.component.html',
  styleUrl: './inicio.component.css',
})
export class InicioComponent implements OnInit {
  private readonly contenidoInicioService = inject(ContenidoInicioService);
  private readonly destroyRef = inject(DestroyRef);

  private readonly imagenPredeterminada = '/images/portada.png';
  private readonly imagenFallida = signal(false);

  readonly contenido = signal<ContenidoInicioResponse>({
    etiqueta: 'FOTOGRAFÍA',
    titulo: 'Eva Gainzarain',
    descripcion: 'Imágenes con identidad propia.',
    textoEnlace: 'Explorar portfolio',
    imagenUrl: null,
  });

  readonly imagenUrl = computed(() => {
    if (this.imagenFallida()) {
      return this.imagenPredeterminada;
    }

    return this.contenido().imagenUrl || this.imagenPredeterminada;
  });

  ngOnInit(): void {
    this.contenidoInicioService
      .consultarPublico()
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: (respuesta) => {
          this.imagenFallida.set(false);
          this.contenido.set(respuesta);
        },
        error: () => {
          // Conserva los valores predeterminados si la API no responde.
        },
      });
  }

  usarImagenPredeterminada(): void {
    this.imagenFallida.set(true);
  }
}
