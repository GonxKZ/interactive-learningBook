/**
 * Una escalera de seis suelos encima de la máquina.
 *
 * Los aparatos están en fila, cada uno más alto que el anterior. El suelo de cada nivel tapa el suyo, y los que tapan los
 * niveles de más arriba lo atraviesan por una ventana y se siguen viendo. Encima, en el escalón que queda libre, está lo
 * que hay en lugar del aparato: procesos, segmentos, consolas, entradas y salidas.
 *
 * Al contar lo que desaparece, los suelos empiezan levantados y bajan de uno en uno. Qué hay en cada paso lo dice
 * `casos.ts`, y el tambor, que gira, está en `tambor.ts`.
 *
 * Una unidad es un centímetro de papel. La altura de los niveles no dice nada de lo que ocupaban.
 */
import { suma } from '#dominio/montaje/algebra.ts';
import { caja, cartela, dePie, letra, verTodo } from '#dominio/montaje/formas.ts';
import type { Hoja, Material, Montaje, Solido, V3 } from '#dominio/montaje/montaje.ts';
import {
  APARATOS,
  CABEN,
  CON_CONSOLA,
  EN_LA_MEMORIA,
  NIVELES,
  PROCESOS,
  REPOSO,
  seApunta,
  SEGMENTOS,
} from './casos.ts';
import type { Aviso, Estado, Pagina, Proceso } from './casos.ts';
import { QUIEN_MIRA, tambor } from './tambor.ts';

export { APARATOS, CABEN, NIVELES, REPOSO, estadoDelPaso } from './casos.ts';
export type { Estado } from './casos.ts';

const TRAMO = 8;
const FONDO = 8;
const PISO = 2;
const GROSOR = 0.4;
const SUELO = 0.6;
/** Lo que se levanta un suelo que todavía no se ha puesto. */
const EN_EL_AIRE = 5;

const IZQUIERDA = (-NIVELES * TRAMO) / 2;
/** El centro del escalón de cada nivel. */
const centroDe = (nivel: number): number => IZQUIERDA + TRAMO * (nivel + 0.5);
/** La cara de arriba del suelo de un nivel, ya puesto. La máquina es el −1. */
export const alturaDe = (nivel: number): number => SUELO + (nivel + 1) * PISO;

// — Los suelos ————————————————————————————————————————————————————————————————————————————————————————————————————

const cuadro = (ancho: number, fondo: number, x = 0): readonly (readonly [number, number])[] => [
  [x - ancho / 2, -fondo / 2],
  [x + ancho / 2, -fondo / 2],
  [x + ancho / 2, fondo / 2],
  [x - ancho / 2, fondo / 2],
];

/** Cómo se aparta y cuándo lo que es de un nivel. */
const alDesmontar = (nivel: number, mas = 0): Pick<Solido, 'aparte' | 'turno'> => ({
  aparte: [0, 9 + 2.6 * nivel + mas, 0],
  turno: 0.2 + nivel * 0.1,
});

/** El número de cada nivel. Los de la derecha quedan más lejos, y crecen para que en el papel se lean todos igual. */
const DEL_NUMERO = [2.65, 2.65, 2.75, 2.95, 3.1, 3.3] as const;

/** Un suelo va desde su escalón hasta el final, con una ventana para cada aparato que todavía no tapa. */
function suelo(nivel: number, alza: number): Solido {
  const ancho = (NIVELES - nivel) * TRAMO;
  const x = IZQUIERDA + nivel * TRAMO + ancho / 2;
  const hoja: Hoja = {
    contorno: cuadro(ancho - 0.1, FONDO),
    huecos: Array.from({ length: Math.max(0, APARATOS - 1 - nivel) }, (_, lugar) =>
      cuadro(3.6, 3.6, centroDe(nivel + 1 + lugar) - x),
    ),
    impresos: [
      letra(String(nivel), DEL_NUMERO[nivel] ?? 0, [centroDe(nivel) - x - 2.55, 2.7], {
        letra: 'interfaz',
        tinta: 'acento',
      }),
    ],
  };
  return {
    id: `suelo-${String(nivel)}`,
    pieza: `nivel-${String(nivel)}`,
    forma: 'hoja',
    en: [x, alturaDe(nivel) - GROSOR + alza, 0],
    hoja,
    grosor: GROSOR,
    material: 'papel',
    tono: nivel % 2 === 0 ? 0.15 : -0.05,
    ...alDesmontar(nivel),
  };
}

