/**
 * La CPU mínima, con la memoria hecha un armario de dieciséis cajones.
 *
 * Todo lo que se ve sale de la máquina de `ins-cpu-minima`: qué cajón está abierto, qué cables llevan algo en este
 * momento y qué da cada puerta. La ALU son ocho pisos, uno por cifra, con el de las unidades arriba. En ese piso están
 * sus diez NAND, a su escala, y se puede bajar hasta ellas.
 */
import { cable, cifras, patas, puerta } from '#dominio/circuitos/en-relieve.ts';
import type { DeQuien, Punto } from '#dominio/circuitos/en-relieve.ts';
import { calcular, CIFRAS, NAND_DE_UNA_CIFRA } from '#dominio/instrumentos/ins-cpu-minima/alu.ts';
import type { Cable, Cifra, IdDeNand } from '#dominio/instrumentos/ins-cpu-minima/alu.ts';
import {
  arrancar,
  celdaDe,
  ciclo,
  codigoDe,
  desensamblar,
  direccionDe,
  ensamblar,
  mandosDe,
  ordenDe,
} from '#dominio/instrumentos/ins-cpu-minima/maquina.ts';
import type { Maquina } from '#dominio/instrumentos/ins-cpu-minima/maquina.ts';
import { DOS_NUMEROS } from '#dominio/instrumentos/ins-cpu-minima/programas.ts';
import { suPaso, suRecorrido } from '#dominio/montaje/contrato.ts';
import type { EstadoDelPaso } from '#dominio/montaje/contrato.ts';
import type { Montaje, Solido, V3 } from '#dominio/montaje/montaje.ts';

/** Hasta dónde ha llegado lo que pasa en un ciclo, en orden. Entre un flanco y el siguiente, todo empieza en `nada`. */
const FRENTES = ['nada', 'codigo', 'direccion', 'todo'] as const;
export type Frente = (typeof FRENTES)[number];

export interface Estado {
  readonly maquina: Maquina;
  readonly frente: Frente;
  /** Lo que se levanta del tablero, dentro de la cifra de las unidades, para seguirlo sin perderse. */
  readonly enAlto: readonly Cable[];
}

const haLlegado = (frente: Frente, hasta: Frente): boolean =>
  FRENTES.indexOf(frente) >= FRENTES.indexOf(hasta);

const tras = (memoria: readonly number[], ciclos: number): Maquina => {
  let maquina = arrancar(memoria);
  for (let i = 0; i < ciclos; i += 1) ({ maquina } = ciclo(maquina));
  return maquina;
};
const en = (
  memoria: readonly number[],
  ciclos: number,
  frente: Frente,
  enAlto: readonly Cable[] = [],
): Estado => ({
  maquina: tras(memoria, ciclos),
  frente,
  enAlto,
});

export const REPOSO: Estado = en(DOS_NUMEROS, 0, 'nada');

/** Trae un número y salta si es 0. */
const SALTA_SI = (numero: number): readonly number[] =>
  ensamblar(['LOAD 2', 'JZ 15', numero, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0]);

/** Un estado por cada paso escrito en la lámina. */
export const PASOS = {
  'un-load': [
    en(DOS_NUMEROS, 0, 'direccion'),
    en(DOS_NUMEROS, 0, 'todo'),
    en(DOS_NUMEROS, 1, 'nada'),
    en(DOS_NUMEROS, 1, 'codigo'),
    en(DOS_NUMEROS, 1, 'direccion'),
    en(DOS_NUMEROS, 1, 'todo'),
    en(DOS_NUMEROS, 2, 'todo'),
    en(DOS_NUMEROS, 3, 'nada'),
  ],
  'un-salto': [
    en(SALTA_SI(9), 4, 'nada'),
    en(SALTA_SI(9), 5, 'codigo'),
    en(SALTA_SI(9), 5, 'todo'),
    en(SALTA_SI(0), 5, 'codigo'),
    en(SALTA_SI(0), 5, 'todo'),
  ],
  'hasta-las-puertas': [
    en(DOS_NUMEROS, 5, 'codigo'),
    en(DOS_NUMEROS, 5, 'todo'),
    // Lo que entra en la cifra y lo que sale. Y después, las dos puertas por las que pasa el acarreo.
    en(DOS_NUMEROS, 5, 'todo', ['a', 'b', 'suma', 'acarreo']),
    en(DOS_NUMEROS, 5, 'todo', ['n1', 'acarreo']),
    en(DOS_NUMEROS, 6, 'nada'),
  ],
} satisfies Readonly<Record<string, readonly Estado[]>>;

