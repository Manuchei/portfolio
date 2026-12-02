import {
  Component,
  HostListener,
  inject,
  OnDestroy,
  OnInit,
} from '@angular/core';
import { FormsModule } from '@angular/forms';
import { Router } from '@angular/router';
import { HttpErrorResponse } from '@angular/common/http';
import { concatMap, finalize, from, tap } from 'rxjs';

import { AuthService } from '../../core/services/auth.service';
import {
  Categoria,
  FotografiaResponse,
  ReportajeResponse,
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
export class AdminComponent implements OnInit, OnDestroy {
  private readonly auth = inject(AuthService);
  private readonly router = inject(Router);
  private readonly reportajeService = inject(ReportajeService);

  vista: 'lista' | 'editor' = 'lista';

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

  private readonly categoriasApi: Record<string, Categoria> = {
    Retrato: 'RETRATO',
    Arquitectura: 'ARQUITECTURA',
    Eventos: 'EVENTOS',
    Viajes: 'VIAJES',
    Deportiva: 'DEPORTIVA',
    Producto: 'PRODUCTO',
    Artística: 'ARTISTICA',
  };

  private detallesGuardados = {
    titulo: '',
    categoria: '',
    descripcion: '',
  };

  private salidaAutorizada = false;
  private versionBorradores = 0;
  private versionPublicados = 0;

  fotos: FotoSeleccionada[] = [];
  fotosRecuperadas: FotografiaResponse[] = [];
  errores: string[] = [];

  textosAlternativos: Record<number, string> = {};
  guardandoTextoAlternativo = false;
  mensajeTextoAlternativo = '';
  errorTextoAlternativo = '';

  borradores: ReportajeResponse[] = [];
  cargandoBorradores = false;
  abriendoBorrador = false;
  errorBorradores = '';

  eliminandoReportajeId: number | null = null;
  mensajeEliminacionReportaje = '';
  errorEliminacionReportaje = '';

  publicados: ReportajeResponse[] = [];
  cargandoPublicados = false;
  retirandoPublicacion = false;
  errorPublicados = '';
  mensajeRetirada = '';

  cerrandoSesion = false;
  errorSesion = '';

  guardando = false;
  reportajeId: number | null = null;
  mensajeGuardado = '';
  errorGuardado = '';

  subiendo = false;
  mensajeSubida = '';
  errorSubida = '';

  cambiandoPortada = false;
  mensajePortada = '';
  errorPortada = '';

  eliminandoFotografia = false;
  mensajeEliminacion = '';
  errorEliminacion = '';

  ordenandoFotografias = false;
  mensajeOrden = '';
  errorOrden = '';

  publicando = false;
  mensajePublicacion = '';
  errorPublicacion = '';

  get ocupado(): boolean {
    return (
      this.guardando ||
      this.subiendo ||
      this.cerrandoSesion ||
      this.abriendoBorrador ||
      this.cambiandoPortada ||
      this.publicando ||
      this.retirandoPublicacion ||
      this.eliminandoFotografia ||
      this.ordenandoFotografias ||
      this.guardandoTextoAlternativo ||
      this.eliminandoReportajeId !== null
    );
  }

  get pendientes(): number {
    return this.fotos.filter((foto) => !foto.guardada).length;
  }

  get totalSubidas(): number {
    return (
      this.fotosRecuperadas.length +
      this.fotos.filter((foto) => foto.guardada).length
    );
  }

  get detallesModificados(): boolean {
    return (
      this.titulo !== this.detallesGuardados.titulo ||
      this.categoria !== this.detallesGuardados.categoria ||
      this.descripcion !== this.detallesGuardados.descripcion
    );
  }

  get hayTextosAlternativosSinGuardar(): boolean {
    return this.obtenerFotografiasGuardadas().some((foto) =>
      this.textoAlternativoModificado(foto),
    );
  }

  get hayContenidoSinGuardar(): boolean {
    return (
      this.detallesModificados ||
      this.pendientes > 0 ||
      this.hayTextosAlternativosSinGuardar
    );
  }

  ngOnInit(): void {
    this.cargarBorradores();
    this.cargarPublicados();
  }

  cargarBorradores(): void {
    if (this.cargandoBorradores || this.cerrandoSesion) {
      return;
    }

    const version = this.versionBorradores;
    this.cargandoBorradores = true;
    this.errorBorradores = '';

    this.reportajeService
      .listarBorradores()
      .pipe(
        finalize(() => {
          this.cargandoBorradores = false;

          if (version !== this.versionBorradores) {
            this.cargarBorradores();
          }
        }),
      )
      .subscribe({
        next: (borradores) => {
          if (version === this.versionBorradores) {
            this.borradores = borradores;
          }
        },
        error: (error: HttpErrorResponse) => {
          if (version !== this.versionBorradores) {
            return;
          }

          this.errorBorradores =
            error.status === 401
              ? 'Tu sesión ha caducado. Inicia sesión de nuevo.'
              : 'No se pudieron cargar los borradores.';
        },
      });
  }

  cargarPublicados(): void {
    if (this.cargandoPublicados || this.cerrandoSesion) {
      return;
    }

    const version = this.versionPublicados;
    this.cargandoPublicados = true;
    this.errorPublicados = '';

    this.reportajeService
      .listarPublicadosAdmin()
      .pipe(
        finalize(() => {
          this.cargandoPublicados = false;

          if (version !== this.versionPublicados) {
            this.cargarPublicados();
          }
        }),
      )
      .subscribe({
        next: (publicados) => {
          if (version === this.versionPublicados) {
            this.publicados = publicados;
          }
        },
        error: (error: HttpErrorResponse) => {
          if (version !== this.versionPublicados) {
            return;
          }

          this.errorPublicados =
            error.status === 401
              ? 'Tu sesión ha caducado. Inicia sesión de nuevo.'
              : 'No se pudieron cargar los reportajes publicados.';
        },
      });
  }

  abrirBorrador(borrador: ReportajeResponse): void {
    if (this.ocupado) {
      return;
    }

    if (
      this.hayContenidoSinGuardar &&
      !window.confirm(
        'Hay contenido sin guardar. ¿Quieres descartarlo y abrir este borrador?',
      )
    ) {
      return;
    }

    this.abriendoBorrador = true;
    this.errorBorradores = '';

    this.reportajeService
      .listarFotografias(borrador.id)
      .pipe(finalize(() => (this.abriendoBorrador = false)))
      .subscribe({
        next: (fotografias) => {
          this.limpiarEditor();
          this.fotosRecuperadas = this.ordenarLista(fotografias);
          this.aplicarReportaje(borrador);
          this.vista = 'editor';

          this.mensajePublicacion = '';
          this.errorPublicacion = '';
          this.mensajeRetirada = '';
          this.mensajeGuardado = `Borrador #${borrador.id} recuperado.`;
        },
        error: (error: HttpErrorResponse) => {
          this.errorBorradores =
            error.status === 401
              ? 'Tu sesión ha caducado. Inicia sesión de nuevo.'
              : 'No se pudo abrir el borrador. El contenido actual se conserva.';
        },
      });
  }

  nuevoReportaje(): void {
    if (this.ocupado) {
      return;
    }

    if (
      this.hayContenidoSinGuardar &&
      !window.confirm(
        'Hay contenido sin guardar. ¿Quieres descartarlo y crear un nuevo reportaje?',
      )
    ) {
      return;
    }

    this.limpiarEditor();
    this.vista = 'editor';
    this.mensajePublicacion = '';
    this.errorPublicacion = '';
    this.mensajeRetirada = '';
  }

  volverALista(): void {
    if (this.ocupado) {
      return;
    }

    if (
      this.hayContenidoSinGuardar &&
      !window.confirm(
        'Hay contenido sin guardar. ¿Quieres descartarlo y volver a tus reportajes?',
      )
    ) {
      return;
    }

    this.limpiarEditor();
    this.errorPublicacion = '';
    this.vista = 'lista';
  }

  eliminarBorrador(borrador: ReportajeResponse): void {
    if (this.ocupado) {
      return;
    }

    this.mensajeEliminacionReportaje = '';
    this.errorEliminacionReportaje = '';

    if (borrador.publicado) {
      this.errorEliminacionReportaje =
        'Retira la publicación antes de eliminar el reportaje.';
      return;
    }

    const esBorradorAbierto = this.reportajeId === borrador.id;

    const avisoPendientes =
      esBorradorAbierto && this.hayContenidoSinGuardar
        ? '\nTambién se descartará el contenido sin guardar de este borrador.'
        : '';

    if (
      !window.confirm(
        `¿Quieres eliminar definitivamente "${borrador.titulo}" y todas sus fotografías? Esta acción no se puede deshacer.${avisoPendientes}`,
      )
    ) {
      return;
    }

    this.eliminandoReportajeId = borrador.id;

    this.reportajeService
      .eliminarBorrador(borrador.id)
      .pipe(finalize(() => (this.eliminandoReportajeId = null)))
      .subscribe({
        next: () => {
          this.versionBorradores++;
          this.versionPublicados++;

          this.borradores = this.borradores.filter(
            (item) => item.id !== borrador.id,
          );

          this.publicados = this.publicados.filter(
            (item) => item.id !== borrador.id,
          );

          if (esBorradorAbierto) {
            this.limpiarEditor();
            this.vista = 'lista';
            this.errorPublicacion = '';
          }

          this.mensajePublicacion = '';
          this.mensajeRetirada = '';
          this.mensajeEliminacionReportaje = `El reportaje "${borrador.titulo}" se ha eliminado.`;

          this.cargarBorradores();
          this.cargarPublicados();
        },
        error: (error: HttpErrorResponse) => {
          switch (error.status) {
            case 401:
              this.errorEliminacionReportaje =
                'Tu sesión ha caducado. Inicia sesión de nuevo.';
              break;
            case 403:
              this.errorEliminacionReportaje =
                'No se ha autorizado la eliminación. Inténtalo de nuevo.';
              break;
            case 404:
              this.errorEliminacionReportaje =
                'El reportaje ya no existe. El contenido del editor se conserva.';

              this.versionBorradores++;
              this.versionPublicados++;
              this.cargarBorradores();
              this.cargarPublicados();
              break;
            case 409:
              this.errorEliminacionReportaje =
                'El reportaje está publicado. Retira su publicación antes de eliminarlo.';

              this.versionBorradores++;
              this.versionPublicados++;
              this.cargarBorradores();
              this.cargarPublicados();
              break;
            default:
              this.errorEliminacionReportaje =
                'No se pudo confirmar la eliminación. Actualiza las listas para comprobar su estado antes de reintentar.';
          }
        },
      });
  }

  seleccionarFotos(event: Event): void {
    if (this.ocupado) {
      return;
    }

    const input = event.target as HTMLInputElement;
    const archivos = Array.from(input.files ?? []);
    const formatosPermitidos = ['image/jpeg', 'image/png', 'image/webp'];

    this.errores = [];
    this.mensajeSubida = '';
    this.errorPublicacion = '';

    for (const archivo of archivos) {
      if (!formatosPermitidos.includes(archivo.type)) {
        this.errores.push(`${archivo.name}: utiliza JPG, PNG o WebP.`);
        continue;
      }

      if (archivo.size === 0) {
        this.errores.push(`${archivo.name}: el archivo está vacío.`);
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
    const foto = this.fotos[indice];

    if (!foto || this.ocupado || foto.guardada) {
      return;
    }

    URL.revokeObjectURL(foto.preview);
    this.fotos.splice(indice, 1);
    this.mensajeSubida = '';
    this.errorPublicacion = '';
  }

  textoAlternativoActual(fotografia: FotografiaResponse): string {
    return (
      this.textosAlternativos[fotografia.id] ??
      fotografia.textoAlternativo ??
      ''
    );
  }

  textoAlternativoModificado(fotografia: FotografiaResponse): boolean {
    return (
      this.textoAlternativoActual(fotografia) !==
      (fotografia.textoAlternativo ?? '')
    );
  }

  guardarTextoAlternativo(fotografia: FotografiaResponse): void {
    if (
      this.ocupado ||
      this.reportajeId === null ||
      fotografia.reportajeId !== this.reportajeId ||
      !this.textoAlternativoModificado(fotografia)
    ) {
      return;
    }

    this.limpiarMensajesFotografias();

    const texto = this.textoAlternativoActual(fotografia);

    if (texto.length > 300) {
      this.errorTextoAlternativo =
        'El texto alternativo admite hasta 300 caracteres.';
      return;
    }

    this.guardandoTextoAlternativo = true;

    this.reportajeService
      .actualizarTextoAlternativo(this.reportajeId, fotografia.id, texto)
      .pipe(finalize(() => (this.guardandoTextoAlternativo = false)))
      .subscribe({
        next: (actualizada) => {
          this.fotosRecuperadas = this.fotosRecuperadas.map((foto) =>
            foto.id === actualizada.id ? actualizada : foto,
          );

          for (const foto of this.fotos) {
            if (foto.guardada?.id === actualizada.id) {
              foto.guardada = actualizada;
            }
          }

          delete this.textosAlternativos[actualizada.id];

          this.errorPublicacion = '';
          this.mensajeTextoAlternativo = `Texto alternativo de "${actualizada.nombreOriginal}" guardado.`;
        },
        error: (error: HttpErrorResponse) => {
          switch (error.status) {
            case 401:
              this.errorTextoAlternativo =
                'Tu sesión ha caducado. Inicia sesión de nuevo.';
              break;
            case 403:
              this.errorTextoAlternativo =
                'No se ha autorizado el guardado del texto.';
              break;
            case 400:
              this.errorTextoAlternativo =
                'Revisa el texto: admite hasta 300 caracteres.';
              break;
            case 404:
              this.errorTextoAlternativo =
                'La fotografía ya no existe. Vuelve a abrir el borrador.';
              break;
            case 409:
              this.errorTextoAlternativo =
                'Vuelve el reportaje a borrador antes de editar el texto.';
              break;
            default:
              this.errorTextoAlternativo =
                'No se pudo confirmar el guardado. El texto escrito se conserva.';
          }
        },
      });
  }

  eliminarFotografiaGuardada(fotografia: FotografiaResponse): void {
    if (
      this.ocupado ||
      this.reportajeId === null ||
      fotografia.reportajeId !== this.reportajeId
    ) {
      return;
    }

    if (
      !window.confirm(
        `¿Quieres eliminar "${fotografia.nombreOriginal}" del borrador? Esta acción no se puede deshacer.`,
      )
    ) {
      return;
    }

    this.limpiarMensajesFotografias();
    this.eliminandoFotografia = true;

    this.reportajeService
      .eliminarFotografia(this.reportajeId, fotografia.id)
      .pipe(finalize(() => (this.eliminandoFotografia = false)))
      .subscribe({
        next: (fotografias) => {
          this.aplicarFotografiasGuardadas(fotografias);
          this.errorPublicacion = '';

          this.mensajeEliminacion = fotografias.length
            ? 'Fotografía eliminada. La portada y el orden están actualizados.'
            : 'Fotografía eliminada. El borrador ya no tiene fotografías.';
        },
        error: (error: HttpErrorResponse) => {
          switch (error.status) {
            case 401:
              this.errorEliminacion =
                'Tu sesión ha caducado. Inicia sesión de nuevo.';
              break;
            case 403:
              this.errorEliminacion =
                'No se ha autorizado el borrado. Inténtalo de nuevo.';
              break;
            case 404:
              this.errorEliminacion =
                'El reportaje o la fotografía ya no existen. Vuelve a abrir el borrador.';
              break;
            case 409:
              this.errorEliminacion =
                'El reportaje está publicado. Vuelve a borrador antes de eliminar fotografías.';
              break;
            default:
              this.errorEliminacion =
                'No se pudo confirmar el borrado. Vuelve a abrir el borrador para comprobar sus fotografías antes de reintentar.';
          }
        },
      });
  }

  puedeMover(
    fotografia: FotografiaResponse,
    direccion: 'ANTES' | 'DESPUES',
  ): boolean {
    if (fotografia.reportajeId !== this.reportajeId) {
      return false;
    }

    const fotografias = this.obtenerFotografiasGuardadas();
    const indice = fotografias.findIndex((foto) => foto.id === fotografia.id);

    if (indice === -1) {
      return false;
    }

    return direccion === 'ANTES' ? indice > 0 : indice < fotografias.length - 1;
  }

  moverFotografia(
    fotografia: FotografiaResponse,
    direccion: 'ANTES' | 'DESPUES',
  ): void {
    if (
      this.ocupado ||
      this.reportajeId === null ||
      !this.puedeMover(fotografia, direccion)
    ) {
      return;
    }

    this.limpiarMensajesFotografias();
    this.ordenandoFotografias = true;

    this.reportajeService
      .moverFotografia(this.reportajeId, fotografia.id, direccion)
      .pipe(finalize(() => (this.ordenandoFotografias = false)))
      .subscribe({
        next: (fotografias) => {
          this.aplicarFotografiasGuardadas(fotografias);
          this.mensajeOrden = 'Orden de las fotografías actualizado.';
        },
        error: (error: HttpErrorResponse) => {
          switch (error.status) {
            case 401:
              this.errorOrden =
                'Tu sesión ha caducado. Inicia sesión de nuevo.';
              break;
            case 403:
              this.errorOrden = 'No se ha autorizado el cambio de orden.';
              break;
            case 404:
              this.errorOrden =
                'El reportaje o la fotografía ya no existen. Vuelve a abrir el borrador.';
              break;
            case 409:
              this.errorOrden =
                'Vuelve el reportaje a borrador antes de ordenar las fotografías.';
              break;
            default:
              this.errorOrden =
                'No se pudo confirmar el cambio. Vuelve a abrir el borrador para comprobar el orden antes de reintentar.';
          }
        },
      });
  }

  guardarBorrador(): void {
    if (this.ocupado) {
      return;
    }

    this.mensajeGuardado = '';
    this.errorGuardado = '';
    this.errorPublicacion = '';

    const categoriaApi = this.categoriasApi[this.categoria];
    const titulo = this.titulo.trim();
    const descripcion = this.descripcion.trim();

    if (!titulo || !categoriaApi) {
      this.errorGuardado = 'Introduce el título y selecciona una categoría.';
      return;
    }

    if (titulo.length > 120 || descripcion.length > 2000) {
      this.errorGuardado =
        'El título admite hasta 120 caracteres y la descripción hasta 2000.';
      return;
    }

    const datos = {
      titulo,
      descripcion,
      categoria: categoriaApi,
    };

    const peticion =
      this.reportajeId === null
        ? this.reportajeService.crearBorrador(datos)
        : this.reportajeService.actualizarBorrador(this.reportajeId, datos);

    this.guardando = true;

    peticion.pipe(finalize(() => (this.guardando = false))).subscribe({
      next: (reportaje) => {
        this.aplicarReportaje(reportaje);

        this.mensajeGuardado = `Borrador #${reportaje.id} guardado correctamente.`;

        this.versionBorradores++;

        this.borradores = [
          reportaje,
          ...this.borradores.filter((borrador) => borrador.id !== reportaje.id),
        ].sort((a, b) => b.id - a.id);

        this.cargarBorradores();
      },
      error: (error: HttpErrorResponse) => {
        switch (error.status) {
          case 401:
            this.errorGuardado =
              'Tu sesión ha caducado. Inicia sesión de nuevo.';
            break;
          case 403:
            this.errorGuardado =
              'No se ha autorizado el guardado. Inténtalo de nuevo.';
            break;
          case 404:
            this.errorGuardado =
              'El borrador ya no existe. Actualiza la lista de borradores.';
            break;
          case 409:
            this.errorGuardado =
              'Este reportaje está publicado y no se puede editar como borrador.';
            break;
          case 400:
            this.errorGuardado =
              'Revisa el título, la categoría y la descripción.';
            break;
          default:
            this.errorGuardado =
              'No se pudo confirmar el guardado. Actualiza la lista para comprobar si se han guardado los cambios.';
        }
      },
    });
  }

  subirFotografias(): void {
    if (this.ocupado || this.reportajeId === null) {
      return;
    }

    const pendientes = this.fotos.filter((foto) => !foto.guardada);

    if (!pendientes.length) {
      return;
    }

    const reportajeId = this.reportajeId;

    this.limpiarMensajesFotografias();
    this.errorPublicacion = '';
    this.subiendo = true;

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
          } else if (error.status === 413) {
            this.errorSubida =
              'Una fotografía supera el tamaño permitido. Las anteriores confirmadas ya están guardadas.';
          } else {
            this.errorSubida =
              'La subida se ha detenido. Las fotos confirmadas están guardadas. Si hubo un corte de conexión, vuelve a abrir el borrador para comprobar sus fotos antes de reintentar.';
          }
        },
      });
  }

  elegirPortada(fotografia: FotografiaResponse): void {
    if (
      this.ocupado ||
      this.reportajeId === null ||
      fotografia.portada ||
      fotografia.reportajeId !== this.reportajeId
    ) {
      return;
    }

    this.limpiarMensajesFotografias();
    this.errorPublicacion = '';
    this.cambiandoPortada = true;

    this.reportajeService
      .cambiarPortada(this.reportajeId, fotografia.id)
      .pipe(finalize(() => (this.cambiandoPortada = false)))
      .subscribe({
        next: (fotografias) => {
          this.aplicarFotografiasGuardadas(fotografias);
          this.mensajePortada = 'Portada actualizada correctamente.';
        },
        error: (error: HttpErrorResponse) => {
          switch (error.status) {
            case 401:
              this.errorPortada =
                'Tu sesión ha caducado. Inicia sesión de nuevo.';
              break;
            case 403:
              this.errorPortada =
                'No se ha autorizado el cambio de portada. Inténtalo de nuevo.';
              break;
            case 404:
              this.errorPortada =
                'El reportaje o la fotografía ya no existen. Vuelve a abrir el borrador.';
              break;
            default:
              this.errorPortada =
                'No se pudo confirmar el cambio. Vuelve a abrir el borrador para comprobar la portada.';
          }
        },
      });
  }

  publicarReportaje(): void {
    if (this.ocupado || this.reportajeId === null) {
      return;
    }

    this.mensajePublicacion = '';
    this.errorPublicacion = '';

    if (this.detallesModificados) {
      this.errorPublicacion =
        'Guarda los cambios de los detalles antes de publicar.';
      return;
    }

    if (this.hayTextosAlternativosSinGuardar) {
      this.errorPublicacion =
        'Guarda los textos alternativos modificados antes de publicar.';
      return;
    }

    if (this.pendientes > 0) {
      this.errorPublicacion =
        'Sube o elimina las fotografías pendientes antes de publicar.';
      return;
    }

    const fotografias = this.obtenerFotografiasGuardadas();

    if (!fotografias.length) {
      this.errorPublicacion = 'Sube al menos una fotografía antes de publicar.';
      return;
    }

    if (fotografias.filter((foto) => foto.portada).length !== 1) {
      this.errorPublicacion =
        'Elige una fotografía de portada antes de publicar.';
      return;
    }

    if (
      !window.confirm(
        `¿Quieres publicar "${this.titulo}"? El reportaje dejará de ser un borrador.`,
      )
    ) {
      return;
    }

    this.publicando = true;

    this.reportajeService
      .publicar(this.reportajeId)
      .pipe(finalize(() => (this.publicando = false)))
      .subscribe({
        next: (reportaje) => {
          this.versionBorradores++;
          this.versionPublicados++;

          this.borradores = this.borradores.filter(
            (borrador) => borrador.id !== reportaje.id,
          );

          this.publicados = [
            reportaje,
            ...this.publicados.filter((item) => item.id !== reportaje.id),
          ].sort((a, b) => b.id - a.id);

          this.limpiarEditor();
          this.vista = 'lista';

          this.mensajePublicacion = `El reportaje "${reportaje.titulo}" se ha publicado correctamente.`;

          this.errorPublicacion = '';
          this.mensajeRetirada = '';

          this.cargarBorradores();
          this.cargarPublicados();
        },
        error: (error: HttpErrorResponse) => {
          switch (error.status) {
            case 401:
              this.errorPublicacion =
                'Tu sesión ha caducado. Inicia sesión de nuevo.';
              break;
            case 403:
              this.errorPublicacion =
                'No se ha autorizado la publicación. Inténtalo de nuevo.';
              break;
            case 404:
              this.errorPublicacion =
                'El reportaje ya no existe. Actualiza la lista.';
              break;
            case 409:
              this.errorPublicacion =
                'No se puede publicar: revisa los detalles, las fotografías y la portada. Vuelve a abrir el borrador para comprobar su estado.';
              break;
            default:
              this.errorPublicacion =
                'No se pudo confirmar la publicación. Actualiza las listas para comprobar su estado.';
          }
        },
      });
  }

  retirarPublicacion(reportaje: ReportajeResponse): void {
    if (this.ocupado) {
      return;
    }

    this.errorPublicados = '';
    this.mensajeRetirada = '';

    if (
      !window.confirm(
        `¿Quieres retirar "${reportaje.titulo}" del portfolio público? Sus fotografías se conservarán y volverá a ser un borrador.`,
      )
    ) {
      return;
    }

    this.retirandoPublicacion = true;

    this.reportajeService
      .retirarPublicacion(reportaje.id)
      .pipe(finalize(() => (this.retirandoPublicacion = false)))
      .subscribe({
        next: (borrador) => {
          this.versionBorradores++;
          this.versionPublicados++;

          this.publicados = this.publicados.filter(
            (item) => item.id !== borrador.id,
          );

          this.borradores = [
            borrador,
            ...this.borradores.filter((item) => item.id !== borrador.id),
          ].sort((a, b) => b.id - a.id);

          this.mensajePublicacion = '';
          this.mensajeRetirada = `"${borrador.titulo}" vuelve a ser un borrador. Puedes abrirlo desde Tus borradores.`;

          this.cargarBorradores();
          this.cargarPublicados();
        },
        error: (error: HttpErrorResponse) => {
          switch (error.status) {
            case 401:
              this.errorPublicados =
                'Tu sesión ha caducado. Inicia sesión de nuevo.';
              break;
            case 403:
              this.errorPublicados =
                'No se ha autorizado la retirada. Inténtalo de nuevo.';
              break;
            case 404:
              this.errorPublicados =
                'El reportaje ya no existe. Actualiza la lista.';
              break;
            default:
              this.errorPublicados =
                'No se pudo confirmar la retirada. Actualiza las listas para comprobar su estado.';
          }
        },
      });
  }

  cerrarSesion(): void {
    if (this.ocupado) {
      return;
    }

    if (
      this.hayContenidoSinGuardar &&
      !window.confirm(
        'Hay contenido sin guardar. ¿Quieres cerrar la sesión de todos modos?',
      )
    ) {
      return;
    }

    this.cerrandoSesion = true;
    this.errorSesion = '';

    this.auth
      .cerrarSesion()
      .pipe(finalize(() => (this.cerrandoSesion = false)))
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

          this.errorSesion =
            'No se ha podido cerrar la sesión. Inténtalo de nuevo.';
        },
      });
  }

  puedeSalir(): boolean {
    if (this.salidaAutorizada) {
      return true;
    }

    if (this.ocupado) {
      window.alert(
        'Espera a que termine la operación antes de salir del panel.',
      );
      return false;
    }

    if (!this.hayContenidoSinGuardar) {
      return true;
    }

    return window.confirm(
      'Tienes cambios sin guardar o fotografías pendientes de subir. ¿Quieres salir y descartarlos?',
    );
  }

  @HostListener('window:beforeunload', ['$event'])
  avisarAntesDeCerrar(event: BeforeUnloadEvent): void {
    if (this.salidaAutorizada) {
      return;
    }

    if (this.hayContenidoSinGuardar || this.ocupado) {
      event.preventDefault();
      event.returnValue = '';
    }
  }

  private obtenerFotografiasGuardadas(): FotografiaResponse[] {
    const fotografias = [...this.fotosRecuperadas];

    for (const foto of this.fotos) {
      if (foto.guardada) {
        fotografias.push(foto.guardada);
      }
    }

    return this.ordenarLista(fotografias);
  }

  private ordenarLista(
    fotografias: FotografiaResponse[],
  ): FotografiaResponse[] {
    return [...fotografias].sort((a, b) => a.orden - b.orden || a.id - b.id);
  }

  private aplicarFotografiasGuardadas(fotografias: FotografiaResponse[]): void {
    const pendientes: FotoSeleccionada[] = [];

    for (const foto of this.fotos) {
      if (foto.guardada) {
        URL.revokeObjectURL(foto.preview);
      } else {
        pendientes.push(foto);
      }
    }

    this.fotos = pendientes;
    this.fotosRecuperadas = this.ordenarLista(fotografias);

    const idsExistentes = new Set(fotografias.map((foto) => foto.id));

    for (const id of Object.keys(this.textosAlternativos)) {
      const fotografiaId = Number(id);

      if (!idsExistentes.has(fotografiaId)) {
        delete this.textosAlternativos[fotografiaId];
      }
    }
  }

  private aplicarReportaje(reportaje: ReportajeResponse): void {
    this.reportajeId = reportaje.id;
    this.titulo = reportaje.titulo;
    this.descripcion = reportaje.descripcion ?? '';

    this.categoria =
      Object.keys(this.categoriasApi).find(
        (nombre) => this.categoriasApi[nombre] === reportaje.categoria,
      ) ?? '';

    this.detallesGuardados = {
      titulo: this.titulo,
      categoria: this.categoria,
      descripcion: this.descripcion,
    };
  }

  private limpiarMensajesFotografias(): void {
    this.mensajeSubida = '';
    this.errorSubida = '';
    this.mensajePortada = '';
    this.errorPortada = '';
    this.mensajeEliminacion = '';
    this.errorEliminacion = '';
    this.mensajeOrden = '';
    this.errorOrden = '';
    this.mensajeTextoAlternativo = '';
    this.errorTextoAlternativo = '';
  }

  private limpiarEditor(): void {
    this.liberarPreviews();

    this.reportajeId = null;
    this.titulo = '';
    this.categoria = '';
    this.descripcion = '';

    this.detallesGuardados = {
      titulo: '',
      categoria: '',
      descripcion: '',
    };

    this.fotos = [];
    this.fotosRecuperadas = [];
    this.textosAlternativos = {};
    this.errores = [];
    this.mensajeGuardado = '';
    this.errorGuardado = '';

    this.limpiarMensajesFotografias();
  }

  private liberarPreviews(): void {
    this.fotos.forEach((foto) => {
      URL.revokeObjectURL(foto.preview);
    });
  }

  ngOnDestroy(): void {
    this.liberarPreviews();
  }

  editarInicio(): void {
    if (this.ocupado) {
      return;
    }

    void this.router.navigateByUrl('/admin/inicio');
  }

  editarSobreMi(): void {
    if (this.ocupado) {
      return;
    }

    void this.router.navigateByUrl('/admin/sobre-mi');
  }
  editarContacto(): void {
    if (this.ocupado) {
      return;
    }

    void this.router.navigateByUrl('/admin/contacto');
  }
}
