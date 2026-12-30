/**
 * Dos páginas virtuales arriba, dos marcos abajo y, en medio, la tabla que dice a cuál lleva cada una.
 *
 * Una página tiene 16 casillas de 256 bytes y cada casilla mide 2 unidades, así que la casilla 4 de arriba está
 * justo encima de la casilla 4 de abajo. Ejes del motor: x a la derecha, y hacia arriba, z hacia quien mira. Cada
 * unidad es un centímetro de papel.
 */
import { suPaso, suRecorrido } from '#dominio/montaje/contrato.ts';
import type { EstadoDelPaso, SinCambio } from '#dominio/montaje/contrato.ts';
import type { Impreso, Montaje, Solido, V3 } from '#dominio/montaje/montaje.ts';

export const CASILLAS = 16;
export const OBJETOS = [
  { id: 'ana', nombre: 'Ana', pagina: 1, casilla: 1 },
  { id: 'eva', nombre: 'Eva', pagina: 1, casilla: 9 },
  { id: 'leo', nombre: 'Leo', pagina: 2, casilla: 4 },
  { id: 'sol', nombre: 'Sol', pagina: 2, casilla: 14 },
] as const;

/** Lo que ya se ha hecho: nada, copiar a Leo, copiar también a Sol, cambiar la tabla o devolver el marco. */
export const PASOS = ['separadas', 'copiado-leo', 'copiadas', 'cambiada', 'devuelto'] as const;
export type Paso = (typeof PASOS)[number];

export interface Estado {
  readonly paso: Paso;
}

export const REPOSO: Estado = { paso: 'separadas' };

const JUNTAS: Estado = { paso: 'devuelto' };
const PASOS_DE = {
  juntar: [REPOSO, REPOSO, { paso: 'copiado-leo' }, { paso: 'copiadas' }, { paso: 'cambiada' }, JUNTAS],
  'leer-a-leo': [JUNTAS, JUNTAS, JUNTAS, JUNTAS],
} as const;
export const estadoDelPaso = ((recorrido, paso) =>
  suPaso<Estado>(PASOS_DE[suRecorrido(PASOS_DE, recorrido)], paso)) satisfies EstadoDelPaso<Estado>;

export const SIN_CAMBIO: SinCambio = {
  'leer-a-leo':
    'Leer no mueve nada. Las páginas ya están juntas, y se sigue el camino de la dirección hasta Leo.',
};

const yaEsta = (estado: Estado, paso: Paso): boolean => PASOS.indexOf(estado.paso) >= PASOS.indexOf(paso);

/** Cuánta memoria ocupan las dos páginas, en KiB. Es lo que imprime el programa del capítulo. */
export const kibDeVerdad = (estado: Estado): number => (yaEsta(estado, 'devuelto') ? 4 : 8);

/** A qué marco lleva una página virtual. */
export const marcoDe = (pagina: 1 | 2, estado: Estado): 1 | 2 =>
  pagina === 2 && !yaEsta(estado, 'cambiada') ? 2 : 1;

const CASILLA = 2;
const LARGO = CASILLAS * CASILLA;
const SEPARACION = 4;
const FONDO = 6;
const GRUESO = 0.4;
const ALTO_DE_LAS_VIRTUALES = 16;
const ALTO_DE_LA_TABLA = 8;

const centroDe = (numero: 1 | 2): number => ((numero === 1 ? -1 : 1) * (LARGO + SEPARACION)) / 2;
const enCasilla = (numero: 1 | 2, casilla: number): number =>
  centroDe(numero) - LARGO / 2 + (casilla + 0.5) * CASILLA;

const rotulos = (pagina: 1 | 2): readonly Impreso[] =>
  OBJETOS.filter((objeto) => objeto.pagina === pagina).map(({ nombre, casilla }) => ({
    texto: nombre,
    en: [-LARGO / 2 + (casilla + 0.5) * CASILLA, 0],
    cuerpo: 0.9,
    letra: 'codigo',
  }));

const virtual = (pagina: 1 | 2): Solido => ({
  id: `pagina-${pagina}`,
  pieza: `pagina-${pagina}`,
  forma: 'caja',
  en: [centroDe(pagina), ALTO_DE_LAS_VIRTUALES, 0],
  mide: [LARGO, 0.15, FONDO],
  material: 'papel',
  impresos: rotulos(pagina),
  aparte: [0, 4, 0],
  turno: 0,
});