export const estadoDelPaso = ((recorrido, paso) =>
  suPaso<Estado>(PASOS[suRecorrido(PASOS, recorrido)], paso)) satisfies EstadoDelPaso<Estado>;

/* ---- El armario ---- */

const ARMARIO = { x: -20, z: -4, columnas: 4, ancho: 4, alto: 2.7, fondo: 5 } as const;

/** El 0 arriba a la izquierda, y de ahí en el orden en que se lee. */
const sitioDelCajon = (celda: number): V3 => [
  ARMARIO.x + ((celda % ARMARIO.columnas) - 1.5) * ARMARIO.ancho,
  0.4 + (3 - Math.floor(celda / ARMARIO.columnas)) * ARMARIO.alto,
  ARMARIO.z,
];

function cajon(celda: number, contenido: number, abierto: boolean): readonly Solido[] {
  const [x, y, z] = sitioDelCajon(celda);
  const sale = abierto ? 3.2 : 0;
  const quien = { pieza: 'memoria/celda', aparte: [0, 0, 5 + (celda % 4) * 1.2], turno: 0.8 } as const;
  return [
    {
      ...quien,
      id: `cajon-${celda}`,
      forma: 'caja',
      en: [x, y + 0.15, z + sale],
      mide: [ARMARIO.ancho - 0.5, ARMARIO.alto - 0.9, ARMARIO.fondo],
      material: 'carton',
      tono: 0.15,
      luz: abierto ? 0.35 : 0,
    },
    {
      // La cara de delante, girada para que lo impreso se lea de frente.
      ...quien,
      id: `cajon-${celda}-frente`,
      forma: 'caja',
      en: [x, y + ARMARIO.alto / 2 - 0.15, z + ARMARIO.fondo / 2 + sale],
      giro: [90, 0, 0],
      mide: [ARMARIO.ancho - 0.25, 0.25, ARMARIO.alto - 0.3],
      material: 'papel',
      luz: abierto ? 0.6 : 0,
      impresos: [
        { texto: String(celda), en: [-1.1, -0.66], cuerpo: 1.15, tinta: 'acento', letra: 'codigo' },
        { texto: String(contenido), en: [0.3, 0.45], cuerpo: 1.4, letra: 'codigo' },
      ],
    },
  ];
}

const ANCHO_DEL_ARMARIO = ARMARIO.ancho * ARMARIO.columnas;
const ALTO_DEL_ARMARIO = ARMARIO.alto * 4;

/** Las maderas: fondo, lados, suelo y techo. */
const MUEBLE: readonly Solido[] = (
  [
    ['fondo', [ARMARIO.x, 0, ARMARIO.z - 2.8], [ANCHO_DEL_ARMARIO + 0.8, ALTO_DEL_ARMARIO + 0.8, 0.4]],
    [
      'izquierda',
      [ARMARIO.x - ANCHO_DEL_ARMARIO / 2 - 0.2, 0, ARMARIO.z],
      [0.4, ALTO_DEL_ARMARIO + 0.8, 5.2],
    ],
    ['derecha', [ARMARIO.x + ANCHO_DEL_ARMARIO / 2 + 0.2, 0, ARMARIO.z], [0.4, ALTO_DEL_ARMARIO + 0.8, 5.2]],
    ['suelo', [ARMARIO.x, 0, ARMARIO.z], [ANCHO_DEL_ARMARIO, 0.4, 5.2]],
    ['techo', [ARMARIO.x, ALTO_DEL_ARMARIO + 0.4, ARMARIO.z], [ANCHO_DEL_ARMARIO, 0.4, 5.2]],
  ] as const
).map(([cual, en, mide]) => ({
  id: `mueble-${cual}`,
  pieza: 'memoria',
  forma: 'caja',
  en,
  mide,
  material: 'carton',
  tono: -0.35,
}));

