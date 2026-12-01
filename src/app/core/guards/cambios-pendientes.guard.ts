import { CanDeactivateFn } from '@angular/router';

export interface ComponenteConCambiosPendientes {
  puedeSalir(): boolean;
}

export const cambiosPendientesGuard: CanDeactivateFn<
  ComponenteConCambiosPendientes
> = (component) => component.puedeSalir();
