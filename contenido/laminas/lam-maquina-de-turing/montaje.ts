/**
 * La máquina de Turing que escribe 0 1 0 1 sin parar, hecha de papel. La cinta es una tira con sus casillas, y lo
 * que falta de ella sigue enrollado a la derecha. La cabeza es un puente de cartón que la cruza: tiene una mirilla
 * para leer, un lápiz para escribir y dos rodillos para moverse, y encima lleva la letra del estado. Detrás está la
 * tabla, de pie, con una tira por fila, y delante, la ficha en la que se apunta la configuración completa.
 *
 * Lo que hay en cada casilla, dónde está la cabeza y qué fila toca lo calcula la máquina del instrumento, paso a
 * paso, con la misma tabla que usa el capítulo. En la tabla se enciende la fila que se acaba de seguir, que es la que
 * explica lo que se ve.
 *
 * Ejes del motor: x a la derecha, y hacia arriba, z hacia quien mira. Una unidad es un centímetro de papel.
 */
import { ceroUno } from '#dominio/instrumentos/ins-maquina-de-turing/catalogo.ts';
import { BLANCO, ejecutar, mirar } from '#dominio/instrumentos/ins-maquina-de-turing/maquina.ts';
import type { Ejecucion, Orden } from '#dominio/instrumentos/ins-maquina-de-turing/maquina.ts';
import type { Montaje, Solido } from '#dominio/montaje/montaje.ts';

export const CASILLAS = 11;
/** Con diez pasos la cabeza llega a la última casilla que se ve. */
export const PASOS = CASILLAS - 1;

export interface Estado {
  readonly paso: number;
  /** Si se está comparando con el principio. Se enciende la ficha, que es donde se ve. */
  readonly comparando?: true;
}

export const REPOSO: Estado = { paso: 0 };

/** La máquina cuando ha dado esos pasos. */
export const trasDar = ({ paso }: Estado): Ejecucion =>
  ejecutar(ceroUno, Math.min(Math.max(Math.trunc(paso), 0), PASOS));

/** La fila que toca ahora, por el estado en que está y lo que lee. */
export const filaQueToca = ({ maquina, estado, cinta, cabeza }: Ejecucion): Orden | undefined =>
  maquina.tabla.find((orden) => orden.estado === estado && orden.lee === mirar(cinta, cabeza));

/** La fila que se cuenta: la que se acaba de seguir y, antes de empezar, la que toca. */
export const filaQueSeCuenta = (ejecucion: Ejecucion): Orden | undefined =>
  ejecucion.ultima === null ? filaQueToca(ejecucion) : ejecucion.maquina.tabla[ejecucion.ultima];

const PASO = 3;
const CINTA = { fondo: 3.4, grosor: 0.08, alto: 1.6 };
const xDe = (casilla: number): number => (casilla - (CASILLAS - 1) / 2) * PASO;
const FIN_DE_LA_CINTA = xDe(CASILLAS - 1) + PASO / 2;

type Puntos = readonly (readonly [x: number, z: number])[];

const rectangulo = (x: number, z: number, ancho: number, alto: number): Puntos => [
  [x - ancho / 2, z - alto / 2],
  [x + ancho / 2, z - alto / 2],
  [x + ancho / 2, z + alto / 2],
  [x - ancho / 2, z + alto / 2],
];

/** La mesa por la que corre la cinta y el rollo de la que falta. */
const MESA: readonly Solido[] = [
  {
    id: 'mesa',
    forma: 'caja',
    en: [0, 0, 0],
    mide: [CASILLAS * PASO + 5, CINTA.alto - 0.1, 5.2],
    material: 'carton',
    tono: -0.15,
    aparte: [0, -1.5, 0],
    turno: 0.9,
  },
  {
    id: 'rollo',
    pieza: 'cinta',
    forma: 'cilindro',
    en: [FIN_DE_LA_CINTA + 0.9, CINTA.alto + 0.9, -CINTA.fondo / 2],
    giro: [90, 0, 0],
    mide: [1.9, CINTA.fondo, 1.9],
    material: 'papel',
    tono: -0.1,
    aparte: [1.5, 2.2, 0],
    turno: 0.5,
  },
];

function casillas({ cinta, cabeza, ultima, maquina }: Ejecucion): readonly Solido[] {
  // La luz se queda un paso en lo que acaba de escribirse.
  const recien = ultima === null || maquina.tabla[ultima]?.escribe === BLANCO ? null : cabeza - 1;
  return Array.from({ length: CASILLAS }, (_, casilla): Solido => {
    const paraCifra = casilla % 2 === 0;
    const simbolo = mirar(cinta, casilla);
    return {
      id: `casilla-${casilla}`,
      pieza: paraCifra ? 'cinta/cifra' : 'cinta/notas',
      forma: 'caja',
      en: [xDe(casilla), CINTA.alto, 0],
      mide: [PASO - 0.06, CINTA.grosor, CINTA.fondo],
      material: 'papel',
      tono: paraCifra ? 0.3 : -0.12,
      luz: casilla === recien ? 1 : 0,
      ...(simbolo === BLANCO
        ? {}
        : { impresos: [{ texto: simbolo, en: [0, 0.1] as const, cuerpo: 2.1, letra: 'codigo' as const }] }),
      aparte: [(casilla - (CASILLAS - 1) / 2) * 0.35, 2.2, 0],
      turno: 0.5,
    };
  });
}