/* ---- Los registros ---- */

const CASILLA = 0.95;
const TARJETA = 0.5;

const REGISTROS = {
  contador: { x: -5, z: 9, bits: 4, rotulo: 'contador' },
  'instruccion/codigo': { x: 2.2, z: 9, bits: 4, rotulo: 'código' },
  'instruccion/direccion': { x: 6.6, z: 9, bits: 4, rotulo: 'dirección' },
  dato: { x: -3, z: -5, bits: 8, rotulo: 'dato' },
  acumulador: { x: 19, z: -5, bits: 8, rotulo: 'acumulador' },
} as const;
type Registro = keyof typeof REGISTROS;

const DE_LOS_REGISTROS = { aparte: [0, 4, 0], turno: 0.4 } as const;

function registro(cual: Registro, valor: number): readonly Solido[] {
  const { x, z, bits, rotulo } = REGISTROS[cual];
  const quien: DeQuien = { pieza: cual, ...DE_LOS_REGISTROS };
  return [
    {
      ...quien,
      id: `${cual}-tarjeta`,
      forma: 'caja',
      en: [x, 0.15, z],
      mide: [CASILLA * bits + 0.5, TARJETA, 3.2],
      material: 'carton',
      impresos: [
        { texto: rotulo, en: [0, -1.05], cuerpo: 0.7 },
        { texto: String(valor), en: [0, 1.1], cuerpo: 0.75, tinta: 'acento', letra: 'codigo' },
      ],
    },
    cifras(`${cual}-cifras`, { valor, cuantas: bits, en: [x, 0.15 + TARJETA, z], casilla: CASILLA }, quien),
  ];
}

/* ---- La ALU: ocho pisos ---- */

const TORRE = { x: 8.5, z: -5, planta: 1.25, ancho: 7.4, fondo: 4.6 } as const;
/** Una unidad de dentro, en unidades de fuera. */
const ESCALA = 0.19;
const EN_LA_CIFRA: V3 = [TORRE.x, 0.4 + (CIFRAS - 1) * TORRE.planta + 0.36, TORRE.z];

const piso = (lugar: number): number => 0.4 + (CIFRAS - 1 - lugar) * TORRE.planta;

function pisoDeLaAlu(lugar: number, { acarreo, sale }: Cifra): readonly Solido[] {
  const y = piso(lugar);
  // De arriba abajo, cada uno se aparta un poco menos: los pisos se abren como un acordeón.
  const quien: DeQuien = {
    pieza: 'alu/cifra',
    aparte: [0, (CIFRAS - 1 - lugar) * 1.6, 0],
    turno: 0.6,
  };
  return [
    {
      ...quien,
      id: `alu-cifra-${lugar}`,
      forma: 'caja',
      en: [TORRE.x, y, TORRE.z],
      mide: [TORRE.ancho, 0.34, TORRE.fondo],
      material: 'carton',
      tono: lugar % 2 === 0 ? 0.1 : -0.1,
    },
    {
      ...quien,
      id: `alu-cifra-${lugar}-sale`,
      forma: 'caja',
      en: [TORRE.x + TORRE.ancho / 2 + 0.45, y, TORRE.z],
      mide: [0.7, 0.5, 1.4],
      material: 'papel',
      luz: sale,
    },
    ...(lugar === CIFRAS - 1
      ? []
      : [
          {
            // El acarreo baja al piso siguiente, que es la cifra que vale el doble.
            ...quien,
            id: `alu-acarreo-${lugar}`,
            forma: 'cilindro',
            en: [TORRE.x - TORRE.ancho / 2 + 0.3, y - TORRE.planta + 0.34, TORRE.z + TORRE.fondo / 2 - 0.35],
            mide: [0.35, TORRE.planta - 0.34, 0.35],
            material: 'cobre',
            luz: acarreo,
          } as const,
        ]),
  ];
}

