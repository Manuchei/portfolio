import { inject, Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable, switchMap } from 'rxjs';

export interface ContenidoSobreMiRequest {
  nombre: string;
  apellidos: string;
  detalle: string;
  titulo: string;
  tituloDestacado: string;
  introduccion: string;
  descripcion: string;
  textoEnlace: string;
  textoAlternativo: string;
}

export interface ContenidoSobreMiResponse extends ContenidoSobreMiRequest {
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
export class ContenidoSobreMiService {
  private readonly http = inject(HttpClient);

  consultarPublico(): Observable<ContenidoSobreMiResponse> {
    return this.http.get<ContenidoSobreMiResponse>('/api/sobre-mi');
  }

  consultarAdmin(): Observable<ContenidoSobreMiResponse> {
    return this.http.get<ContenidoSobreMiResponse>('/api/admin/sobre-mi');
  }

  guardar(
    contenido: ContenidoSobreMiRequest,
  ): Observable<ContenidoSobreMiResponse> {
    return this.http.get<CsrfResponse>('/api/csrf').pipe(
      switchMap((csrf) =>
        this.http.put<ContenidoSobreMiResponse>(
          '/api/admin/sobre-mi',
          contenido,
          {
            headers: {
              [csrf.headerName]: csrf.token,
            },
          },
        ),
      ),
    );
  }

  cambiarImagen(archivo: File): Observable<ContenidoSobreMiResponse> {
    const formulario = new FormData();
    formulario.append('archivo', archivo);

    return this.http.get<CsrfResponse>('/api/csrf').pipe(
      switchMap((csrf) =>
        this.http.post<ContenidoSobreMiResponse>(
          '/api/admin/sobre-mi/imagen',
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