/** El puente y sus tres mecanismos. Todo se mueve con la cabeza, y la letra va encima. */
function cabeza({ cabeza: casilla, estado }: Ejecucion): readonly Solido[] {
  const x = xDe(casilla);
  const [ancho, alto] = [PASO + 1, 5.2];
  const lateral = (lado: -1 | 1): Solido => ({
    id: `lateral-${lado}`,
    pieza: 'cabeza',
    forma: 'hoja',
    en: [x, 0, lado * 2.8],
    giro: [90, 0, 0],
    hoja: {
      contorno: rectangulo(0, -alto / 2, ancho, alto),
      // La cinta y lo que hay en ella se ven a través de la ventana.
      huecos: [rectangulo(0, -2.9, ancho - 1, 3)],
    },
    grosor: 0.2,
    material: 'carton',
    aparte: [0, 1.4, lado * 1.8],
    turno: 0.2,
  });
  const rodillo = (lado: -1 | 1): Solido => ({
    id: `rodillo-${lado}`,
    pieza: 'cabeza/mueve',
    forma: 'cilindro',
    en: [x + lado * 1.6, CINTA.alto + 0.08, -2.5],
    giro: [90, 0, 0],
    mide: [0.7, 5, 0.7],
    material: 'carton',
    tono: -0.5,
    aparte: [lado * 1.6, 2.2, 0],
    turno: 0.3,
  });
  return [
    lateral(-1),
    {
      id: 'techo',
      pieza: 'cabeza',
      forma: 'caja',
      en: [x, alto, 0],
      mide: [ancho, 0.25, 5.8],
      material: 'carton',
      aparte: [0, 2.2, 0],
      turno: 0.1,
    },
    rodillo(-1),
    rodillo(1),
    {
      id: 'mirilla',
      pieza: 'cabeza/lee',
      forma: 'vaso',
      en: [x - 0.85, alto - 1.5, 0.2],
      mide: [1.3, 1.5, 1.3],
      pared: 0.12,
      material: 'papel',
      tono: -0.5,
      aparte: [-3.4, 2, 1.5],
      turno: 0.3,
    },
    {
      id: 'mirada',
      pieza: 'cabeza/lee',
      forma: 'hilo',
      en: [x - 0.85, alto - 1.5, 0.2],
      hasta: [x - 0.2, CINTA.alto + CINTA.grosor, 0.2],
      radio: 0.05,
      material: 'dato',
      luz: 0.4,
      aparte: [-3.4, 2, 1.5],
      turno: 0.3,
    },
    {
      id: 'lapiz',
      pieza: 'cabeza/escribe',
      forma: 'cilindro',
      en: [x + 0.55, CINTA.alto + 0.5, 0.2],
      giro: [0, 0, -14],
      mide: [0.5, 5.6, 0.5],
      material: 'papel',
      tono: -0.35,
      aparte: [3.6, 2.4, 1.5],
      turno: 0.3,
    },
    {
      id: 'mina',
      pieza: 'cabeza/escribe',
      forma: 'cilindro',
      en: [x + 0.43, CINTA.alto + CINTA.grosor, 0.2],
      giro: [0, 0, -14],
      mide: [0.18, 0.5, 0.18],
      material: 'carton',
      tono: -1,
      aparte: [3.6, 2.4, 1.5],
      turno: 0.3,
    },
    {
      id: 'letra',
      pieza: 'estado',
      forma: 'hoja',
      en: [x - 0.7, alto + 0.25, 1.6],
      giro: [80, 0, 0],
      hoja: {
        contorno: rectangulo(0, -1.6, 2.8, 3.2),
        impresos: [{ texto: estado, en: [0, -1.6], cuerpo: 2.4, letra: 'codigo' }],
      },
      grosor: 0.12,
      material: 'papel',
      luz: 0.6,
      aparte: [0, 2.8, 1],
      turno: 0,
    },
  ];
}

const TABLA = { ancho: 25, z: -9.5, abajo: 3.4, alto: 12.2 };
const FILA = 2;
const COLUMNAS = [
  { titulo: 'estado', x: -10.4 },
  { titulo: 'lee', x: -5.6 },
  { titulo: 'escribe', x: -0.4 },
  { titulo: 'va a la', x: 5.2 },
  { titulo: 'pasa a', x: 10.4 },
] as const;
const alturaDeFila = (lugar: number): number => TABLA.abajo + TABLA.alto - 3.4 - lugar * (FILA + 0.2);