/** Los cuatro postes que aguantan un suelo, a los dos extremos. */
const postes = (nivel: number, alza: number): Solido => ({
  id: `postes-${String(nivel)}`,
  pieza: `nivel-${String(nivel)}`,
  forma: 'cilindro',
  en: [IZQUIERDA + nivel * TRAMO + 0.5, alturaDe(nivel - 1) + alza, 0.5 - FONDO / 2],
  mide: [0.5, PISO - GROSOR, 0.5],
  material: 'carton',
  tono: -0.2,
  copias: { cuantas: [2, 1, 2], paso: [(NIVELES - nivel) * TRAMO - 1, 0, FONDO - 1] },
  ...alDesmontar(nivel),
});

// — Nivel 0: los procesos y el reloj ——————————————————————————————————————————————————————————————————————————————

const redondo = (
  id: string,
  pieza: string,
  en: V3,
  [ancho, alto]: readonly [number, number],
  material: Material,
  mas: Pick<Solido, 'tono' | 'impresos'> = {},
): Solido => ({ id, pieza, forma: 'cilindro', en, mide: [ancho, alto, ancho], material, ...mas });

/**
 * De atrás adelante. Cada proceso va siempre por su columna, y se ve en qué está por la bandeja en la que se para. La
 * letra de la del fondo es algo mayor, para que en el papel se lean las tres.
 */
const BANDEJAS = [
  { id: 'espera', z: -2.65, cuerpo: 0.9, x: -1.45 },
  { id: 'puede', z: -0.2, cuerpo: 0.8, x: -1.55 },
  { id: 'corre', z: 2.25, cuerpo: 0.8, x: -1.55 },
] as const;
const COLUMNA = 0.92;
const CENTRO_DE_LAS_BANDEJAS = 1.1;
const enSuColumna = (proceso: Proceso): number =>
  CENTRO_DE_LAS_BANDEJAS + (PROCESOS.indexOf(proceso) - (PROCESOS.length - 1) / 2) * COLUMNA;

/** El nivel en el que está lo que hace cada proceso. Mientras se prueba, solo están los de los niveles puestos. */
const DE_QUE_NIVEL: Readonly<Record<Proceso, number>> = { seg: 1, tec: 2, lec: 3, per: 3, pr1: 4, pr2: 4 };

/** Las seis fichas. Al probar, tres de los procesos que faltan por poner dejan su sitio a los de prueba, que son de oro. */
function procesos({ corre, esperan, prueban, suelos }: Estado): readonly Solido[] {
  const enBandeja = (proceso: Proceso): number => {
    const cual = proceso === corre ? 2 : esperan.includes(proceso) ? 0 : 1;
    return BANDEJAS[cual].z - 0.42;
  };
  return [
    ...BANDEJAS.map(({ id, z, cuerpo, x }) =>
      caja(`bandeja-${id}`, 'nivel-0/procesos', [CENTRO_DE_LAS_BANDEJAS, 0, z], [5.7, 0.1, 2.25], 'carton', {
        tono: 0.25,
        impresos: [letra(id, cuerpo, [x, 0.56], { letra: 'interfaz' })],
      }),
    ),
    ...PROCESOS.flatMap((proceso): readonly Solido[] => {
      const x = enSuColumna(proceso);
      if (prueban !== undefined && DE_QUE_NIVEL[proceso] >= suelos) {
        // Tres de prueba, uno con el procesador y los otros a la derecha, donde no tapan el nombre de la bandeja de detrás.
        const cual = ['pr1', 'lec', 'per'].indexOf(proceso);
        const { z } = BANDEJAS[cual === 0 ? 2 : 1];
        return cual < 0
          ? []
          : [redondo(`ficha-${proceso}`, 'nivel-0/procesos', [x, 0.1, z - 0.42], [0.86, 0.3], 'oro')];
      }
      return [
        redondo(`ficha-${proceso}`, 'nivel-0/procesos', [x, 0.1, enBandeja(proceso)], [0.86, 0.3], 'papel', {
          tono: 0.5,
          impresos: [letra(proceso, 0.42)],
        }),
      ];
    }),
  ];
}

