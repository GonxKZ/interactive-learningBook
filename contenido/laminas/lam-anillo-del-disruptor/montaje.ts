/**
 * En medio, los ocho sitios. Por fuera, los números, que no dejan de crecer y por eso van en espiral, como en el juego de
 * la oca. Los que caen en el mismo sitio quedan uno detrás de otro, y se ve cuándo alguien le saca a otro una vuelta
 * entera. Cada hilo es un peón que está en la última que ha acabado.
 *
 * A la derecha, la memoria: las cuatro secuencias, cada una en su línea de 64 bytes, y la entrada 13 por dentro.
 */
import type { EstadoDelPaso } from '#dominio/montaje/contrato.ts';
import { alDerecho, apoyado, cartel, enElCuadro, plancha } from '#dominio/montaje/cuadro.ts';
import type { Cuadro, Punto } from '#dominio/montaje/cuadro.ts';
import { caja, conCamara, flecha, letra, pasosDe } from '#dominio/montaje/formas.ts';
import type { Mas } from '#dominio/montaje/formas.ts';
import type { Impreso, Material, Montaje, Solido, V3 } from '#dominio/montaje/montaje.ts';
import { pista } from '#dominio/montaje/pista.ts';
import { hastaDonde, laOrden, loQueHay, MOMENTOS, SECUENCIAS, sitioDe, TAMANO } from './anillo.ts';
import type { Cual, Momento, Secuencia } from './anillo.ts';

const LAS_DE_UNA_ORDEN = ['mira', 'rellena', 'publica', 'apunta', 'copia', 'aplica'] as const;
const LAS_DEL_LLENO = ['parada', 'sigue', 'espera'] as const;
export interface Estado {
  readonly va: Cual;
}
export const REPOSO: Estado = { va: 'todo' };
export const estadoDelPaso = pasosDe<Estado>({
  'una-orden': LAS_DE_UNA_ORDEN.map((va) => ({ va })),
  'anillo-lleno': LAS_DEL_LLENO.map((va) => ({ va })),
}) satisfies EstadoDelPaso<Estado>;

/** Cada hilo, de un color, en la espiral y en la memoria. */
const COLOR: Readonly<Record<Secuencia, readonly [Material, number]>> = {
  cursor: ['cobre', 0.35],
  diario: ['laca', 0.2],
  copia: ['oro', 0.2],
  cuentas: ['resina', -0.05],
};
/** Sobre los dos oscuros, la letra va en claro. */
const tintaEn = ([material]: readonly [Material, number]): Pick<Impreso, 'tinta'> =>
  material === 'resina' || material === 'laca' ? { tinta: 'claro' } : {};
const LA_DE_AHORA = 13;

/* — El anillo y la espiral ———————————————————————————————————————————————————————————— */

const CENTRO: V3 = [-11, 0, 0];
const SITIOS = { dentro: 2.7, fuera: 5.8 } as const;
const VUELTA = 2.35;
export const DESDE = 8;
const HASTA = 19;
/** En qué ángulo cae un número. Suben en el sentido del reloj, y el 13 queda a la derecha y delante. */
const angulo = (numero: number): number => ((numero - LA_DE_AHORA) * 45 + 108) * (Math.PI / 180);
const enElAnillo = (radio: number, donde: number): Punto => [
  radio * Math.sin(angulo(donde)),
  -radio * Math.cos(angulo(donde)),
];

/** Un trozo de anillo de un octavo de vuelta. Los radios pueden cambiar por el camino. */
function gajo(
  numero: number,
  dentro: (donde: number) => number,
  fuera: (donde: number) => number,
  aire = 0.03,
) {
  const pasos = [0, 1, 2, 3, 4, 5, 6].map((i) => numero - 0.5 + aire + (i / 6) * (1 - 2 * aire));
  return alDerecho([
    ...pasos.map((donde) => enElAnillo(fuera(donde), donde)),
    ...pasos.toReversed().map((donde) => enElAnillo(dentro(donde), donde)),
  ]);
}

const pieza3d = (
  id: string,
  pieza: string,
  contorno: readonly Punto[],
  y: number,
  grosor: number,
  [material, tono]: readonly [Material, number],
  impresos: readonly Impreso[],
  mas: Pick<Mas, 'luz'> = {},
): Solido => ({
  id,
  pieza,
  forma: 'hoja',
  en: [CENTRO[0], y, CENTRO[2]],
  material,
  tono,
  grosor,
  hoja: { contorno, impresos },
  ...mas,
});

