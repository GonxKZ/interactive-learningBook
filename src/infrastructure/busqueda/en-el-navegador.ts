/** El buscador de nombres de esta página, con su trabajador de verdad. */
import type { BuscadorDeNombres } from '#aplicacion/busqueda/buscador.ts';
import { crearBuscadorDeNombres } from './cliente.ts';
import { CARPETA_DEL_INDICE } from './direccion.ts';

/** `raiz` es la carpeta en la que se publica el sitio, con sus barras. */
export function abrirBuscadorDeNombres(raiz: string): BuscadorDeNombres {
  return crearBuscadorDeNombres(() => {
    const trabajador = new Worker(new URL('./trabajador.ts', import.meta.url), {
      type: 'module',
      name: new URL(`${raiz}${CARPETA_DEL_INDICE}`, location.href).href,
    });
    return {
      postMessage: (mensaje) => {
        trabajador.postMessage(mensaje);
      },
      alOir: (oyente) => {
        trabajador.addEventListener('message', oyente);
      },
      alCaer: (oyente) => {
        trabajador.addEventListener('error', () => {
          trabajador.terminate();
          oyente();
        });
      },
    };
  });
}