/** El reloj, a las tres. Cada cuarto de hora son noventa grados de la aguja larga. */
function reloj(cuartos: number): readonly Solido[] {
  const [x, z] = [-2.75, -2.65];
  const aguja = (id: string, largo: number, grados: number): Solido => {
    const angulo = (grados * Math.PI) / 180;
    return caja(
      id,
      'nivel-0/reloj',
      [x + (largo / 2) * Math.sin(angulo), 0.4, z - (largo / 2) * Math.cos(angulo)],
      [0.16, 0.12, largo],
      'laca',
      { giro: [0, -grados, 0] },
    );
  };
  return [
    redondo('esfera-del-reloj', 'nivel-0/reloj', [x, 0, z], [1.9, 0.4], 'papel', { tono: 0.4 }),
    aguja('minutero', 0.74, 90 * cuartos),
    aguja('horario', 0.52, 90 + 7.5 * cuartos),
  ];
}

// — Nivel 1: los segmentos que están en la memoria, y dónde está cada uno —————————————————————————————————————————

const SEGMENTO: V3 = [2.1, 0.3, 2];
/** El sitio de cada página de la memoria, de izquierda a derecha y de atrás adelante. */
const enLaMemoria = (cual: number): V3 => [((cual - 1) % 2) * 2.45 - 0.1, 0, cual <= 2 ? -2.5 : 0.05];
/** La letra de una página. Las dos de atrás la llevan algo mayor, y así en un teléfono se leen las cuatro. */
const cuerpoDe = (cual: number): number => (cual <= 2 ? 1.3 : 1.25);

function memoria({ donde, sale, frasesFijas = 0 }: Estado): readonly Solido[] {
  const quien = (cual: number) =>
    SEGMENTOS.find((nombre) => {
      const pagina = donde[nombre];
      return pagina?.de === 'memoria' && pagina.cual === cual;
    });
  return Array.from({ length: EN_LA_MEMORIA }, (_, i) => i + 1).flatMap((cual): readonly Solido[] => {
    const en = enLaMemoria(cual);
    const nombre = quien(cual);
    if (nombre !== undefined)
      return [
        caja(
          `segmento-${nombre}`,
          'nivel-1',
          suma(en, [0, sale === nombre ? 0.9 : 0, 0]),
          SEGMENTO,
          'cobre',
          {
            tono: 0.35,
            impresos: [letra(nombre, cuerpoDe(cual))],
          },
        ),
      ];
    // Ahí están las frases, que no son un segmento y no se van.
    if (cual > EN_LA_MEMORIA - frasesFijas) return [];
    return [
      caja(`pagina-m${String(cual)}`, 'nivel-1', en, [SEGMENTO[0], 0.05, SEGMENTO[2]], 'carton', {
        impresos: [letra(seApunta({ de: 'memoria', cual }), cuerpoDe(cual))],
      }),
    ];
  });
}

const enElApunte = (cual: number): number => 1.12 + (cual - 2) * 1.1;

/** Una casilla por segmento, con el nombre y la página en la que se cree que está. */
const apuntes = ({ donde, sinCorregir }: Estado): readonly Solido[] =>
  SEGMENTOS.flatMap((nombre, cual) => {
    const pagina: Pagina | undefined = sinCorregir?.[0] === nombre ? sinCorregir[1] : donde[nombre];
    return pagina === undefined
      ? []
      : [
          caja(
            `apunte-${nombre}`,
            'nivel-1/apuntes',
            [enElApunte(cual), 0, 2.95],
            [1.06, 0.12, 1.8],
            'papel',
            {
              tono: 0.5,
              impresos: [
                letra(nombre, 0.84, [0, -0.42], { tinta: 'acento' }),
                letra(seApunta(pagina), 0.8, [0, 0.42]),
              ],
            },
          ),
        ];
  });

// — Nivel 2: las consolas y las frases ————————————————————————————————————————————————————————————————————————————

