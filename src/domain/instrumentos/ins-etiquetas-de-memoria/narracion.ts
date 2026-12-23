import type { Narracion } from '#dominio/laboratorios/nucleo/motor.ts';

/** Lo que les pasa a unos granos cuando cambian de etiqueta. */
interface Cambio {
  readonly puntero: string;
  readonly granos: readonly number[];
  readonly antes: number;
  readonly etiqueta: number;
}

export type Suceso =
  | {
      readonly tipo: 'pedido';
      readonly puntero: string;
      readonly bytes: number;
      readonly granos: readonly number[];
      readonly etiqueta: number;
      /** Falso si `malloc` se queda con la que dejó `free`. */
      readonly nueva: boolean;
    }
  | ({ readonly tipo: 'liberado' } & Cambio)
  | ({ readonly tipo: 'reutilizado' } & Cambio)
  | {
      readonly tipo: 'usado';
      readonly puntero: string;
      readonly byte: number;
      readonly grano: number;
      readonly delPuntero: number;
      readonly deLaMemoria: number;
      readonly caso: 'bien' | 'se-sale-y-avisa' | 'se-sale-y-calla' | 'viejo-y-avisa' | 'viejo-y-calla';
      /** El byte está en uno de sus granos, aunque no sea suyo. */
      readonly enSuGrano: boolean;
    }
  | { readonly tipo: 'liberar-dos-veces'; readonly puntero: string }
  | { readonly tipo: 'no-cabe'; readonly bytes: number }
  | { readonly tipo: 'sin-nombres' }
  | { readonly tipo: 'no-hay-tal'; readonly puntero: string }
  | { readonly tipo: 'sin-dibujar'; readonly byte: number }
  | { readonly tipo: 'ocupado'; readonly puntero: string };

export const idDeGrano = (grano: number): string => `memoria/grano-${grano + 1}`;
export const idDePuntero = (nombre: string): string => `punteros/${nombre.toLowerCase()}`;

export function narrar(suceso: Suceso): Narracion {
  switch (suceso.tipo) {
    case 'pedido': {
      const { puntero, bytes, granos, etiqueta, nueva } = suceso;
      const cuantos = granos.length === 1 ? 'Ocupan 1 grano' : `Ocupan ${granos.length} granos`;
      return {
        texto: `Se piden ${bytes} bytes. ${cuantos}. ${
          nueva
            ? `Sale la etiqueta ${etiqueta}, que se apunta en la memoria y en el puntero ${puntero}.`
            : `El sitio ya llevaba la etiqueta ${etiqueta} desde que se liberó, y el puntero ${puntero} se la queda.`
        }`,
        piezas: ['memoria', ...granos.map(idDeGrano), 'punteros', idDePuntero(puntero)],
      };
    }
    case 'liberado': {
      const { puntero, granos, antes, etiqueta } = suceso;
      return {
        texto: `Se libera el bloque de ${puntero}. ${
          antes === etiqueta
            ? `La memoria saca etiqueta nueva y le vuelve a tocar la ${etiqueta}.`
            : `La memoria pasa de la etiqueta ${antes} a la ${etiqueta}.`
        } El puntero sigue con la suya.`,
        piezas: ['memoria', ...granos.map(idDeGrano), idDePuntero(puntero)],
      };
    }
    case 'reutilizado': {
      const { puntero, granos, antes, etiqueta } = suceso;
      return {
        texto: `Alguien pide el sitio que dejó ${puntero} y lo devuelve. ${
          antes === etiqueta
            ? `Le vuelve a tocar la etiqueta ${etiqueta}.`
            : `Su etiqueta pasa de la ${antes} a la ${etiqueta}.`
        }`,
        piezas: granos.map(idDeGrano),
      };
    }
    case 'usado':
      return { texto: contarUso(suceso), piezas: suceso.caso === 'bien' ? [] : ['cuenta'] };
    case 'liberar-dos-veces':
      return { texto: `El bloque de ${suceso.puntero} ya estaba liberado.` };
    case 'no-cabe':
      return { texto: `No hay sitio seguido para ${suceso.bytes} bytes.` };
    case 'sin-nombres':
      return { texto: 'Ya hay ocho punteros. Empieza de nuevo para pedir más.' };
    case 'no-hay-tal':
      return { texto: `Todavía no hay ningún puntero ${suceso.puntero}.` };
    case 'sin-dibujar':
      return { texto: `El byte ${suceso.byte} cae fuera de los 128 que se dibujan.` };
    case 'ocupado':
      return { texto: `El sitio de ${suceso.puntero} lo tiene alguien ahora. Primero hay que liberarlo.` };
  }
}

function contarUso(suceso: Extract<Suceso, { tipo: 'usado' }>): string {
  const { puntero, byte, grano, delPuntero, deLaMemoria, caso, enSuGrano } = suceso;
  const donde = `Se usa el byte ${byte} de ${puntero}, que cae en el grano ${grano + 1}.`;
  const distintas = `El puntero lleva la ${delPuntero} y la memoria, la ${deLaMemoria}`;
  const iguales = `las dos etiquetas son la ${delPuntero}`;
  switch (caso) {
    case 'bien':
      return `${donde} El byte es suyo y ${iguales}.`;
    case 'se-sale-y-avisa':
      return `${donde} ${distintas}. El procesador avisa.`;
    case 'se-sale-y-calla':
      return enSuGrano
        ? `${donde} No es de su bloque, pero está en su último grano y ${iguales}. Nadie se entera.`
        : `${donde} Es de otro sitio, y por casualidad ${iguales}. Nadie se entera.`;
    case 'viejo-y-avisa':
      return `${donde} El bloque ya no es suyo. ${distintas}. El procesador avisa.`;
    case 'viejo-y-calla':
      return `${donde} El bloque ya no es suyo, y por casualidad ${iguales}. Nadie se entera.`;
  }
}
