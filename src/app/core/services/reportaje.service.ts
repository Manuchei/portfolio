import { inject, Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable, switchMap } from 'rxjs';

export type Categoria =
  | 'RETRATO'
  | 'ARQUITECTURA'
  | 'EVENTOS'
  | 'VIAJES'
  | 'DEPORTIVA'
  | 'PRODUCTO'
  | 'ARTISTICA';

export interface ReportajeRequest {
  titulo: string;
  descripcion: string;
  categoria: Categoria;
}

export interface ReportajeResponse {
  id: number;
  titulo: string;
  descripcion: string | null;
  categoria: Categoria;
  publicado: boolean;
}

export interface FotografiaResponse {
  id: number;
  nombreOriginal: string;
  textoAlternativo: string | null;
  orden: number;
  portada: boolean;
  reportajeId: number;
}

interface CsrfResponse {
  headerName: string;
  parameterName: string;
  token: string;
}

@Injectable({
  providedIn: 'root',
})
export class ReportajeService {
  private readonly http = inject(HttpClient);

  listarBorradores(): Observable<ReportajeResponse[]> {
    return this.http.get<ReportajeResponse[]>('/api/admin/reportajes');
  }

  listarPublicadosAdmin(): Observable<ReportajeResponse[]> {
    return this.http.get<ReportajeResponse[]>(
      '/api/admin/reportajes/publicados',
    );
  }

  crearBorrador(reportaje: ReportajeRequest): Observable<ReportajeResponse> {
    return this.http
      .get<CsrfResponse>('/api/csrf')
      .pipe(
        switchMap((csrf) =>
          this.http.post<ReportajeResponse>(
            '/api/admin/reportajes',
            reportaje,
            { headers: { [csrf.headerName]: csrf.token } },
          ),
        ),
      );
  }

  actualizarBorrador(
    id: number,
    reportaje: ReportajeRequest,
  ): Observable<ReportajeResponse> {
    return this.http
      .get<CsrfResponse>('/api/csrf')
      .pipe(
        switchMap((csrf) =>
          this.http.put<ReportajeResponse>(
            `/api/admin/reportajes/${id}`,
            reportaje,
            { headers: { [csrf.headerName]: csrf.token } },
          ),
        ),
      );
  }

  subirFotografia(
    reportajeId: number,
    archivo: File,
  ): Observable<FotografiaResponse> {
    const formulario = new FormData();
    formulario.append('archivo', archivo);

    return this.http
      .get<CsrfResponse>('/api/csrf')
      .pipe(
        switchMap((csrf) =>
          this.http.post<FotografiaResponse>(
            `/api/admin/reportajes/${reportajeId}/fotografias`,
            formulario,
            { headers: { [csrf.headerName]: csrf.token } },
          ),
        ),
      );
  }

  listarFotografias(reportajeId: number): Observable<FotografiaResponse[]> {
    return this.http.get<FotografiaResponse[]>(
      `/api/admin/reportajes/${reportajeId}/fotografias`,
    );
  }

  actualizarTextoAlternativo(
    reportajeId: number,
    fotografiaId: number,
    textoAlternativo: string,
  ): Observable<FotografiaResponse> {
    return this.http
      .get<CsrfResponse>('/api/csrf')
      .pipe(
        switchMap((csrf) =>
          this.http.put<FotografiaResponse>(
            `/api/admin/reportajes/${reportajeId}/fotografias/${fotografiaId}/texto-alternativo`,
            { textoAlternativo },
            { headers: { [csrf.headerName]: csrf.token } },
          ),
        ),
      );
  }

  cambiarPortada(
    reportajeId: number,
    fotografiaId: number,
  ): Observable<FotografiaResponse[]> {
    return this.http
      .get<CsrfResponse>('/api/csrf')
      .pipe(
        switchMap((csrf) =>
          this.http.put<FotografiaResponse[]>(
            `/api/admin/reportajes/${reportajeId}/fotografias/${fotografiaId}/portada`,
            null,
            { headers: { [csrf.headerName]: csrf.token } },
          ),
        ),
      );
  }

  moverFotografia(
    reportajeId: number,
    fotografiaId: number,
    direccion: 'ANTES' | 'DESPUES',
  ): Observable<FotografiaResponse[]> {
    return this.http.get<CsrfResponse>('/api/csrf').pipe(
      switchMap((csrf) =>
        this.http.put<FotografiaResponse[]>(
          `/api/admin/reportajes/${reportajeId}/fotografias/${fotografiaId}/orden`,
          null,
          {
            params: { direccion },
            headers: { [csrf.headerName]: csrf.token },
          },
        ),
      ),
    );
  }

  eliminarFotografia(
    reportajeId: number,
    fotografiaId: number,
  ): Observable<FotografiaResponse[]> {
    return this.http
      .get<CsrfResponse>('/api/csrf')
      .pipe(
        switchMap((csrf) =>
          this.http.delete<FotografiaResponse[]>(
            `/api/admin/reportajes/${reportajeId}/fotografias/${fotografiaId}`,
            { headers: { [csrf.headerName]: csrf.token } },
          ),
        ),
      );
  }

  publicar(reportajeId: number): Observable<ReportajeResponse> {
    return this.http
      .get<CsrfResponse>('/api/csrf')
      .pipe(
        switchMap((csrf) =>
          this.http.put<ReportajeResponse>(
            `/api/admin/reportajes/${reportajeId}/publicar`,
            null,
            { headers: { [csrf.headerName]: csrf.token } },
          ),
        ),
      );
  }

  retirarPublicacion(reportajeId: number): Observable<ReportajeResponse> {
    return this.http
      .get<CsrfResponse>('/api/csrf')
      .pipe(
        switchMap((csrf) =>
          this.http.put<ReportajeResponse>(
            `/api/admin/reportajes/${reportajeId}/retirar`,
            null,
            { headers: { [csrf.headerName]: csrf.token } },
          ),
        ),
      );
  }

  eliminarBorrador(reportajeId: number): Observable<void> {
    return this.http.get<CsrfResponse>('/api/csrf').pipe(
      switchMap((csrf) =>
        this.http.delete<void>(`/api/admin/reportajes/${reportajeId}`, {
          headers: {
            [csrf.headerName]: csrf.token,
          },
        }),
      ),
    );
  }
}
