/** Pide una sola vez los datos del explorador y del mapa, y los comprueba antes de darlos por buenos. */
import { indexar } from '#aplicacion/biblioteca/indice.ts';
import type { Indice } from '#aplicacion/biblioteca/indice.ts';
import { leerCatalogo } from '#aplicacion/biblioteca/leer-catalogo.ts';
import { leerDatosDelMapa } from '#aplicacion/biblioteca/mapa/leer-datos.ts';
import { prepararMapa } from '#aplicacion/biblioteca/mapa/mapa.ts';
import type { Mapa } from '#aplicacion/biblioteca/mapa/mapa.ts';

async function pedir(url: string): Promise<unknown> {
  const respuesta = await fetch(url);
  if (!respuesta.ok) throw new Error(`HTTP ${String(respuesta.status)}`);
  return respuesta.json();
}

/** Lo que se pidió ya y llegó, o está llegando. Un fallo se olvida, para poder volver a intentarlo. */
function unaVez<Cosa>(cargar: (url: string) => Promise<Cosa>): (url: string) => Promise<Cosa | null> {
  const pedidas = new Map<string, Promise<Cosa | null>>();
  return (url) => {
    const pedida =
      pedidas.get(url) ??
      cargar(url).catch(() => {
        pedidas.delete(url);
        return null;
      });
    pedidas.set(url, pedida);
    return pedida;
  };
}

export const cargarIndice = unaVez(async (url): Promise<Indice> => {
  const catalogo = leerCatalogo(await pedir(url));
  if (catalogo === null) throw new Error('El catálogo no tiene la forma esperada');
  return indexar(catalogo);
});

/** `urls` son las del catálogo y del mapa, separadas por un espacio. */
export const cargarMapa = unaVez(async (urls): Promise<Mapa> => {
  const [urlCatalogo = '', urlMapa = ''] = urls.split(' ');
  const [indice, valor] = await Promise.all([cargarIndice(urlCatalogo), pedir(urlMapa)]);
  const datos = indice === null ? null : leerDatosDelMapa(valor, indice.catalogo);
  if (indice === null || datos === null) throw new Error('El mapa no tiene la forma esperada');
  return prepararMapa(indice, datos);
});