/** Dónde va cada NAND en el plano de una cifra, siguiendo el orden en que contestan. */
const PLANO: Readonly<Record<IdDeNand, Punto>> = {
  n1: [-13, 0],
  n2: [-6.5, -4],
  n3: [-6.5, 4],
  n4: [0, 0],
  n5: [6, 3.6],
  n6: [12, -1.5],
  n7: [12, 5],
  suma: [18, 1.8],
  acarreo: [18, 8.2],
  y: [-6.5, 9.4],
};

const ENTRADAS: Readonly<Record<'a' | 'b' | 'llega', Punto>> = {
  a: [-19.5, -4],
  b: [-19.5, 4],
  llega: [-19.5, 7.6],
};

const esEntrada = (cual: Cable): cual is 'a' | 'b' | 'llega' =>
  cual === 'a' || cual === 'b' || cual === 'llega';

/** La que mira los dos números que se suman. De ella sale el acarreo, y tiene su propia ficha. */
const LA_PRIMERA: DeQuien = { pieza: 'alu/cifra/nand/primera' };

/** Una cifra por dentro: sus diez NAND, con lo que da cada una. Contestan siempre, las esté usando alguien o no. */
export function cifraPorDentro({ entran, puertas }: Cifra, enAlto: readonly Cable[] = []): Montaje {
  const quien: DeQuien = { pieza: 'alu/cifra/nand' };
  const vale = (cual: Cable): number => (esEntrada(cual) ? entran[cual] : puertas[cual]);
  const sube = (cual: Cable): number => (enAlto.includes(cual) ? 3 : 0);
  /** Un cable va enganchado a lo que une, y sube con ello. */
  const pata = (cual: Cable, [x, z]: Punto): V3 => [x, 1.1 + sube(cual), z];
  /** Los que se saltan alguna puerta para llegar a la suya van por debajo de ella, y no le tapan el nombre. */
  const porDebajo = (de: V3, a: V3): readonly V3[] => [
    de,
    [de[0] + 0.5, 0.3, de[2]],
    [a[0] - 0.5, 0.3, a[2]],
    a,
  ];
  const sale = (cual: Cable): Punto =>
    esEntrada(cual) ? [ENTRADAS[cual][0] + 1.3, ENTRADAS[cual][1]] : patas(PLANO[cual]).sale;
  return {
    metros: 0.01 * ESCALA,
    pose: { mira: [0, 0, 2], distancia: 54, grados: -14, altura: 58 },
    solidos: [
      ...(['a', 'b', 'llega'] as const).map((cual): Solido => ({
        id: `entra-${cual}`,
        pieza: 'alu/cifra',
        forma: 'caja',
        en: [ENTRADAS[cual][0], sube(cual), ENTRADAS[cual][1]],
        mide: [2.6, 1.2, 2],
        material: 'papel',
        luz: vale(cual),
        impresos: [{ texto: cual, en: [0, 0], cuerpo: cual === 'llega' ? 0.8 : 1.3, letra: 'codigo' }],
      })),
      ...NAND_DE_UNA_CIFRA.flatMap(({ id, mira: [una, otra] }) => {
        const { arriba, abajo } = patas(PLANO[id]);
        const entra = (cual: Cable, por: 'arriba' | 'abajo', pin: Punto, arco: number): readonly Solido[] => {
          const [de, a] = [pata(cual, sale(cual)), pata(id, pin)];
          const nombre = `a-${id}-${por}`;
          return id === 'acarreo' || cual === 'llega'
            ? cable(nombre, porDebajo(de, a), vale(cual), quien)
            : cable(nombre, [de, a], vale(cual), quien, { arco });
        };
        return [
          ...puerta(`nand-${id}`, PLANO[id], 0.75 + sube(id), vale(id), id === 'n1' ? LA_PRIMERA : quien),
          ...entra(una, 'arriba', arriba, 0.5),
          ...entra(otra, 'abajo', abajo, 1.3),
        ];
      }),
    ],
  };
}