const enSuConsola = (cual: number): number => -0.75 + cual * 1.75;

/** Una consola pequeña para cada proceso. El papel sube cuando hay algo escrito. */
const consolas = ({ dicen = {} }: Estado): readonly Solido[] =>
  CON_CONSOLA.flatMap((proceso, cual) => {
    const x = enSuConsola(cual);
    const dicho = dicen[proceso];
    return [
      caja(`consola-${proceso}`, 'nivel-2/consolas', [x, 0, -1.6], [1.55, 0.6, 1.8], 'plastico', {
        tono: -0.2,
        impresos: [letra(proceso, 0.6, [0, 0.45], { tinta: 'claro' })],
      }),
      dePie(
        `papel-${proceso}`,
        'nivel-2/consolas',
        [x, 0.6, -2.1],
        [1.45, dicho === undefined ? 0.6 : 1.5, 0.1],
        'papel',
        { renglones: dicho === undefined ? [] : [dicho], cuerpo: 0.42, tono: 0.5 },
      ),
    ];
  });

/**
 * Las frases que se saben decir y entender. Son también las que salen en los papeles. Las del fondo y las de la derecha
 * van un poco mayores, para que al alejarse dejen de leerse las cuatro a la vez.
 */
const FRASES = [
  [
    ['cinta', 0.62],
    ['fallo', 0.65],
  ],
  [
    ['espera', 0.59],
    ['sigue', 0.6],
  ],
] as const;

/** El libro de las frases. Con el intérprete en el nivel 1 está más abajo y ocupa páginas de la memoria. */
function libro(frasesFijas: 0 | 1 | 2): readonly Solido[] {
  const pieza = 'nivel-2/vocabulario';
  const [en, [ancho, fondo]]: readonly [V3, readonly [number, number]] =
    frasesFijas === 0
      ? [
          [1.3, 0, 1.65],
          [4.6, 2.4],
        ]
      : frasesFijas === 1
        ? [enLaMemoria(EN_LA_MEMORIA), [SEGMENTO[0], SEGMENTO[2]]]
        : [
            [(enLaMemoria(EN_LA_MEMORIA)[0] + enLaMemoria(EN_LA_MEMORIA - 1)[0]) / 2, 0, 0.05],
            [2.45 + SEGMENTO[0], SEGMENTO[2]],
          ];
  return [
    caja('tapa-del-libro', pieza, en, [ancho, 0.15, fondo], 'laca', { tono: 0.1 }),
    caja('hojas-del-libro', pieza, suma(en, [0.05, 0.15, 0]), [ancho - 0.2, 0.3, fondo - 0.2], 'papel', {
      tono: 0.4,
      impresos:
        frasesFijas === 0
          ? FRASES.flatMap((renglon, i) =>
              renglon.map(([frase, cuerpo], j) => letra(frase, cuerpo, [(j - 0.5) * 2.16, (i - 0.5) * 1.05])),
            )
          : [letra('frases', frasesFijas === 1 ? 0.5 : 0.8)],
    }),
  ];
}

// — Nivel 3: lo que entra y lo que sale ———————————————————————————————————————————————————————————————————————————

/** Una flecha recortada, hacia quien mira o hacia el fondo. */
function flecha(haciaFuera: boolean): Hoja {
  const signo = haciaFuera ? 1 : -1;
  const punta: readonly (readonly [number, number])[] = [
    [-0.45, -1.3],
    [0.45, -1.3],
    [0.45, 0.2],
    [1.05, 0.2],
    [0, 1.4],
    [-1.05, 0.2],
    [-0.45, 0.2],
  ];
  // Media vuelta, para que el contorno siga en el mismo sentido.
  return { contorno: punta.map(([x, z]) => [x * signo, z * signo] as const) };
}

const BANDEJA: V3 = [2.6, 0.35, 5.4];
const EN_LA_BANDEJA = { x: -0.2, paso: 2.75, z: -0.55 } as const;

