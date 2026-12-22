/**
 * La estampa: el dibujo de una lámina tal como sale de la construcción. Es lo primero que se ve, lo que
 * se imprime y lo que queda sin JavaScript. Quien dibuja decide cómo la hace; la lámina solo necesita
 * saber dónde ha quedado cada pieza y qué letras se leen.
 */
import type { ReactNode } from 'react';
import type { PiezaDibujada } from '#dominio/anatomia/cotejo.ts';
import type { Caja } from '#dominio/anatomia/geometria.ts';
import type { Lamina } from '#dominio/anatomia/lamina.ts';
import type { TipoDeRelacion } from '#dominio/anatomia/relacion.ts';
import type { RotuloVisto } from '#dominio/anatomia/visto.ts';
import type { IdPieza } from '#dominio/compartido/identificadores.ts';

export interface PiezaEstampada extends PiezaDibujada {
  readonly caja: Caja;
}

export interface Estampa {
  readonly nodo: ReactNode;
  /** Qué se ve, en una frase, para quien no lo ve. */
  readonly titulo: string;
  /** Medidas del lienzo. Las cajas van en estas unidades. */
  readonly ancho: number;
  readonly alto: number;
  /** Píxeles por debajo de los cuales el dibujo se desliza en lugar de encoger. */
  readonly anchoMinimo: number;
  /** CSS propio de esta estampa. */
  readonly estilos: string;
  readonly piezas: readonly PiezaEstampada[];
  /** Los textos que se leen a su tamaño natural. */
  readonly rotulos: readonly RotuloVisto[];
}

export interface AtributosDeRelacionEstampada {
  readonly 'data-relacion': string;
  readonly 'data-desde': IdPieza;
  readonly 'data-hacia': IdPieza;
  readonly 'data-tipo': TipoDeRelacion;
}

/** Lo que recibe quien dibuja una estampa a mano: los atributos que hacen tocable lo que dibuja. */
export interface Marcador {
  readonly pieza: (id: IdPieza) => { readonly 'data-pieza': IdPieza };
  /** Entre dos piezas puede haber más de una relación; entonces hay que decir cuál, con su verbo. */
  readonly relacion: (desde: IdPieza, hacia: IdPieza, tipo?: TipoDeRelacion) => AtributosDeRelacionEstampada;
}

/** Marcar una pieza o una relación que la lámina no tiene es un error, y se dice al construir. */
export function crearMarcador({ id: lamina, piezas, relaciones }: Lamina): Marcador {
  const ids = new Set(piezas.map(({ id }) => id));
  return {
    pieza: (id) => {
      if (!ids.has(id)) throw new Error(`El dibujo de ${lamina} marca la pieza «${id}», que no existe`);
      return { 'data-pieza': id };
    },
    relacion: (desde, hacia, tipo) => {
      const candidatas = relaciones.filter(
        (una) => una.desde === desde && una.hacia === hacia && (tipo ?? una.tipo) === una.tipo,
      );
      const [una, otra] = candidatas;
      if (una === undefined) {
        throw new Error(`El dibujo de ${lamina} marca una relación de «${desde}» a «${hacia}» que no existe`);
      }
      if (otra !== undefined) {
        throw new Error(`Entre «${desde}» y «${hacia}» hay varias relaciones en ${lamina}: di el verbo`);
      }
      return {
        'data-relacion': String(relaciones.indexOf(una)),
        'data-desde': desde,
        'data-hacia': hacia,
        'data-tipo': una.tipo,
      };
    },
  };
}
