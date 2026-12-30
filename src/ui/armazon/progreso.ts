/**
 * El progreso del lector para cualquier componente de la interfaz: `progreso.guardar(...)`,
 * `progreso.todas()`. La interfaz no conoce IndexedDB: en todas las páginas del sitio lo conecta
 * `#ui/composicion/progreso.ts`. Lo que se pida antes espera a esa conexión.
 *
 * Si cuando la página termina de cargar nadie lo ha conectado (una muestra suelta, una prueba), se
 * conecta solo a uno en memoria, para que ningún componente se quede esperando, y lo dice como un error:
 * en una página del libro, el lector perdería lo que hace. Antes no: los módulos de una página se
 * ejecutan de uno en uno, y el que conecta puede ir detrás del que usa.
 */
import { crearAlmacenDiferido } from '#aplicacion/progreso/diferido.ts';
import { crearAlmacenEnMemoria } from '#aplicacion/progreso/memoria.ts';
import type { AlmacenDeProgreso } from '#aplicacion/progreso/progreso.ts';

/** Lo buscan las pruebas del sitio construido. */
export const SIN_CONECTAR = 'Nadie ha conectado el almacén de progreso: lo que se haga aquí se perderá';

const diferido = crearAlmacenDiferido();

export const progreso: AlmacenDeProgreso = diferido.almacen;

/** Solo para la composición de la página. Vale la primera conexión. */
export const conectarProgreso = (almacen: AlmacenDeProgreso): void => {
  diferido.conectar(almacen);
};

if (typeof document !== 'undefined') {
  const respaldo = (): void => {
    if (diferido.conectado()) return;
    diferido.conectar(crearAlmacenEnMemoria());
    reportError(new Error(SIN_CONECTAR));
  };
  if (document.readyState === 'complete') queueMicrotask(respaldo);
  else window.addEventListener('load', respaldo, { once: true });
}