/** Una bandeja para lo que entra y otra para lo que sale, con las letras que están esperando. */
const unidades = ({ entran, salen }: Estado): readonly Solido[] =>
  [
    { quien: 'lec', pieza: 'nivel-3/entrada', letras: entran },
    { quien: 'per', pieza: 'nivel-3/salida', letras: salen },
  ].flatMap(({ quien, pieza, letras }, cual): readonly Solido[] => {
    const x = EN_LA_BANDEJA.x + cual * EN_LA_BANDEJA.paso;
    return [
      caja(`bandeja-${quien}`, pieza, [x, 0, EN_LA_BANDEJA.z], BANDEJA, 'carton', {
        tono: 0.1,
        impresos: [letra(quien, 0.8, [0, 2.15])],
      }),
      {
        id: `flecha-${quien}`,
        pieza,
        forma: 'hoja',
        en: [x, BANDEJA[1], -1.8],
        hoja: flecha(quien === 'per'),
        grosor: 0.2,
        material: quien === 'per' ? 'oro' : 'cobre',
      },
      ...Array.from(letras, (una, sitio) =>
        caja(
          `letra-${quien}-${una}`,
          pieza,
          [x + (sitio - (CABEN - 1) / 2) * 0.61, BANDEJA[1], 0.45],
          [0.54, 0.45, 1.05],
          'papel',
          { tono: 0.4, impresos: [letra(una, 0.75)] },
        ),
      ),
    ];
  });

// — Niveles 4 y 5: los programas y quien los atiende ——————————————————————————————————————————————————————————————

const PROGRAMAS = [
  { quien: 'pr1', x: -0.3 },
  { quien: 'pr2', x: 2.5 },
] as const;
const ORDENES = ['lee', 'calcula', 'escribe'] as const;
const DEL_PROGRAMA = -0.75;
/** Lo que baja cada renglón de la hoja desde su centro. El nombre va en el primero. */
const renglon = (cual: number): number => -1.75 + cual * 1.12;

/** Dos programas que no saben nada el uno del otro. */
const programas: readonly Solido[] = PROGRAMAS.map(({ quien, x }) =>
  caja(`programa-${quien}`, 'nivel-4', [x, 0, DEL_PROGRAMA], [2.7, 0.3, 4.8], 'papel', {
    tono: 0.5,
    impresos: [
      letra(quien, 0.8, [0, renglon(0)], { tinta: 'acento' }),
      ...ORDENES.map((texto, i) => letra(texto, 0.57, [0.13, renglon(i + 1)])),
    ],
  }),
);

const operador: readonly Solido[] = [
  redondo('peana-del-operador', 'nivel-5', [0.6, 0, 0], [2.6, 0.4], 'laca', { tono: -0.1 }),
  redondo('cuerpo-del-operador', 'nivel-5', [0.6, 0.4, 0], [1.4, 1.9], 'laca'),
  {
    id: 'cabeza-del-operador',
    pieza: 'nivel-5',
    forma: 'esfera',
    en: [0.6, 2.2, 0],
    mide: [1.5, 1.5, 1.5],
    material: 'laca',
    tono: 0.15,
  },
];

/** Los procesos de prueba, de pie en el último suelo que se ha puesto, donde no tapan lo que hay escrito. */
const dePrueba = (nivel: number): readonly Solido[] =>
  [-2.9, -1.4, 0.1].map((z, cual) =>
    redondo(`prueba-${String(cual)}`, `nivel-${String(nivel)}`, [-2.9, 0, z], [0.8, 0.8], 'oro'),
  );

// — La máquina ————————————————————————————————————————————————————————————————————————————————————————————————————

/** La cara sobre la que está cada aparato: el suelo del nivel anterior al que lo tapa. */
const pie = (aparato: number): number => alturaDe(aparato - 1);

/** Una parte de un aparato, contada desde el centro de su sitio. */
const parte = (
  aparato: number,
  id: string,
  pieza: string,
  [x, y, z]: V3,
  mide: V3,
  material: Material,
  tono = 0,
  forma: 'caja' | 'cilindro' = 'caja',
): Solido => ({
  id,
  pieza: `maquina/${pieza}`,
  forma,
  en: [centroDe(aparato) + x, pie(aparato) + y, z],
  mide,
  material,
  tono,
  turno: 0,
});

