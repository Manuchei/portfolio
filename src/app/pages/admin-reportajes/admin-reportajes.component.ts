import { Component, ViewChild } from '@angular/core';
import { RouterLink } from '@angular/router';

import { AdminComponent } from '../admin/admin.component';

@Component({
  selector: 'app-admin-reportajes',
  standalone: true,
  imports: [RouterLink, AdminComponent],
  template: `
    <nav class="navegacion" aria-label="Navegación de administración">
      <a routerLink="/admin">
        <span aria-hidden="true">←</span>
        Volver al panel
      </a>
    </nav>

    <app-admin />
  `,
  styles: `
    :host {
      display: block;
    }

    .navegacion {
      box-sizing: border-box;
      max-width: 1440px;
      margin: 0 auto;
      padding: 1.5rem clamp(1.25rem, 4vw, 4rem) 0;
    }

    .navegacion a {
      display: inline-flex;
      align-items: center;
      gap: 0.65rem;
      min-height: 44px;
      color: #d6c493;
      font-size: 0.875rem;
      line-height: 1.5;
      text-decoration: none;
    }

    .navegacion a:hover {
      text-decoration: underline;
    }

    .navegacion a:focus-visible {
      outline: 2px solid #d6c493;
      outline-offset: 5px;
    }
  `,
})
export class AdminReportajesComponent {
  @ViewChild(AdminComponent)
  private editor?: AdminComponent;

  puedeSalir(): boolean {
    return this.editor?.puedeSalir() ?? true;
  }
}