function sitios(momento: Momento, luz: (cual: Cual, cuanta?: number) => number): readonly Solido[] {
  const suSitio = sitioDe(LA_DE_AHORA);
  return [
    ...loQueHay(momento).map((numero, sitio) => {
      const esta = sitio === suSitio;
      const falta = numero > momento.cuentas;
      const encendida = esta ? luz('rellena', 0.8) : numero === momento.cuentas + 1 ? luz('espera', 0.8) : 0;
      return pieza3d(
        `sitio/${String(sitio)}`,
        esta ? 'entradas/una' : 'entradas',
        gajo(
          sitio,
          () => SITIOS.dentro,
          () => SITIOS.fuera,
          0.02,
        ),
        0,
        falta ? 1.1 : 0.55,
        falta ? ['ceramica', 0.45] : ['oxido', -0.3],
        [
          letra(String(numero), 1.5, enElAnillo(4.75, sitio)),
          letra(String(sitio), 1.1, enElAnillo(3.3, sitio)),
        ],
        { luz: encendida },
      );
    }),
    // En el centro, la cuenta que dice qué sitio le toca.
    {
      id: 'centro',
      pieza: 'entradas/una',
      forma: 'cilindro',
      en: CENTRO,
      mide: [4.7, 0.45, 4.7],
      material: 'papel',
      tono: 0.3,
      impresos: [
        letra(`${String(LA_DE_AHORA)} & 7`, 1.25, [0, -0.75]),
        letra(`= ${String(suSitio)}`, 1.15, [0, 0.8]),
      ],
    },
  ];
}

const dentroDe = (donde: number): number => SITIOS.fuera + 0.45 + ((donde - DESDE + 0.5) / TAMANO) * VUELTA;
/** Dónde está un número en la espiral, más adentro o más afuera, y un poco antes o después. */
const enLaEspiral = (numero: number, hacia: number, corrido = 0): Punto => {
  const donde = numero + corrido;
  return enElAnillo(dentroDe(donde) + hacia * (VUELTA - 0.15), donde);
};

function espiral(momento: Momento, luz: (cual: Cual, cuanta?: number) => number): readonly Solido[] {
  const tope = hastaDonde(momento);
  return Array.from({ length: HASTA - DESDE + 1 }, (_, i) => {
    const numero = DESDE + i;
    /** Las que alguien necesita todavía, las que se pueden escribir y las que no. */
    const como: readonly [Material, number] =
      numero <= momento.cuentas
        ? ['oxido', -0.3]
        : numero <= momento.cursor
          ? ['ceramica', 0.45]
          : numero <= tope
            ? ['papel', 0.45]
            : ['resina', 0.35];
    return pieza3d(
      `numero/${String(numero)}`,
      numero === LA_DE_AHORA ? 'entradas/una' : 'entradas',
      gajo(numero, dentroDe, (donde) => dentroDe(donde) + VUELTA - 0.15),
      0,
      numero <= momento.cursor ? 0.45 : 0.15,
      como,
      [letra(String(numero), 1.05, enLaEspiral(numero, 0.3), numero > tope ? { tinta: 'claro' } : {})],
      { luz: numero === tope + 1 ? luz('espera', 0.8) : 0 },
    );
  });
}

/** Los cuatro peones. Si hay varios en la misma casilla, cada uno tiene su sitio. */
function peones(momento: Momento, luces: Readonly<Record<Secuencia, number>>): readonly Solido[] {
  return SECUENCIAS.flatMap((cual, i) => {
    const [material, tono] = COLOR[cual];
    const [dx, dz] = enLaEspiral(momento[cual], 0.78, (i - 1.5) * 0.22);
    const y = momento[cual] <= momento.cursor ? 0.45 : 0.15;
    const [x, z] = [CENTRO[0] + dx, CENTRO[2] + dz];
    const redondo = (
      id: string,
      forma: 'cilindro' | 'esfera',
      sube: number,
      ancho: number,
      alto: number,
    ): Solido => ({
      id: `peon/${cual}/${id}`,
      pieza: cual,
      forma,
      en: [x, y + sube, z],
      mide: [ancho, alto, ancho],
      material,
      tono,
      luz: luces[cual],
    });
    return [
      redondo('pie', 'cilindro', 0, 0.95, 0.28),
      redondo('cuerpo', 'cilindro', 0.28, 0.5, 1.05),
      redondo('cabeza', 'esfera', 1.2, 0.86, 0.86),
    ];
  });
}

/** La barrera que no puede pasar quien produce. La mueve la secuencia de las cuentas. */
function barrera(momento: Momento, luz: number): readonly Solido[] {
  const donde = hastaDonde(momento) + 0.5;
  const [dentro, fuera] = [
    enElAnillo(dentroDe(donde) - 0.1, donde),
    enElAnillo(dentroDe(donde) + VUELTA, donde),
  ];
  return [
    {
      id: 'barrera',
      pieza: 'cuentas',
      forma: 'hilo',
      en: [CENTRO[0] + dentro[0], 0.75, CENTRO[2] + dentro[1]],
      hasta: [CENTRO[0] + fuera[0], 0.75, CENTRO[2] + fuera[1]],
      radio: 0.17,
      material: COLOR.cuentas[0],
      tono: COLOR.cuentas[1],
      luz,
    },
  ];
}