/** Lo que lleva a un aparato hasta su altura, desde la máquina. */
const pedestal = (aparato: number, ancho = 3): Solido =>
  caja(
    `pedestal-${String(aparato)}`,
    'maquina',
    [centroDe(aparato), SUELO, 0],
    [ancho, pie(aparato) - SUELO, ancho],
    'estaño',
    { tono: -0.25, turno: 0 },
  );

/** Un letrero de pie encima de un aparato que no va. Solo se pone si el suelo de encima está levantado. */
const letrero = (id: string, pieza: string, en: V3, texto: string): readonly Solido[] =>
  cartela(
    id,
    `maquina/${pieza}`,
    en,
    { renglones: [texto], cuerpo: 0.8, alza: 0.3, grosor: 0.12 },
    { luz: 0.4 },
  );

function maquina(estado: Estado): readonly Solido[] {
  const { suelos, averiado = false, sinCinta = false, papel = [], tecla } = estado;
  return [
    caja('maquina', 'maquina', [0, 0, 0], [NIVELES * TRAMO + 1.4, SUELO, FONDO + 1.4], 'estaño', {
      tono: -0.4,
      turno: 0,
      impresos: [letra('X8', 1.3, [IZQUIERDA + 1.6, 3.7], { tinta: 'claro' })],
    }),
    parte(0, 'procesador', 'procesador', [0, 0, 0], [3.4, 1.2, 3.4], 'silicio'),
    pedestal(1, 3.4),
    ...tambor(estado, [centroDe(1), pie(1), 0]),
    ...(averiado && suelos <= 1
      ? letrero('averia', 'tambor', [centroDe(1), pie(1) + 1.4, 0], 'averiado')
      : []),
    pedestal(2),
    parte(2, 'consola', 'consola', [0, 0, -0.5], [3, 0.8, 2], 'plastico', -0.35),
    parte(2, 'teclado', 'consola', [0, 0, 1], [2.8, 0.4, 1], 'plastico', 0.35),
    dePie(
      'papel-de-la-consola',
      'maquina/consola',
      [centroDe(2), pie(2) + 0.8, -0.6],
      [2.5, papel.length === 0 ? 0.6 : 1.7, 0.15],
      'papel',
      { renglones: papel, cuerpo: 0.4, tono: 0.5, turno: 0 },
    ),
    ...(tecla === undefined
      ? []
      : [
          caja('tecla', 'maquina/consola', [centroDe(2), pie(2) + 0.55, 1.1], [1.1, 0.3, 1], 'papel', {
            impresos: [letra(tecla, 0.95)],
            turno: 0,
          }),
        ]),
    pedestal(3),
    // Detrás, la impresora y el trazador con su pluma. Delante, las tres perforadoras y las tres lectoras.
    parte(3, 'impresora', 'perifericos', [-0.75, 0, -1], [1.3, 1.4, 0.8], 'aluminio'),
    parte(3, 'trazador', 'perifericos', [0.75, 0, -1], [1.3, 1, 0.8], 'papel', 0.3),
    parte(3, 'pluma', 'perifericos', [0.95, 1, -1], [0.12, 0.15, 0.8], 'laca'),
    ...[-1, 0, 1].flatMap((sitio) => [
      parte(
        3,
        `perforadora-${String(sitio + 1)}`,
        'perifericos',
        [sitio, 0, 0],
        [0.8, 0.75, 0.7],
        'plastico',
        0.2,
      ),
      parte(
        3,
        `cinta-${String(sitio + 1)}`,
        'perifericos',
        [sitio, 0, 1],
        [0.9, 0.3, 0.9],
        'oro',
        0.1,
        'cilindro',
      ),
    ]),
    ...(sinCinta && suelos <= 3
      ? letrero('sin-cinta', 'perifericos', [centroDe(3) - 1, pie(3) + 0.75, 0], 'sin cinta')
      : []),
  ];
}

// — Todo junto ————————————————————————————————————————————————————————————————————————————————————————————————————

const enElNivel = (nivel: number, [x, y, z]: V3): V3 => [centroDe(nivel) + x, alturaDe(nivel) + y, z];
/** Al lado del renglón que está ejecutando un programa. */
const juntoAlRenglon = (programa: 0 | 1, cual: number): V3 =>
  enElNivel(4, [PROGRAMAS[programa].x - 1.12, 0.3, DEL_PROGRAMA + renglon(cual)]);