/* ---- Los cables ---- */

const BAJO = 0.35;

type Tramo = readonly [id: string, pieza: string, puntos: readonly V3[], lleva: boolean];

/** Qué cables llevan algo en este momento, según los mandos que ha movido el control y hasta dónde ha llegado el ciclo. */
function cables({ maquina, frente }: Estado): readonly Tramo[] {
  const mandos = mandosDe(maquina);
  const con = (condicion: boolean, desde: Frente = 'todo'): boolean => condicion && haLlegado(frente, desde);
  const preguntaPorElCero = maquina.fase === 'ejecutar' && ordenDe(maquina.instruccion) === 'JZ';
  const lee = mandos.memoria === 'lee';
  const plano = (...puntos: readonly Punto[]): readonly V3[] => puntos.map(([x, z]) => [x, BAJO, z]);
  return [
    [
      'contador-a-elige',
      'contador',
      plano([-7.1, 9], [-10.6, 9]),
      con(mandos.direccion === 'contador', 'direccion'),
    ],
    [
      'direccion-a-elige',
      'instruccion/direccion',
      plano([6.6, 10.7], [6.6, 12.4], [-12, 12.4], [-12, 10.4]),
      con(mandos.direccion === 'instruccion', 'direccion'),
    ],
    [
      'elige-a-memoria',
      'elige-direccion',
      plano([-13.6, 9], [-20, 9], [-20, -1.2]),
      con(mandos.memoria !== null, 'direccion'),
    ],
    [
      'memoria-a-instruccion',
      'memoria',
      plano([-14, -1.2], [-14, 1.5], [4.4, 1.5], [4.4, 7.3]),
      con(lee && mandos.instruccion),
    ],
    ['memoria-a-dato', 'memoria', plano([-11.6, -5], [-7.1, -5]), con(lee && mandos.dato)],
    ['dato-a-alu', 'dato', plano([1.1, -5], [4.7, -5]), con(mandos.alu !== null)],
    ['alu-a-acumulador', 'alu', plano([12.9, -5], [14.9, -5]), con(mandos.alu !== null)],
    [
      'acumulador-a-alu',
      'acumulador',
      plano([19, -6.7], [19, -9.4], [8.5, -9.4], [8.5, -7.4]),
      con(mandos.alu === 'suma' || mandos.alu === 'y'),
    ],
    [
      'acumulador-a-memoria',
      'acumulador',
      plano([21, -6.7], [21, -11], [-26, -11], [-26, -7]),
      con(mandos.memoria === 'escribe'),
    ],
    ['acumulador-a-cero', 'acumulador', plano([19, -3.3], [19, 0.2]), con(preguntaPorElCero, 'codigo')],
    ['cero-a-control', 'cero', plano([19, 2.6], [19, 6.6]), con(preguntaPorElCero)],
    [
      'codigo-a-control',
      'instruccion/codigo',
      plano([2.2, 7.3], [2.2, 5], [14.8, 5], [14.8, 7]),
      con(maquina.fase !== 'buscar', 'codigo'),
    ],
    [
      'salto-al-contador',
      'instruccion/direccion',
      plano([5.4, 10.7], [5.4, 11.6], [-5, 11.6], [-5, 10.7]),
      con(mandos.contador === 'salta'),
    ],
  ];
}

const FASES = ['buscar', 'preparar', 'ejecutar', 'parada'] as const;

