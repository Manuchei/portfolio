import { inject, Injectable } from '@angular/core';
import { HttpClient, HttpParams } from '@angular/common/http';
import { Observable, switchMap } from 'rxjs';

interface CsrfResponse {
  headerName: string;
  parameterName: string;
  token: string;
}

export interface SesionResponse {
  usuario: string;
}

@Injectable({
  providedIn: 'root',
})
export class AuthService {
  private readonly http = inject(HttpClient);

  obtenerSesion(): Observable<SesionResponse> {
    return this.http.get<SesionResponse>('/api/admin/sesion');
  }

  iniciarSesion(usuario: string, password: string): Observable<SesionResponse> {
    return this.obtenerCsrf().pipe(
      switchMap((csrf) => {
        const body = new HttpParams()
          .set('username', usuario)
          .set('password', password);

        return this.http.post<void>('/login', body, {
          headers: {
            [csrf.headerName]: csrf.token,
          },
        });
      }),
      switchMap(() => this.obtenerSesion()),
    );
  }

  cerrarSesion(): Observable<void> {
    return this.obtenerCsrf().pipe(
      switchMap((csrf) =>
        this.http.post<void>('/logout', null, {
          headers: {
            [csrf.headerName]: csrf.token,
          },
        }),
      ),
    );
  }

  private obtenerCsrf(): Observable<CsrfResponse> {
    return this.http.get<CsrfResponse>('/api/csrf');
  }
}
