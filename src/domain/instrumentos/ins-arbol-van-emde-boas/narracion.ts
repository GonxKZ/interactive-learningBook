import type { Narracion } from '#dominio/laboratorios/nucleo/motor.ts';
import { BITS, dentroDe, grupoDe } from './arbol.ts';
import type { Visita } from './arbol.ts';
import type { Forma, Mirada } from './estado.ts';

export type Suceso =
  | { readonly tipo: 'mirada'; readonly mirada: Mirada }
  | {
      readonly tipo: 'acabada';
      readonly forma: Forma;
      readonly x: number;
      readonly sale: number | null;
      readonly miradas: number;
    }
  | { readonly tipo: 'otra-busqueda'; readonly x: number }
  | {
      readonly tipo: 'cambio';
      readonly x: number;
      readonly entra: boolean;
      /** Si no estaba como se pide. */
      readonly cambia: boolean;
      readonly cambian: readonly string[];
    };

export const sitios = (forma: Forma, cuantos: number): string => {
  if (forma === 'array') return cuantos === 1 ? '1 casilla' : `${cuantos} casillas`;
  return cuantos === 1 ? '1 árbol' : `${cuantos} árboles`;
};

function enLaRaiz({ x, caso, menor, mayor }: Visita): string {
  const partido = `El ${x} es el ${dentroDe(x)} del grupo ${grupoDe(x)}.`;
  switch (caso) {
    case 'vacio':
      return 'El árbol no tiene ningún número.';
    case 'antes-del-menor':
      return `El menor de todos es el ${menor}, que ya va detrás del ${x}. No hace falta bajar.`;
    case 'despues-del-mayor':
      return `El mayor de todos es el ${mayor}. Detrás del ${x} no hay nadie, y se sabe sin bajar.`;
    case 'es-el-mayor':
      return `El que va detrás es el mayor, el ${mayor}.`;
    case 'en-su-grupo':
      return `${partido} El mayor de su grupo va detrás de él, así que el siguiente está ahí. Se baja al grupo ${grupoDe(x)}.`;
    case 'en-otro':
      return `${partido} En ese grupo no queda nadie detrás. Se le pregunta al resumen cuál es el siguiente grupo con algo.`;
  }
}

function masAbajo({ donde, bits, x, caso, menor, mayor }: Visita): string {
  const [quien, que] =
    donde === 'resumen'
      ? ['El resumen', `grupo ${x}`]
      : [`El grupo ${donde.slice('grupo-'.length)}`, `${x} de dentro`];
  if (bits === 1)
    return `Queda un árbol de un bit, con solo dos números. Ahí el siguiente es el ${caso === 'antes-del-menor' ? menor : mayor}.`;
  switch (caso) {
    case 'antes-del-menor':
      return `${quien} tiene como menor el ${menor}, y ya va detrás del ${que}. Es ese.`;
    case 'es-el-mayor':
    case 'despues-del-mayor':
    case 'vacio':
      return `${quien} no tiene nada detrás del ${que}.`;
    case 'en-su-grupo':
    case 'en-otro':
      return `${quien} es otro árbol igual, para números de dos bits. Se busca lo que va detrás del ${que} partiéndolo otra vez.`;
  }
}

export function narrar(suceso: Suceso): Narracion {
  switch (suceso.tipo) {
    case 'mirada': {
      const { mirada } = suceso;
      if (mirada.en === 'array')
        return {
          texto: `La casilla ${mirada.casilla} ${mirada.esta ? 'tiene el siguiente' : 'está vacía'}.`,
          piezas: ['array', 'cuenta'],
        };
      const { visita } = mirada;
      return {
        texto: visita.bits === BITS ? enLaRaiz(visita) : masAbajo(visita),
        piezas: [visita.donde, 'cuenta'],
      };
    }
    case 'acabada': {
      const { forma, x, sale, miradas } = suceso;
      const resultado = sale === null ? `Detrás del ${x} no hay ninguno` : `Detrás del ${x} va el ${sale}`;
      return {
        texto: `${resultado}. Se ha mirado en ${sitios(forma, miradas)}.`,
        piezas: ['cuenta'],
      };
    }
    case 'otra-busqueda':
      return { texto: `Ahora se busca el que va detrás del ${suceso.x}.`, piezas: ['cuenta'] };
    case 'cambio': {
      const { x, entra, cambia, cambian } = suceso;
      if (!cambia) return { texto: `El ${x} ${entra ? 'ya estaba' : 'no estaba'}.`, piezas: ['cuenta'] };
      return {
        texto: `${entra ? 'Entra' : 'Sale'} el ${x}, y la búsqueda vuelve a empezar.`,
        piezas: cambian,
      };
    }
  }
}
