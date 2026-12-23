/**
 * Espera a que una simulación despierte y, si no lo hace, dice qué le faltaba.
 *
 * Despertar es que llegue `cliente.ts`, que el navegador avise de que la lámina está a la vista, y que lleguen
 * el banco y su dibujo. Con la máquina cargada, saber en cuál se quedó separa la lentitud de un fallo.
 */
import { expect } from '@playwright/test';
import type { Locator, Page, Request } from '@playwright/test';

/** Menos que el tiempo de una prueba entera, para que dé tiempo a contarlo. */
const PLAZO = 25_000;

/** Lo primero que pide una lámina cuando el navegador la da por vista. */
const PRIMERO = '/src/ui/laboratorio/montar.tsx';

const camino = (url: string): string => new URL(url).pathname;

/** Se llama antes de abrir la página, para no perderse nada de lo que pide. */
export function vigilar(pagina: Page): (lamina: Locator) => Promise<void> {
  const enCamino = new Map<Request, number>();
  const fallos = new Set<string>();
  let vista = false;

  pagina.on('request', (peticion) => {
    enCamino.set(peticion, Date.now());
    vista ||= camino(peticion.url()) === PRIMERO;
  });
  pagina.on('requestfinished', (peticion) => {
    enCamino.delete(peticion);
  });
  pagina.on('requestfailed', (peticion) => {
    enCamino.delete(peticion);
    fallos.add(`${camino(peticion.url())} (${peticion.failure()?.errorText ?? 'sin motivo'})`);
  });
  pagina.on('response', (respuesta) => {
    if (respuesta.status() >= 400) fallos.add(`${camino(respuesta.url())} (${respuesta.status()})`);
  });
  pagina.on('pageerror', (error) => {
    fallos.add(error.message);
  });

  const queFalta = (): string => {
    if (fallos.size > 0) return `ha fallado ${[...fallos].join(', ')}`;
    const [antigua] = enCamino;
    if (antigua !== undefined) {
      const [peticion, desde] = antigua;
      const segundos = Math.round((Date.now() - desde) / 1000);
      return `archivos en camino: ${enCamino.size}. El primero, ${camino(peticion.url())}, pedido hace ${segundos} s`;
    }
    return vista
      ? 'ha llegado todo y falta montarla'
      : 'el navegador no ha avisado de que la lámina está a la vista';
  };

  return async (lamina) => {
    await expect
      .poll(async () => ((await lamina.getAttribute('data-viva')) === null ? queFalta() : 'despierta'), {
        message: 'La lámina no ha despertado',
        timeout: PLAZO,
      })
      .toBe('despierta');
  };
}
