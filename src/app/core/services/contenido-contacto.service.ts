import { inject, Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable, switchMap } from 'rxjs';

export interface ContenidoContactoRequest {
  titulo: string;
  tituloDestacado: string;
  introduccion: string;
  email: string;
  telefono: string;
  instagram: string;
  detalleEmail: string;
  detalleTelefono: string;
  detalleInstagram: string;
  firma: string;
  detallePie: string;
}

export interface ContenidoContactoResponse extends ContenidoContactoRequest {}

interface CsrfResponse {
  headerName: string;
  parameterName: string;
  token: string;
}

@Injectable({
  providedIn: 'root',
})
export class ContenidoContactoService {
  private readonly http = inject(HttpClient);

  consultarPublico(): Observable<ContenidoContactoResponse> {
    return this.http.get<ContenidoContactoResponse>('/api/contacto');
  }

  consultarAdmin(): Observable<ContenidoContactoResponse> {
    return this.http.get<ContenidoContactoResponse>('/api/admin/contacto');
  }

  guardar(
    contenido: ContenidoContactoRequest,
  ): Observable<ContenidoContactoResponse> {
    return this.http.get<CsrfResponse>('/api/csrf').pipe(
      switchMap((csrf) =>
        this.http.put<ContenidoContactoResponse>(
          '/api/admin/contacto',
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
}