/* — La memoria ———————————————————————————————————————————————————————————————————————— */

const RENGLON = 1.75;
const NOMBRE = 6.2;
const OCHO_BYTES = 1.36;
/** A los lados queda sitio para las flechas. */
const MARGEN = { izquierda: 1.1, derecha: 2.7 } as const;
const ANCHO = MARGEN.izquierda + NOMBRE + 0.35 + 8 * OCHO_BYTES + MARGEN.derecha;
/** Arriba, quien produce y las secuencias. Debajo, los campos de la orden, línea a línea. */
const FILAS = ['productor', ...SECUENCIAS, 'hueco', 'numero', 'apuntada_en', 'copiada_en'] as const;
type Fila = (typeof FILAS)[number];
const altoDe = (fila: Fila): number => (fila === 'hueco' ? 1.6 : RENGLON);
const ALTO = FILAS.reduce((suma, fila) => suma + altoDe(fila), 0.7);
const TABLERO: Cuadro = apoyado([12.6, 0, 9.4], { ancho: ANCHO, alto: ALTO, grados: 34 });
const GIRO: V3 = [TABLERO.grados, 0, 0];
const alturaDe = (fila: Fila): number =>
  -ALTO / 2 +
  0.35 +
  FILAS.slice(0, FILAS.indexOf(fila)).reduce((suma, una) => suma + altoDe(una), 0) +
  altoDe(fila) / 2;
const PRIMEROS = -ANCHO / 2 + MARGEN.izquierda + NOMBRE + 0.35 + OCHO_BYTES / 2;

const enTablero = (
  id: string,
  pieza: string,
  derecha: number,
  abajo: number,
  mide: V3,
  [material, tono]: readonly [Material, number],
  impresos: readonly Impreso[],
  mas: Mas = {},
): Solido =>
  caja(id, pieza, enElCuadro(TABLERO, derecha, abajo, 0.3), mide, material, {
    giro: GIRO,
    tono,
    impresos,
    ...mas,
  });

/** Una línea de caché: los números que lleva delante y el relleno que la completa, de ocho en ocho bytes. */
function linea(
  fila: Fila,
  pieza: string,
  color: readonly [Material, number],
  numeros: readonly string[],
  luz: number,
): readonly Solido[] {
  const abajo = alturaDe(fila);
  return [
    ...numeros.map((numero, i) =>
      enTablero(
        `linea/${fila}/${String(i)}`,
        pieza,
        PRIMEROS + i * OCHO_BYTES,
        abajo,
        [OCHO_BYTES - 0.1, 0.5, RENGLON - 0.3],
        color,
        [letra(numero, 0.95, [0, 0], tintaEn(color))],
        { luz },
      ),
    ),
    {
      ...enTablero(
        `linea/${fila}/relleno`,
        pieza,
        PRIMEROS + numeros.length * OCHO_BYTES,
        abajo,
        [OCHO_BYTES - 0.1, 0.12, RENGLON - 0.3],
        ['papel', -0.35],
        [],
      ),
      copias: { cuantas: [8 - numeros.length, 1, 1] as const, paso: [OCHO_BYTES, 0, 0] as const },
    },
  ];
}

const nombre = (
  fila: Fila,
  pieza: string,
  texto: string,
  color: readonly [Material, number],
  luz = 0,
): Solido =>
  enTablero(
    `nombre/${fila}`,
    pieza,
    -ANCHO / 2 + MARGEN.izquierda + NOMBRE / 2,
    alturaDe(fila),
    [NOMBRE, 0.2, RENGLON - 0.3],
    color,
    [letra(texto, 0.95, [0, 0], tintaEn(color))],
    { luz },
  );