export function montaje(estado: Estado): Montaje {
  const { maquina, frente } = estado;
  const mandos = mandosDe(maquina);
  const abierto = haLlegado(frente, 'todo') && mandos.memoria !== null ? celdaDe(maquina, mandos) : null;
  const { cifras: pisos } = calcular(mandos.alu ?? 'suma', maquina.acumulador, maquina.dato);
  const [unidades] = pisos;
  return {
    metros: 0.01,
    pose: { mira: [-0.7, 5.8, -2.4], distancia: 104, grados: -18, altura: 40 },
    solidos: [
      { id: 'mesa', forma: 'caja', en: [-1, -0.4, 0], mide: [62, 0.4, 32], material: 'papel' },
      ...MUEBLE,
      ...maquina.memoria.flatMap((contenido, celda) => cajon(celda, contenido, celda === abierto)),
      ...registro('contador', maquina.contador),
      {
        id: 'instruccion-base',
        pieza: 'instruccion',
        forma: 'caja',
        en: [4.4, 0, 9],
        mide: [9.4, 0.15, 3.8],
        material: 'carton',
        tono: -0.3,
        impresos: [{ texto: desensamblar(maquina.instruccion), en: [0, 0], cuerpo: 0.6 }],
        ...DE_LOS_REGISTROS,
      },
      ...registro('instruccion/codigo', codigoDe(maquina.instruccion)),
      ...registro('instruccion/direccion', direccionDe(maquina.instruccion)),
      ...registro('dato', maquina.dato),
      ...registro('acumulador', maquina.acumulador),
      {
        // El multiplexor, más ancho por donde entra que por donde sale.
        id: 'elige-direccion',
        pieza: 'elige-direccion',
        forma: 'hoja',
        en: [-12, 0.1, 9],
        hoja: {
          contorno: [
            [-1.5, -1],
            [1.5, -2.1],
            [1.5, 2.1],
            [-1.5, 1],
          ],
        },
        grosor: 0.9,
        material: 'carton',
        aparte: [0, 4, 0],
        turno: 0.4,
      },
      ...pisos.flatMap((cifra, lugar) => pisoDeLaAlu(lugar, cifra)),
      {
        id: 'alu-base',
        pieza: 'alu',
        forma: 'caja',
        en: [TORRE.x, 0, TORRE.z],
        mide: [TORRE.ancho + 0.8, 0.4, TORRE.fondo + 0.8],
        material: 'carton',
        tono: -0.35,
      },
      {
        id: 'control',
        pieza: 'control',
        forma: 'caja',
        en: [17.5, 0, 9],
        mide: [8, 1.6, 4],
        material: 'carton',
        tono: -0.15,
        impresos: [
          { texto: 'control', en: [0, -1.1], cuerpo: 0.9 },
          { texto: maquina.fase, en: [0, 0.4], cuerpo: 1, tinta: 'acento' },
        ],
        aparte: [3, 2, 2],
        turno: 0.4,
      },
      // Los dos biestables que recuerdan la fase.
      cifras(
        'control-fase',
        { valor: FASES.indexOf(maquina.fase), cuantas: 2, en: [17.5, 1.6, 10.5], casilla: 0.8 },
        { pieza: 'control', aparte: [3, 2, 2], turno: 0.4 },
      ),
      {
        id: 'cero',
        pieza: 'cero',
        forma: 'caja',
        en: [19, 0, 1.4],
        mide: [2.4, 0.9, 2.4],
        material: 'papel',
        luz: maquina.acumulador === 0 ? 1 : 0,
        impresos: [{ texto: '= 0', en: [0, 0], cuerpo: 0.9, letra: 'codigo' }],
        aparte: [0, 3, 0],
        turno: 0.4,
      },
      ...cables(estado).flatMap(([id, pieza, puntos, lleva]) => cable(id, puntos, lleva ? 1 : 0, { pieza })),
    ],
    ...(unidades !== undefined && {
      dentro: { pieza: 'alu/cifra', en: EN_LA_CIFRA, montaje: cifraPorDentro(unidades, estado.enAlto) },
    }),
  };
}