/** Una línea de la tabla con sus dos hilos: el que baja de la página y el que llega al marco. */
function linea(pagina: 1 | 2, estado: Estado): readonly Solido[] {
  const x = pagina === 1 ? -4 : 4;
  const marco = marcoDe(pagina, estado);
  const base: V3 = [x, ALTO_DE_LA_TABLA, 0];
  const comun = { pieza: 'tabla', material: 'cobre', radio: 0.12, turno: 0.4 } as const;
  return [
    {
      id: `linea-${pagina}`,
      pieza: 'tabla',
      forma: 'caja',
      en: base,
      mide: [6, 0.6, 4],
      material: 'carton',
      impresos: [{ texto: `${pagina} → ${marco}`, en: [0, 0], cuerpo: 1.2, letra: 'codigo' }],
      turno: 0.4,
    },
    {
      ...comun,
      id: `baja-${pagina}`,
      forma: 'hilo',
      en: [centroDe(pagina), ALTO_DE_LAS_VIRTUALES, 0],
      hasta: [x, ALTO_DE_LA_TABLA + 0.6, 0],
    },
    {
      ...comun,
      id: `llega-${pagina}`,
      forma: 'hilo',
      en: base,
      hasta: [centroDe(marco) + (pagina - 1.5) * 2, GRUESO, 0],
      luz: pagina === 2 && marco === 1 ? 0.6 : 0,
    },
  ];
}

const objeto = (id: string, pieza: string, en: V3, luz: number): Solido => ({
  id,
  pieza,
  forma: 'caja',
  en,
  mide: [CASILLA * 0.84, 1.2, FONDO * 0.7],
  material: 'dato',
  luz,
  aparte: [0, 3, 0],
  turno: 0.8,
});

/** Los huecos del marco que se queda, uno a uno: las casillas en las que no hay nadie al final. */
const HUECOS = Array.from({ length: CASILLAS }, (_, casilla) => casilla).filter(
  (casilla) => !OBJETOS.some((otro) => otro.casilla === casilla),
);

export function montaje(estado: Estado): Montaje {
  const devuelto = yaEsta(estado, 'devuelto');
  const suelo = (numero: 1 | 2): Solido => ({
    id: `marco-${numero}`,
    pieza: `marco-${numero}`,
    forma: 'caja',
    // El marco que sobra se aparta de la mesa: ya no es del programa.
    en: numero === 2 && devuelto ? [centroDe(2), -6, -14] : [centroDe(numero), 0, 0],
    mide: [LARGO, GRUESO, FONDO],
    material: 'silicio',
    tono: numero === 2 && devuelto ? -0.6 : 0,
    turno: 0.6,
  });
  const propios = OBJETOS.filter(({ pagina }) => pagina === 1).map(({ id, casilla }) =>
    objeto(id, `marco-1/${id}`, [enCasilla(1, casilla), GRUESO, 0], 1),
  );
  const ajenos = OBJETOS.filter(({ pagina }) => pagina === 2).flatMap(({ id, casilla }) => [
    // En el marco viejo queda una copia que ya no lee nadie, y se va con él.
    ...(devuelto
      ? []
      : [
          objeto(
            id,
            `marco-2/${id}`,
            [enCasilla(2, casilla), GRUESO, 0],
            marcoDe(2, estado) === 2 ? 1 : 0.15,
          ),
        ]),
    ...(yaEsta(estado, id === 'leo' ? 'copiado-leo' : 'copiadas')
      ? [objeto(`copia-de-${id}`, `marco-1/copia-de-${id}`, [enCasilla(1, casilla), GRUESO, 0], 1)]
      : []),
  ]);
  return {
    metros: 0.01,
    pose: { mira: [0, 6, 0], distancia: 88, grados: -24, altura: 28 },
    solidos: [
      virtual(1),
      virtual(2),
      ...linea(1, estado),
      ...linea(2, estado),
      suelo(1),
      suelo(2),
      ...propios,
      ...ajenos,
      ...HUECOS.map((casilla): Solido => ({
        id: `hueco-${casilla}`,
        pieza: 'marco-1/huecos',
        forma: 'caja',
        en: [enCasilla(1, casilla), GRUESO, 0],
        mide: [CASILLA * 0.84, 0.1, FONDO * 0.7],
        material: 'papel',
        tono: -0.3,
        turno: 0.8,
      })),
      {
        id: 'puntero-a-leo',
        pieza: 'puntero-a-leo',
        forma: 'hilo',
        en: [enCasilla(2, 4), ALTO_DE_LAS_VIRTUALES + 7, 8],
        hasta: [enCasilla(2, 4), ALTO_DE_LAS_VIRTUALES + 0.15, 0],
        radio: 0.14,
        material: 'laca',
        turno: 0,
      },
    ],
  };
}
