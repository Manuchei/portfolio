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

  crearBorrador(reportaje: ReportajeRequest): Observable<ReportajeResponse> {
    return this.http.get<CsrfResponse>('/api/csrf').pipe(
      switchMap((csrf) =>
        this.http.post<ReportajeResponse>('/api/admin/reportajes', reportaje, {
          headers: {
            [csrf.headerName]: csrf.token,
          },
        }),
      ),
    );
  }

  subirFotografia(
    reportajeId: number,
    archivo: File,
  ): Observable<FotografiaResponse> {
    const formulario = new FormData();
    formulario.append('archivo', archivo);

    return this.http.get<CsrfResponse>('/api/csrf').pipe(
      switchMap((csrf) =>
        this.http.post<FotografiaResponse>(
          `/api/admin/reportajes/${reportajeId}/fotografias`,
          formulario,
          {
            headers: {
              [csrf.headerName]: csrf.token,
            },
          },
        ),
      ),
    );
  }
}
export interface FotografiaResponse {
  id: number;
  nombreOriginal: string;
  textoAlternativo: string | null;
  orden: number;
  portada: boolean;
  reportajeId: number;
}