/** Los sitios por los que pasa un aviso, y lo que mide en cada uno para no tapar lo que hay escrito. */
const SITIOS: Readonly<Record<Aviso, { readonly en: V3; readonly mide: number }>> = {
  libro: { en: enElNivel(2, [-1.4, 0, 1]), mide: 0.6 },
  'consola-per': { en: enElNivel(2, [enSuConsola(0), 0, -0.3]), mide: 0.5 },
  'consola-lec': { en: enElNivel(2, [enSuConsola(1), 0, -0.3]), mide: 0.5 },
  'apunte-a': { en: enElNivel(1, [enElApunte(0), 0, 1.6]), mide: 0.5 },
  'apunte-b': { en: enElNivel(1, [enElApunte(1), 0, 1.6]), mide: 0.5 },
  'apunte-c': { en: enElNivel(1, [enElApunte(2), 0, 1.6]), mide: 0.5 },
  'apunte-d': { en: enElNivel(1, [enElApunte(3), 0, 1.6]), mide: 0.5 },
  'apunte-e': { en: enElNivel(1, [enElApunte(4), 0, 1.6]), mide: 0.5 },
  tambor: { en: [centroDe(1), pie(1) + 1.4, 0], mide: 0.6 },
  salida: { en: enElNivel(3, [EN_LA_BANDEJA.x + EN_LA_BANDEJA.paso - 0.95, 0.35, 1.6]), mide: 0.45 },
  'pr1-lee': { en: juntoAlRenglon(0, 1), mide: 0.42 },
  'pr1-calcula': { en: juntoAlRenglon(0, 2), mide: 0.42 },
  'pr2-calcula': { en: juntoAlRenglon(1, 2), mide: 0.42 },
  'pr2-escribe': { en: juntoAlRenglon(1, 3), mide: 0.42 },
};

/** Lo que hay encima de cada suelo, del 0 al 5, contado desde el centro de su escalón. */
function encimaDeCada(estado: Estado): readonly (readonly Solido[])[] {
  const { cuartos = 0, frasesFijas = 0, prueban } = estado;
  return [
    [...procesos(estado), ...reloj(cuartos)],
    [...memoria(estado), ...apuntes(estado), ...(frasesFijas === 0 ? [] : libro(frasesFijas))],
    [...consolas(estado), ...(frasesFijas === 0 ? libro(0) : [])],
    unidades(estado),
    programas,
    operador,
  ].map((cosas, nivel) => (nivel > 0 && nivel === prueban ? [...cosas, ...dePrueba(nivel)] : cosas));
}

function solidosDe(estado: Estado): readonly Solido[] {
  const { suelos, luces = [], aviso } = estado;
  const plantas = encimaDeCada(estado).flatMap((cosas, nivel): readonly Solido[] => {
    const alza = nivel < suelos ? 0 : EN_EL_AIRE;
    const origen: V3 = [centroDe(nivel), alturaDe(nivel) + alza, 0];
    return [
      suelo(nivel, alza),
      postes(nivel, alza),
      ...cosas.map((una) => ({ ...una, en: suma(una.en, origen), ...alDesmontar(nivel, 0.5) })),
    ];
  });
  const sitio = aviso === undefined ? undefined : SITIOS[aviso];
  return [
    ...[...maquina(estado), ...plantas].map((solido) =>
      luces.includes(solido.id) ? { ...solido, luz: 0.9 } : solido,
    ),
    ...(sitio === undefined
      ? []
      : [
          {
            id: 'aviso',
            forma: 'esfera',
            en: sitio.en,
            mide: [sitio.mide, sitio.mide, sitio.mide],
            material: 'dato',
            luz: 1,
          } as const,
        ]),
  ];
}

/** La misma en todos los pasos: si se calculara en cada uno, la lámina daría saltos. */
const POSE = verTodo(solidosDe(REPOSO), { grados: QUIEN_MIRA, altura: 26 });

export const montaje = (estado: Estado): Montaje => ({
  metros: 0.01,
  pose: POSE,
  solidos: solidosDe(estado),
});
