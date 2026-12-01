import { inject, Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable, switchMap } from 'rxjs';

export interface ContenidoInicioRequest {
  etiqueta: string;
  titulo: string;
  descripcion: string;
  textoEnlace: string;
}

export interface ContenidoInicioResponse {
  etiqueta: string;
  titulo: string;
  descripcion: string;
  textoEnlace: string;
  imagenUrl: string | null;
}

interface CsrfResponse {
  headerName: string;
  parameterName: string;
  token: string;
}

@Injectable({
  providedIn: 'root',
})
export class ContenidoInicioService {
  private readonly http = inject(HttpClient);

  consultarPublico(): Observable<ContenidoInicioResponse> {
    return this.http.get<ContenidoInicioResponse>('/api/inicio');
  }

  consultarAdmin(): Observable<ContenidoInicioResponse> {
    return this.http.get<ContenidoInicioResponse>('/api/admin/inicio');
  }

  guardar(
    contenido: ContenidoInicioRequest,
  ): Observable<ContenidoInicioResponse> {
    return this.http.get<CsrfResponse>('/api/csrf').pipe(
      switchMap((csrf) =>
        this.http.put<ContenidoInicioResponse>('/api/admin/inicio', contenido, {
          headers: {
            [csrf.headerName]: csrf.token,
          },
        }),
      ),
    );
  }

  cambiarImagen(archivo: File): Observable<ContenidoInicioResponse> {
    const formulario = new FormData();
    formulario.append('archivo', archivo);

    return this.http.get<CsrfResponse>('/api/csrf').pipe(
      switchMap((csrf) =>
        this.http.post<ContenidoInicioResponse>(
          '/api/admin/inicio/imagen',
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
