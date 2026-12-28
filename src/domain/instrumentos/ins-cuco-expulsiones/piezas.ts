/** Las piezas de las dos tablas: las casillas, las claves, el grupo que se las disputa y las expulsiones. */
import type { PiezaViva } from '#dominio/laboratorios/nucleo/motor.ts';
import type { Estado } from './motor.ts';
import { cuantas, NOMBRE_DE_TABLA } from './palabras.ts';
import { casillaDe, clavesDentro, dondeEsta, grupoDe, laOtra, loQueHay } from './tablas.ts';
import type { Grupo, Sitio, Tabla } from './tablas.ts';

export const deClave = (clave: number): string => `clave-${clave}`;
export const deCasilla = ({ tabla, casilla }: Sitio): string => `casilla-${tabla + 1}-${casilla}`;

export const piezas = ({ tablas, enElAire }: Estado): readonly string[] => [
  ...([0, 1] as const).flatMap((tabla) => tablas[tabla].map((_, casilla) => deCasilla({ tabla, casilla }))),
  ...(enElAire === null ? [] : [deClave(enElAire.clave)]),
  'grupo',
  'expulsiones',
];

/** Con las claves que están dentro de una casilla. */
export const todasLasPiezas = (estado: Estado): readonly string[] => [
  ...piezas(estado),
  ...clavesDentro(estado.tablas).map(deClave),
];

/** El grupo del que se está hablando: el de la que está en el aire o, si no hay ninguna, el más grande. */
export function elGrupo({ tablas, enElAire }: Estado): Grupo {
  const todas = clavesDentro(tablas);
  if (enElAire !== null) return grupoDe([...todas, enElAire.clave], enElAire.clave);
  // Entre dos con las mismas claves, el que tiene menos casillas, que es el que está más cerca de llenarse.
  const [mayor = { claves: [], casillas: [] }] = todas
    .map((clave) => grupoDe(todas, clave))
    .toSorted(
      (uno, otro) => otro.claves.length - uno.claves.length || uno.casillas.length - otro.casillas.length,
    );
  return mayor;
}

function examinarCasilla({ tablas }: Estado, sitio: Sitio): PiezaViva {
  const clave = loQueHay(tablas, sitio);
  return {
    id: deCasilla(sitio),
    padre: null,
    nombre: `Casilla ${sitio.casilla} de la ${NOMBRE_DE_TABLA[sitio.tabla]} tabla`,
    valor: clave === null ? 'vacía' : `la ${clave}`,
    explicacion:
      sitio.tabla === 0
        ? `Aquí pueden ir las claves que acaban en ${sitio.casilla}.`
        : `Aquí pueden ir las claves que tienen un ${sitio.casilla} en las decenas.`,
    partes: clave === null ? [] : [deClave(clave)],
    relaciones: [],
  };
}

function examinarClave(estado: Estado, clave: number): PiezaViva | null {
  const { tablas, enElAire } = estado;
  const sitio = dondeEsta(tablas, clave);
  const volando = enElAire?.clave === clave ? enElAire : null;
  if (sitio === null && volando === null) return null;
  const tablaDeLaOtra: Tabla = volando?.hacia ?? laOtra(sitio?.tabla ?? 0);
  const otra: Sitio = { tabla: tablaDeLaOtra, casilla: casillaDe(clave, tablaDeLaOtra) };
  const ocupada = loQueHay(tablas, otra);
  return {
    id: deClave(clave),
    padre: volando === null && sitio !== null ? deCasilla(sitio) : null,
    nombre: `La ${clave}`,
    valor:
      volando !== null
        ? estado.rendido
          ? 'sin sitio'
          : `en el aire, hacia la ${NOMBRE_DE_TABLA[volando.hacia]} tabla`
        : `en la ${NOMBRE_DE_TABLA[sitio?.tabla ?? 0]} tabla`,
    explicacion:
      volando !== null
        ? `Le toca la casilla ${otra.casilla}, y ${ocupada === null ? 'está vacía' : `ahí está la ${ocupada}`}.`
        : `Si la echan, irá a la casilla ${otra.casilla} de la ${NOMBRE_DE_TABLA[otra.tabla]} tabla, y ${
            ocupada === null ? 'está vacía' : `ahí está la ${ocupada}`
          }.`,
    partes: [],
    relaciones: [
      {
        tipo: 'apunta',
        hacia: deCasilla(otra),
        explicacion: volando === null ? 'Es su otra casilla.' : 'Es la casilla a la que va.',
      },
    ],
  };
}

function examinarGrupo(estado: Estado): PiezaViva {
  const { claves, casillas } = elGrupo(estado);
  const [hay, sitios] = [claves.length, casillas.length];
  return {
    id: 'grupo',
    padre: null,
    nombre: estado.enElAire === null ? 'El grupo más grande' : `El grupo de la ${estado.enElAire.clave}`,
    valor: `${cuantas(hay, 'clave')} para ${cuantas(sitios, 'casilla')}`,
    explicacion:
      hay > sitios
        ? 'Hay más claves que casillas, y ninguna puede ir a otro sitio. No caben.'
        : hay === sitios && hay > 0
          ? 'Van justas. Si llega otra clave con sus dos casillas aquí, ya no cabrá.'
          : 'Son las claves que se disputan casillas y las casillas que se disputan. Caben mientras no haya más claves que casillas.',
    partes: [],
    relaciones: [],
  };
}

export function examinar(estado: Estado, id: string): PiezaViva | null {
  if (id === 'grupo') return examinarGrupo(estado);
  if (id === 'expulsiones') {
    return {
      ...{ id, padre: null, nombre: 'Las expulsiones seguidas', valor: String(estado.expulsiones) },
      explicacion: 'Las que lleva esta clave desde que llegó. A las doce el programa se rinde.',
      ...{ partes: [], relaciones: [] },
    };
  }
  const [, clave] = /^clave-([1-9]\d?)$/u.exec(id) ?? [];
  if (clave !== undefined) return examinarClave(estado, Number(clave));
  const [, tabla, casilla] = /^casilla-([12])-(\d)$/u.exec(id) ?? [];
  if (casilla === undefined || Number(casilla) >= estado.tablas[0].length) return null;
  return examinarCasilla(estado, { tabla: tabla === '1' ? 0 : 1, casilla: Number(casilla) });
}
