/**
 * El progreso del lector para cualquier componente de la interfaz: `progreso.guardar(...)`,
 * `progreso.todas()`. La interfaz no conoce IndexedDB: la página conecta al arrancar el almacén del
 * navegador con `conectarProgreso(almacenDeProgreso)`, de `#infra/navegador/progreso.ts`. Lo que se
 * pida antes espera a esa conexión.
 *
 * Si cuando la página termina de cargar nadie lo ha conectado (una muestra suelta, una prueba), se
 * conecta solo a uno en memoria, para que ningún componente se quede esperando. Antes no: los
 * módulos de una página se ejecutan de uno en uno, y el que conecta puede ir detrás del que usa.
 */
import { crearAlmacenDiferido } from '#aplicacion/progreso/diferido.ts';
import { crearAlmacenEnMemoria } from '#aplicacion/progreso/memoria.ts';
import type { AlmacenDeProgreso } from '#aplicacion/progreso/progreso.ts';

const diferido = crearAlmacenDiferido();

export const progreso: AlmacenDeProgreso = diferido.almacen;

/** Solo para la composición de la página. Vale la primera conexión. */
export const conectarProgreso = (almacen: AlmacenDeProgreso): void => {
  diferido.conectar(almacen);
};

if (typeof document !== 'undefined') {
  const respaldo = (): void => {
    if (!diferido.conectado()) diferido.conectar(crearAlmacenEnMemoria());
  };
  if (document.readyState === 'complete') queueMicrotask(respaldo);
  else window.addEventListener('load', respaldo, { once: true });
}