function memoria(
  momento: Momento,
  luces: Readonly<Record<Secuencia, number>>,
  luz: (cual: Cual, cuanta?: number) => number,
) {
  const orden = laOrden(LA_DE_AHORA, momento);
  const DE_PAPEL = ['papel', 0.3] as const;
  const alMirar = Math.max(luz('mira'), luz('espera'));
  return [
    plancha('tablero', null, TABLERO, 0.3, 'carton', {
      tono: 0.05,
      impresos: [letra(`la entrada ${String(LA_DE_AHORA)}`, 0.95, [0, alturaDe('hueco') + 0.1])],
    }),
    nombre('productor', 'productor', 'productor', COLOR.cursor, alMirar),
    enTablero(
      'productor/sigue',
      'productor',
      PRIMEROS + 3.5 * OCHO_BYTES,
      alturaDe('productor'),
      [8 * OCHO_BYTES - 0.1, 0.2, RENGLON - 0.3],
      DE_PAPEL,
      [letra(`ahora, la ${String(momento.rellena + 1)}`, 0.95)],
      { luz: alMirar },
    ),
    ...SECUENCIAS.flatMap((cual) => [
      nombre(cual, cual, cual, COLOR[cual], luces[cual]),
      ...linea(cual, cual, COLOR[cual], [String(momento[cual])], luces[cual]),
    ]),
    nombre('numero', 'entradas', 'numero', DE_PAPEL),
    ...linea(
      'numero',
      'entradas',
      COLOR.cursor,
      [String(orden.numero), String(orden.importe)],
      luz('rellena', 0.8),
    ),
    nombre('apuntada_en', 'entradas', 'apuntada_en', DE_PAPEL),
    ...linea('apuntada_en', 'entradas', COLOR.diario, [String(orden.apuntada_en)], luz('apunta', 0.8)),
    nombre('copiada_en', 'entradas', 'copiada_en', DE_PAPEL),
    ...linea('copiada_en', 'entradas', COLOR.copia, [String(orden.copiada_en)], luz('copia', 0.8)),
  ] satisfies readonly Solido[];
}

/* — Quién mira a quién ———————————————————————————————————————————————————————————————— */

/** De quien quiere dar un paso a la secuencia que tiene que mirar antes, y por qué carril del margen va la flecha. */
const MIRAN = [
  { de: 'diario', a: 'cursor', carril: 0.75 },
  { de: 'copia', a: 'cursor', carril: 1.45 },
  { de: 'cuentas', a: 'copia', carril: 0.75 },
  { de: 'cuentas', a: 'diario', carril: 2.15 },
  { de: 'productor', a: 'cuentas', carril: -0.6 },
] as const;

const miradas = (luces: Readonly<Record<Secuencia | 'productor', number>>): readonly Solido[] =>
  MIRAN.flatMap(({ de, a, carril }) => {
    const borde = carril > 0 ? ANCHO / 2 - MARGEN.derecha + 0.05 : -ANCHO / 2 + MARGEN.izquierda - 0.05;
    // Dos que salen de la misma línea, o llegan a ella, no van una encima de otra.
    const aparta = carril === 0.75 ? 0.36 : carril === 1.45 ? 0 : -0.36;
    const [sale, llega] = [
      alturaDe(de) - (de === 'cuentas' ? aparta : 0),
      alturaDe(a) + (a === 'cursor' ? aparta : 0),
    ];
    return pista(
      `mira/${de}/${a}`,
      de,
      {
        camino: [borde, sale, borde + carril, sale, borde + carril, llega, borde, llega],
        sobre: { en: enElCuadro(TABLERO, 0, 0, 0.3), grados: TABLERO.grados },
        radio: 0.09,
        material: de === 'productor' ? COLOR.cursor[0] : COLOR[de][0],
      },
      { luz: luces[de] },
    );
  });

/* — Todo junto ————————————————————————————————————————————————————————————————————————— */

export function montaje({ va }: Estado): Montaje {
  const momento = MOMENTOS[va];
  const luz = (cual: Cual, cuanta = 0.6): number => (va === cual ? cuanta : 0);
  const luces: Readonly<Record<Secuencia, number>> = {
    cursor: Math.max(luz('publica'), luz('sigue')),
    diario: luz('apunta'),
    copia: luz('copia'),
    cuentas: Math.max(luz('aplica'), luz('parada')),
  };
  const [x, z] = enLaEspiral(LA_DE_AHORA, 0.92, 0.3);
  const solidos: readonly Solido[] = [
    {
      id: 'mesa',
      pieza: 'entradas',
      forma: 'cilindro',
      en: [CENTRO[0], -0.3, CENTRO[2]],
      mide: [23, 0.3, 23],
      material: 'carton',
      tono: 0.3,
    },
    ...sitios(momento, luz),
    ...espiral(momento, luz),
    ...peones(momento, luces),
    ...barrera(momento, luz('espera', 0.8)),
    ...memoria(momento, luces, luz),
    ...miradas({ ...luces, productor: Math.max(luz('mira', 0.8), luz('espera', 0.8)), cursor: 0 }),
    // La entrada 13, de su sitio a la memoria.
    ...flecha(
      'por-dentro',
      null,
      [CENTRO[0] + x, 0.6, CENTRO[2] + z],
      enElCuadro(TABLERO, -ANCHO / 2 - 0.1, alturaDe('numero'), 0.4),
      { radio: 0.12, arco: 1.6 },
      { luz: luz('rellena', 0.8) },
    ),
    cartel('rotulo/entradas', 'entradas', [CENTRO[0] - 8.6, -0.3, 12.6], {
      renglones: ['8 sitios'],
      cuerpo: 1.5,
    }),
  ];
  return conCamara(solidos, { grados: 0, altura: 50 });
}
