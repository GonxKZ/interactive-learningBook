/**
 * El buscador del sitio, montado: el índice, el texto de las páginas, lo que se recuerda y adónde lleva
 * cada resultado. No viene con la página: se trae al abrirlo (`buscar.ts`).
 */
import type { Hallazgo } from '#aplicacion/busqueda/buscador.ts';
import { destinoDe } from '#aplicacion/busqueda/destino.ts';
import type { Orden } from '#aplicacion/busqueda/ordenes.ts';
import { escribirRecientes, leerRecientes, recordar } from '#aplicacion/busqueda/recientes.ts';
import type { Reciente } from '#aplicacion/busqueda/recientes.ts';
import { claseDe } from '#dominio/conexiones/conexiones.ts';
import { abrirBuscadorDeNombres } from '#infra/busqueda/en-el-navegador.ts';
import { crearBuscadorDeTexto, esPagefind } from '#infra/busqueda/texto-completo.ts';
import type { Pagefind } from '#infra/busqueda/texto-completo.ts';
import { canal } from '#ui/armazon/canal.ts';
import type { Dependencias } from '#ui/buscador/hoja.ts';
import { ordenesDeLaPagina } from '#ui/buscador/mandos.ts';
import type { OrdenDeLaPagina } from '#ui/buscador/mandos.ts';
import { montarPaleta } from '#ui/buscador/paleta.ts';
import type { PaletaAbierta } from '#ui/buscador/paleta.ts';
import { prefiereMenosMovimiento } from '#ui/movimiento/movil.ts';

const raiz = import.meta.env.BASE_URL;
const CLAVE = 'estratos:buscado';

async function traerPagefind(): Promise<Pagefind> {
  const direccion = `${raiz}busqueda/pagefind.js`;
  const modulo: unknown = await import(/* @vite-ignore */ direccion);
  if (!esPagefind(modulo)) throw new Error(`${direccion} no es Pagefind`);
  return modulo;
}

export function recientes(): readonly Reciente[] {
  try {
    return leerRecientes(localStorage.getItem(CLAVE));
  } catch {
    return [];
  }
}

function guardar(lista: readonly Reciente[]): void {
  try {
    if (lista.length === 0) localStorage.removeItem(CLAVE);
    else localStorage.setItem(CLAVE, escribirRecientes(lista));
  } catch {
    // El navegador no deja guardar: la próxima vez no se acordará.
  }
}

const OLVIDAR: OrdenDeLaPagina = {
  id: 'olvidar',
  titulo: 'Olvidar lo último que buscaste',
  detalle: '',
  tecla: null,
  otras: ['borrar', 'historial', 'recientes'],
  hacer: () => {
    guardar([]);
  },
};

export function ordenes(): readonly OrdenDeLaPagina[] {
  return [...ordenesDeLaPagina(document), ...(recientes().length === 0 ? [] : [OLVIDAR])];
}

export const pedir = ({ id }: Orden): void => {
  ordenes()
    .find((orden) => orden.id === id)
    ?.hacer();
};

const laminaDibujada = (lamina: string): HTMLElement | undefined =>
  [...document.querySelectorAll<HTMLElement>('[data-lamina]')].find(
    ({ dataset }) => dataset['lamina'] === lamina,
  );

/** Lleva a lo elegido. Una pieza de una lámina de esta página se levanta aquí mismo. */
export function irA({ elemento }: Hallazgo, aparte: boolean): void {
  const laminas = new Set(
    [...document.querySelectorAll<HTMLElement>('[data-lamina]')].map(
      ({ dataset }) => dataset['lamina'] ?? '',
    ),
  );
  const destino = destinoDe(elemento, { raiz, laminas: aparte ? new Set() : laminas });
  if (destino.tipo === 'ir') {
    if (aparte) window.open(destino.direccion, '_blank', 'noopener');
    else location.assign(destino.direccion);
    return;
  }
  laminaDibujada(destino.lamina)?.scrollIntoView({
    block: 'center',
    behavior: prefiereMenosMovimiento() ? 'auto' : 'smooth',
  });
  if (claseDe(elemento) === 'pieza') canal.enviar({ tipo: 'abrir', elemento });
}

export const nombres = abrirBuscadorDeNombres(raiz);

/** Lo que hacen igual la paleta y la página `/buscar/`. */
export const comunes: Pick<Dependencias, 'raiz' | 'nombres' | 'texto'> = {
  raiz,
  nombres,
  texto: crearBuscadorDeTexto(traerPagefind, raiz),
};

export const apuntar = (hallazgo: Hallazgo): void => {
  guardar(recordar(recientes(), hallazgo));
};

export function montar(): PaletaAbierta {
  const paleta = montarPaleta({
    ...comunes,
    ordenes,
    recientes,
    alPedir: (orden) => {
      paleta.cerrar();
      pedir(orden);
    },
    alElegir: (hallazgo, aparte) => {
      apuntar(hallazgo);
      if (!aparte) paleta.cerrar();
      irA(hallazgo, aparte);
    },
  });
  return paleta;
}
