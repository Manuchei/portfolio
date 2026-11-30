import { Component, inject } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { HttpErrorResponse } from '@angular/common/http';
import { Router } from '@angular/router';
import { finalize } from 'rxjs';

import { AuthService } from '../../core/services/auth.service';

@Component({
  selector: 'app-acceso',
  standalone: true,
  imports: [FormsModule],
  templateUrl: './acceso.component.html',
  styleUrl: './acceso.component.css'
})
export class AccesoComponent {
  private readonly auth = inject(AuthService);
  private readonly router = inject(Router);

  usuario = '';
  password = '';
  cargando = false;
  error = '';

  entrar(): void {
    if (this.cargando) {
      return;
    }

    this.error = '';

    if (!this.usuario.trim() || !this.password) {
      this.error = 'Introduce tu usuario y contraseña.';
      return;
    }

    this.cargando = true;

    this.auth.iniciarSesion(this.usuario.trim(), this.password)
      .pipe(finalize(() => this.cargando = false))
      .subscribe({
        next: () => {
          this.password = '';
          void this.router.navigateByUrl('/admin');
        },
        error: (error: HttpErrorResponse) => {
          this.password = '';

          if (error.status === 401) {
            this.error = 'Usuario o contraseña incorrectos.';
          } else if (error.status === 403) {
            this.error = 'No se ha podido autorizar el acceso. Inténtalo de nuevo.';
          } else {
            this.error = 'No se puede conectar con el servidor.';
          }
        }
      });
  }
}