const enTabla = (simbolo: string): string => (simbolo === BLANCO ? 'nada' : simbolo);

function tabla(ejecucion: Ejecucion, comparando: boolean): readonly Solido[] {
  const contada = comparando ? undefined : filaQueSeCuenta(ejecucion);
  return [
    {
      id: 'tablero',
      pieza: 'tabla',
      forma: 'hoja',
      en: [0, 0, TABLA.z],
      giro: [86, 0, 0],
      hoja: {
        contorno: rectangulo(0, -(TABLA.abajo + TABLA.alto) / 2, TABLA.ancho + 2, TABLA.abajo + TABLA.alto),
        impresos: COLUMNAS.map(({ titulo, x }) => ({
          texto: titulo,
          en: [x, -(TABLA.abajo + TABLA.alto - 1.3)] as const,
          cuerpo: 1.16,
        })),
      },
      grosor: 0.2,
      material: 'carton',
      aparte: [0, 4, -2.5],
      turno: 0.7,
    },
    ...ejecucion.maquina.tabla.map((orden, lugar): Solido => {
      const { estado, lee, escribe, sigue } = orden;
      const textos = [
        estado,
        enTabla(lee),
        enTabla(escribe),
        orden.mueve === 1 ? 'derecha' : 'izquierda',
        sigue,
      ];
      return {
        id: `fila-${estado}`,
        pieza: `tabla/${estado}`,
        forma: 'hoja',
        // El tablero está un poco echado hacia atrás, y las tiras con él.
        en: [0, alturaDeFila(lugar), TABLA.z + 0.45 - alturaDeFila(lugar) * Math.tan((4 * Math.PI) / 180)],
        giro: [86, 0, 0],
        hoja: {
          contorno: rectangulo(0, 0, TABLA.ancho, FILA),
          impresos: textos.map((texto, i) => ({
            texto,
            en: [COLUMNAS[i]?.x ?? 0, 0] as const,
            cuerpo: texto.length === 1 ? 1.3 : 0.98,
            letra: texto.length === 1 ? ('codigo' as const) : ('interfaz' as const),
          })),
        },
        grosor: 0.1,
        material: 'papel',
        tono: 0.25,
        luz: orden === contada ? 1 : 0,
        aparte: [0, 4, 0.5 + lugar * 0.4],
        turno: 0.6,
      };
    }),
  ];
}

/** La ficha en la que cabe todo lo que hace falta para seguir otro día. */
function configuracion({ cinta, cabeza: casilla, estado }: Ejecucion, comparando: boolean): Solido {
  const escrito = Array.from({ length: CASILLAS }, (_, i) => {
    const simbolo = mirar(cinta, i);
    return simbolo === BLANCO ? '_' : simbolo;
  }).join(' ');
  return {
    id: 'ficha',
    pieza: 'configuracion',
    forma: 'hoja',
    en: [-5, 0, 7.6],
    giro: [38, 0, 0],
    hoja: {
      contorno: rectangulo(0, -1.9, 19, 3.8),
      impresos: [
        { texto: escrito, en: [0, -2.7], cuerpo: 1.05, letra: 'codigo' },
        { texto: `letra ${estado}, cabeza en la casilla ${casilla}`, en: [0, -1], cuerpo: 0.85 },
      ],
    },
    grosor: 0.12,
    material: 'papel',
    luz: comparando ? 1 : 0,
    aparte: [0, 1, 4],
    turno: 0.8,
  };
}

export function montaje(estado: Estado): Montaje {
  const ejecucion = trasDar(estado);
  const comparando = estado.comparando === true;
  return {
    metros: 0.01,
    pose: { mira: [-0.7, 6.6, -2], distancia: 78, grados: -13, altura: 27 },
    solidos: [
      ...MESA,
      ...casillas(ejecucion),
      ...cabeza(ejecucion),
      ...tabla(ejecucion, comparando),
      configuracion(ejecucion, comparando),
    ],
  };
}

/** Los pasos que cuenta el recorrido, dos vueltas enteras a la tabla. Después mira cómo ha quedado todo. */
const CONTADOS = 8;

/** En qué estado está el dibujo en cada paso del recorrido: cada uno cuenta el paso que se acaba de dar. */
export function estadoDelPaso(recorrido: string, paso: number): Estado {
  if (recorrido !== 'ocho-pasos' || paso < 0 || paso > CONTADOS + 1)
    throw new RangeError(`El montaje no conoce el paso ${String(paso + 1)} de «${recorrido}»`);
  return paso > CONTADOS ? { paso: CONTADOS, comparando: true } : { paso };
}
