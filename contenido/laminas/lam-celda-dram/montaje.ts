/**
 * Las dos celdas, en sólidos: a la izquierda, un transistor y un condensador con su columna; a la derecha, seis
 * transistores.
 *
 * La celda de DRAM lleva las proporciones de la lámina de la memoria, de la que es una ampliación. La forma del
 * silicio, el corte por el que se ve y la disposición de los seis transistores son ilustración, y la lámina lo dice.
 *
 * Entre el condensador y la línea de bit hay una regla en la que se leen sus dos tensiones a la misma altura, con la
 * mitad marcada. No está en el chip. Con ella se ve si algo se leería como un 1 o como un 0.
 *
 * El óxido llega hasta detrás del silicio, para que se vea por delante cómo pasa la línea de palabra a través de él.
 *
 * Una unidad son diez nanómetros. La línea de bit va hacia la derecha y las de palabra vienen hacia quien mira.
 */
import { dePie } from '#dominio/montaje/formas.ts';
import { suPaso, suRecorrido } from '#dominio/montaje/contrato.ts';
import type { EstadoDelPaso } from '#dominio/montaje/contrato.ts';
import type { Material, Montaje, Solido, V3 } from '#dominio/montaje/montaje.ts';
import { escritor } from '#dominio/texto/numeros.ts';
import { PASOS, REPOSO } from './casos.ts';
import type { EstadoDeCelda, EstadoDeSeis } from './casos.ts';

export { REPOSO };

export const estadoDelPaso = ((recorrido, paso) =>
  suPaso<EstadoDeCelda>(PASOS[suRecorrido(PASOS, recorrido)], paso)) satisfies EstadoDelPaso<EstadoDeCelda>;

/** Las piezas en las que encenderse es lo que ocurre, y qué quiere decir. */
export const LA_LUZ_ES: Readonly<Record<string, string>> = {
  'linea-de-palabra': 'Encendida, tiene tensión, y el transistor de su celda está abierto.',
  accesos: 'Encendida su línea, los dos transistores de los lados están abiertos.',
};

/** La alimentación de una DDR3. */
const VOLTIOS = 1.5;
const conDosDecimales = escritor({ minimumFractionDigits: 2, maximumFractionDigits: 2 });
const enVoltios = (tension: number): string => `${conDosDecimales(tension * VOLTIOS)} V`;

/* ---- La celda de un transistor ---- */

/** Centro del condensador. Todo lo demás de la columna se mide desde la puerta, que está en `PUERTA`. */
const PUERTA = -34;
const VASO = { x: PUERTA - 4, base: 9, alto: 34, ancho: 6.3, pared: 0.55 } as const;
const VECINA = PUERTA + 7.5;
const FONDO_DEL_AISLANTE = -10;
const FONDO_DE_ZANJA = -6.4;
const SUELO = -15;
/** La línea de bit pasa por detrás del silicio, y así no lo tapa. */
const LINEA_Z = -4.2;
const BANCADA = { precarga: -2, amplificador: 26 } as const;
/** Hacia dónde se aparta la línea, y con ella su regla. Con el condensador va la suya, y con la oblea, lo que lleva dentro. */
const DE_LA_LINEA = { aparte: [0, 6, -4], turno: 0.3 } as const;
const DEL_CONDENSADOR = { aparte: [0, 8, 0], turno: 0.2 } as const;
const DE_LA_OBLEA = { aparte: [0, -7, 0], turno: 1 } as const;

const caja = (
  id: string,
  pieza: string | null,
  en: V3,
  mide: V3,
  material: Material,
  mas: Partial<Pick<Solido, 'tono' | 'luz' | 'aparte' | 'turno' | 'impresos' | 'canto' | 'corta'>> = {},
): Solido => ({ id, ...(pieza === null ? {} : { pieza }), forma: 'caja', en, mide, material, ...mas });

/** Un trozo de silicio de la isla, entre dos distancias a la puerta y desde el fondo del aislante. */
const isla = (
  id: string,
  pieza: string | null,
  desde: number,
  hasta: number,
  alto: number,
  tono: number,
  aparte: V3,
): Solido =>
  caja(
    `isla/${id}`,
    pieza,
    [PUERTA + (desde + hasta) / 2, FONDO_DEL_AISLANTE, 0],
    [hasta - desde, alto, 4.4],
    'silicio',
    { tono, aparte, turno: 0.7 },
  );

const suelo = (abierta: boolean): readonly Solido[] => [
  caja('oblea', 'celda-de-uno', [-8, SUELO, 0], [92, FONDO_DEL_AISLANTE - SUELO, 18], 'silicio', {
    tono: -0.45,
    canto: 0.3,
    ...DE_LA_OBLEA,
  }),
  // Con una zanja por cada línea de palabra, que sigue hacia atrás por toda la fila.
  ...(
    [
      ['fondo', -54, 13.6, FONDO_DEL_AISLANTE, FONDO_DE_ZANJA],
      ['izquierda', -54, PUERTA - 0.95, FONDO_DE_ZANJA, 0],
      ['medio', PUERTA + 0.95, VECINA - 0.95, FONDO_DE_ZANJA, 0],
      ['derecha', VECINA + 0.95, 13.6, FONDO_DE_ZANJA, 0],
    ] as const
  ).map(([trozo, desde, hasta, abajo, arriba]) =>
    caja(
      `aislante/${trozo}`,
      'celda-de-uno',
      [(desde + hasta) / 2, abajo, -5.6],
      [hasta - desde, arriba - abajo, 6.8],
      'oxido',
      { aparte: [0, -4, -5], turno: 0.9, canto: 0.05 },
    ),
  ),
  isla('lado-del-condensador', 'transistor', -6.6, -1.35, 10, 0.3, [-3, -3, 0]),
  { ...isla('canal', 'transistor', -1.35, 1.35, 3.3, 0, [0, -3, 0]), luz: abierta ? 1 : 0 },
  isla('lado-de-la-linea', 'transistor', 1.35, 6.15, 10, 0.3, [3, -3, 0]),
  isla('canal-vecino', null, 6.15, 8.85, 3.3, 0, [6, -3, 0]),
  isla('lado-del-vecino', null, 8.85, 13.4, 10, 0.3, [9, -3, 0]),
  ...[PUERTA, VECINA].flatMap((x, i): Solido[] => {
    const pieza = i === 0 ? { pieza: 'transistor' } : {};
    const aparte: V3 = [i * 6, 0, 8];
    return [
      ...[-1.15, 1.15].map((dx): Solido => ({
        ...pieza,
        id: `aislante-de-puerta/${String(i)}/${dx < 0 ? 'izquierda' : 'derecha'}`,
        forma: 'caja',
        en: [x + dx, -6.7, 0],
        mide: [0.4, 6.7, 4.4],
        material: 'oxido',
        aparte,
        turno: 0.55,
      })),
      {
        ...pieza,
        id: `aislante-de-puerta/${String(i)}/fondo`,
        forma: 'caja',
        en: [x, -6.7, 0],
        mide: [1.9, 0.3, 4.4],
        material: 'oxido',
        aparte,
        turno: 0.55,
      },
    ];
  }),
];

const palabra = (id: string, x: number, luz: number, aparte: V3): Solido =>
  caja(id, id, [x, FONDO_DE_ZANJA, 0], [1.9, 5, 18], 'tungsteno', { luz, aparte, turno: 0.4, canto: 0.25 });

/** El pie, y alrededor del vaso su aislante y la otra placa. Al despiezarlo salen uno al lado del otro. */
function condensador(carga: number): readonly Solido[] {
  const comun = { pieza: 'condensador', forma: 'vaso', corta: 'siempre' } as const;
  const { x, base, alto, ancho, pared } = VASO;
  return [
    {
      id: 'condensador/pie',
      pieza: 'condensador',
      forma: 'cilindro',
      en: [x, 0, 0],
      mide: [3, base - 1.1, 3],
      material: 'tungsteno',
      aparte: [0, 4, 0],
      turno: 0.2,
    },
    {
      ...comun,
      id: 'condensador/placa',
      en: [x, base - 1.1, 0],
      mide: [ancho + 3.2, alto - 1, ancho + 3.2],
      pared: 1,
      material: 'electrodo',
      tono: -0.35,
      aparte: [-18.5, 8, 0],
      turno: 0,
    },
    {
      ...comun,
      id: 'condensador/aislante',
      en: [x, base - 0.55, 0],
      mide: [ancho + 1.1, alto - 0.2, ancho + 1.1],
      pared: 0.5,
      material: 'oxido',
      aparte: [-8.8, 8, 0],
      turno: 0.1,
    },
    {
      ...comun,
      id: 'condensador/vaso',
      en: [x, base, 0],
      mide: [ancho, alto, ancho],
      pared,
      material: 'electrodo',
      tono: 0.3,
      lleno: carga,
      aparte: [0, 8, 0],
      turno: 0.2,
    },
  ];
}

/** Las que caben en un condensador lleno. Detrás van las que trae el amplificador para reponer. */
const MOTAS = 8;
/** Dónde está cada mota, por su letra en el estado. */
const SITIOS: Readonly<Record<string, (i: number, carga: number) => V3>> = {
  // Por debajo del nivel, para que solo se vean cuando salen.
  d: (i, carga) => [VASO.x, VASO.base + 1 + ((VASO.alto - 4) * carga * (i % MOTAS)) / MOTAS, -1.2],
  l: (i) => [PUERTA + 7 + (i % MOTAS) * 6.4, 6, LINEA_Z],
  p: (i) => [PUERTA - 5.4 + (i % 4) * 1.3, FONDO_DEL_AISLANTE + 1.2 + Math.floor(i / 4) * 2.4, 2.4],
  s: (i) => [PUERTA - 5.4 + (i % 4) * 1.3, SUELO + 1.5, 2.4],
  a: () => [BANCADA.amplificador, SUELO + 1.5, 2.6],
};
const SE_VEN = 'lp';

const motas = ({ motas: donde, carga }: EstadoDeCelda): readonly Solido[] =>
  Array.from(donde, (letra, i): Solido => {
    const sitio = SITIOS[letra];
    if (sitio === undefined) throw new RangeError(`No hay motas en «${letra}»`);
    const diametro = SE_VEN.includes(letra) ? 1.3 : 0.6;
    return {
      id: `mota-${String(i)}`,
      pieza: 'condensador',
      forma: 'esfera',
      en: sitio(i, carga),
      mide: [diametro, diametro, diametro],
      material: 'dato',
      luz: 1,
      ...(letra === 'd' ? DEL_CONDENSADOR : 'as'.includes(letra) ? DE_LA_OBLEA : {}),
    };
  });

/* ---- La regla ---- */

/** A qué altura queda una tensión: 0 V en el fondo del vaso y 1,5 en su borde, como lo llena el motor. */
const altura = (tension: number): number => VASO.base + VASO.pared + (VASO.alto - 1.6 * VASO.pared) * tension;

const MITAD = altura(0.5);
const MASTIL = 10.4;
/** De una lectura a la otra. */
const MEDIO = -3.1;

/** El letrero con una tensión, a su altura, y el índice que lo une con lo que mide. */
const lectura = (
  pieza: string,
  desde: number,
  tension: number,
  texto: string,
  aparte: V3,
  turno: number,
): readonly Solido[] => [
  caja(`${pieza}/indice`, pieza, [desde + 0.6, altura(tension) - 0.35, 0.1], [1.2, 0.7, 0.5], 'aluminio', {
    aparte,
    turno,
  }),
  dePie(`${pieza}/lectura`, pieza, [desde + 9.2, altura(tension) - 3.2, 0], [16, 6.4, 0.6], 'papel', {
    renglones: [texto],
    cuerpo: 4,
    aparte,
    turno,
  }),
];

/** Lo que se lee en la mitad, y de quién es: de la línea que se ha apartado, del amplificador que ha decidido o de quien la pone. */
function enLaMitad({ precarga, compara, amplifica, bit }: EstadoDeCelda): {
  readonly dice: string;
  readonly es: string | null;
} {
  if (compara) return { dice: `${bit > 0.5 ? '+' : ''}${enVoltios(bit - 0.5)}`, es: 'linea-de-bit' };
  if (amplifica) return { dice: bit > 0.5 ? 'es un 1' : 'es un 0', es: 'amplificador' };
  return { dice: 'la mitad', es: precarga ? 'precarga' : null };
}

function regla(estado: EstadoDeCelda): readonly Solido[] {
  const { carga, vaHacia, bit, cuando, corriente, vecina } = estado;
  const { dice, es } = enLaMitad(estado);
  // La cuenta de las aperturas es de la fila de al lado, y las horas no son de nadie.
  const suya = vecina ? 'linea-vecina' : null;
  return [
    ...lectura(
      'condensador',
      -33.2,
      carga,
      vaHacia ?? enVoltios(carga),
      DEL_CONDENSADOR.aparte,
      DEL_CONDENSADOR.turno,
    ),
    // Con todo apagado, en la línea no hay nada que medir.
    ...(corriente
      ? lectura('linea-de-bit', MASTIL + 0.6, bit, enVoltios(bit), DE_LA_LINEA.aparte, DE_LA_LINEA.turno)
      : []),
    caja(
      'linea-de-bit/pie-de-la-regla',
      'linea-de-bit',
      [MASTIL, 5.8, -2.9],
      [1.2, 1.2, 4.6],
      'aluminio',
      DE_LA_LINEA,
    ),
    caja('linea-de-bit/regla', 'linea-de-bit', [MASTIL, 5.8, 0], [1.2, 40, 1.2], 'aluminio', DE_LA_LINEA),
    caja('mitad', es, [-11.7, MITAD - 0.25, -0.55], [43, 0.5, 0.5], 'cobre', {
      luz: corriente ? 0.5 : 0,
      ...DEL_CONDENSADOR,
    }),
    dePie('mitad/letrero', es, [MEDIO, MITAD - 3, 0], [22, 6, 0.6], 'papel', {
      renglones: [dice],
      cuerpo: 4,
      ...DEL_CONDENSADOR,
      // Al separar las piezas se corre por su varilla, y no asoma medio cortado al ir a ver la otra celda.
      aparte: [-10, 8, 0],
    }),
    ...(cuando.length === 0
      ? []
      : [
          caja('cuando/pie', suya, [MEDIO, MITAD + 0.25, -0.55], [0.8, 5, 0.5], 'aluminio', DEL_CONDENSADOR),
          dePie('cuando', suya, [MEDIO, MITAD + 5, 0], [24.4, 11, 0.6], 'papel', {
            renglones: cuando,
            cuerpo: 3.6,
            ...DEL_CONDENSADOR,
          }),
        ]),
  ];
}

/** La línea sigue hacia los dos lados, con más celdas colgadas de las que caben aquí. */
const lineaDeBit = (bit: number): readonly Solido[] => [
  caja('linea-de-bit', 'linea-de-bit', [-8, 2.6, LINEA_Z], [76, 3.2, 1.9], 'cobre', {
    luz: bit,
    canto: 0.3,
    ...DE_LA_LINEA,
  }),
  caja('linea-de-bit/bajada', 'linea-de-bit', [PUERTA + 3.75, 0, -1.7], [1.9, 2.6, 6.9], 'tungsteno', {
    luz: bit,
    aparte: [0, 3, -2],
    turno: 0.35,
  }),
];

/** Sube desde lo que hay delante del óxido y llega a la línea de bit, que pasa por detrás. */
function subida(
  pieza: string,
  x: number,
  z: number,
  desde: number,
  luz: number,
  aparte: V3,
  turno: number,
): readonly Solido[] {
  const detras = LINEA_Z + 0.95;
  const delante = z + 0.8;
  return [
    caja(`${pieza}/subida`, pieza, [x, desde, z], [1.6, 2.6 - desde, 1.6], 'tungsteno', {
      luz,
      aparte,
      turno,
    }),
    caja(
      `${pieza}/puente`,
      pieza,
      [x, 2.6, (detras + delante) / 2],
      [1.6, 1.6, delante - detras],
      'tungsteno',
      {
        luz,
        aparte,
        turno,
      },
    ),
  ];
}

/** Un transistor tumbado: dos orillas de silicio y una puerta que cruza por encima. */
function plano(
  id: string,
  pieza: string,
  [x, y, z]: V3,
  largo: number,
  luz: number,
  aparte: V3,
  turno: number,
): readonly Solido[] {
  return [
    ...[-1, 1].map((lado) =>
      caja(
        `${id}/${lado < 0 ? 'izquierda' : 'derecha'}`,
        pieza,
        [x + lado * 2.7, y, z],
        [3, 1.2, largo],
        'silicio',
        { tono: 0.3, aparte, turno },
      ),
    ),
    caja(`${id}/canal`, pieza, [x, y, z], [2.4, 1, largo], 'silicio', { aparte, turno }),
    caja(`${id}/aislante`, pieza, [x, y + 1, z], [2, 0.4, largo], 'oxido', { aparte, turno }),
    caja(`${id}/puerta`, pieza, [x, y + 1.4, z], [2, 2.2, largo + 2.4], 'electrodo', {
      luz,
      tono: 0.2,
      aparte,
      turno,
    }),
  ];
}

const precarga = ({ precarga: encendida, corriente }: EstadoDeCelda): readonly Solido[] => {
  const aparte: V3 = [0, 9, 3];
  const x = BANCADA.precarga;
  return [
    ...plano('precarga', 'precarga', [x, FONDO_DEL_AISLANTE, 2.6], 5, encendida ? 1 : 0, aparte, 0.6),
    ...subida('precarga', x - 2.7, -0.6, FONDO_DEL_AISLANTE + 1.2, encendida ? 0.5 : 0, aparte, 0.6),
    caja(
      'precarga/media-tension',
      'precarga',
      [x + 5.4, FONDO_DEL_AISLANTE + 1.2, 2.6],
      [7.4, 1.4, 4.4],
      'cobre',
      {
        luz: corriente ? 0.5 : 0,
        aparte,
        turno: 0.6,
        impresos: [{ texto: '½', en: [1.2, 0], cuerpo: 3 }],
      },
    ),
  ];
};

/** Dos inversores cruzados, con la tensión que hay en la salida de cada uno: primero, el de la izquierda. */
function cruzados(
  id: string,
  pieza: string,
  [x, y, z]: V3,
  separacion: number,
  [suya, contraria]: readonly [number, number],
  aparte: V3,
  turno: number,
): readonly Solido[] {
  const izquierda = x - separacion / 2;
  const derecha = x + separacion / 2;
  const inversor = (lado: string, cx: number, entrada: number, salida: number): readonly Solido[] => [
    ...plano(`${id}/${lado}/arriba`, pieza, [cx, y, z - 3.6], 4.4, entrada, aparte, turno),
    ...plano(`${id}/${lado}/abajo`, pieza, [cx, y, z + 3.6], 4.4, entrada, aparte, turno),
    caja(`${id}/${lado}/salida`, pieza, [cx + (cx < x ? 2.7 : -2.7), y + 1.2, z], [1.6, 3.4, 9], 'cobre', {
      luz: salida,
      aparte,
      turno,
    }),
  ];
  const cable = (lado: string, desde: V3, hasta: V3, luz: number): Solido => ({
    id: `${id}/cable-${lado}`,
    pieza,
    forma: 'hilo',
    en: desde,
    hasta,
    radio: 0.45,
    arco: 3.4,
    material: 'cobre',
    luz,
    aparte,
    turno,
  });
  return [
    ...inversor('izquierdo', izquierda, contraria, suya),
    ...inversor('derecho', derecha, suya, contraria),
    cable('ida', [izquierda + 2.7, y + 4.6, z - 2], [derecha, y + 3.6, z - 1], suya),
    cable('vuelta', [derecha - 2.7, y + 4.6, z + 2], [izquierda, y + 3.6, z + 1], contraria),
  ];
}

function amplificador({ amplifica, bit, llega }: EstadoDeCelda): readonly Solido[] {
  const aparte: V3 = [0, 11, 3];
  const x = BANCADA.amplificador;
  return [
    ...cruzados(
      'amplificador',
      'amplificador',
      [x, FONDO_DEL_AISLANTE, 2.6],
      14,
      amplifica ? [bit, 1 - bit] : [0, 0],
      aparte,
      0.5,
    ),
    ...subida('amplificador', x - 4.3, -1.1, FONDO_DEL_AISLANTE + 4.6, bit, aparte, 0.5),
    ...(llega === null
      ? []
      : [
          dePie('llega', 'amplificador', [x + 13, 7, 2.6], [9, 9, 0.6], 'papel', {
            renglones: [llega],
            cuerpo: 7,
            aparte,
            turno: 0.5,
          }),
          {
            id: 'llega/cable',
            pieza: 'amplificador',
            forma: 'hilo',
            en: [x + 13, 7, 2.9],
            hasta: [x + 7, -5.4, 2.6],
            radio: 0.45,
            material: 'cobre',
            luz: Number(llega),
            aparte,
            turno: 0.5,
          } as const,
        ]),
  ];
}

/* ---- La celda de seis transistores ---- */

const SEIS = 74;
const SUELO_DE_SEIS = -6;

const LADOS = [
  { lado: -1, cual: 0, acceso: 'accesos/izquierdo', letrero: 'anillo/suyo' },
  { lado: 1, cual: 1, acceso: 'accesos/derecho', letrero: 'anillo/contrario' },
] as const;

const celdaDeSeis = ({ anillo, lineas, abierta, dice }: EstadoDeSeis): readonly Solido[] => {
  const delAnillo: V3 = [0, 12, 0];
  return [
    caja('oblea-de-seis', 'celda-de-seis', [SEIS, SUELO, 0], [54, SUELO_DE_SEIS - SUELO, 34], 'silicio', {
      tono: -0.45,
      aparte: [0, -7, 0],
      turno: 1,
      canto: 0.3,
    }),
    ...cruzados('anillo', 'anillo', [SEIS, SUELO_DE_SEIS, -2], 16, anillo, delAnillo, 0.4),
    ...LADOS.flatMap(({ lado, cual, acceso, letrero }): readonly Solido[] => {
      const x = SEIS + lado * 19.5;
      const rotulo = SEIS + lado * 8 - 1.5;
      const aparte: V3 = [lado * 7, 6, 4];
      return [
        // Detrás del anillo, cada letrero al lado del que es, y por encima de los cables.
        caja(`${letrero}/pie`, 'anillo', [rotulo, SUELO_DE_SEIS, -15], [0.8, 5, 0.5], 'aluminio', {
          aparte: delAnillo,
          turno: 0.4,
        }),
        dePie(letrero, 'anillo', [rotulo, SUELO_DE_SEIS + 5, -14.6], [15.4, 6, 0.6], 'papel', {
          renglones: [enVoltios(anillo[cual])],
          cuerpo: 3.6,
          aparte: delAnillo,
          turno: 0.4,
        }),
        ...plano(acceso, 'accesos', [x, SUELO_DE_SEIS, -2], 6, abierta ? 1 : 0, aparte, 0.5),
        caja(
          `${acceso}/al-anillo`,
          'accesos',
          [x - lado * 7, SUELO_DE_SEIS + 0.2, -2],
          [5.6, 1, 1.6],
          'cobre',
          { luz: anillo[cual], aparte: [lado * 3.5, 3, 2], turno: 0.5 },
        ),
        caja(
          `linea-de-bit-de-seis/${acceso}`,
          'celda-de-seis',
          [x + lado * 5.1, SUELO_DE_SEIS, -1],
          [1.6, 3, 30],
          'cobre',
          { luz: lineas[cual], aparte: [lado * 9, 0, 0], turno: 0.7 },
        ),
      ];
    }),
    // A la misma altura que el de la otra celda, para ver cuál contesta antes.
    ...(dice === null
      ? []
      : [
          caja('veredicto/pie', 'accesos', [SEIS, SUELO_DE_SEIS, -15.6], [1, MITAD + 6, 0.8], 'aluminio'),
          dePie('veredicto', 'accesos', [SEIS, MITAD - 3, -15], [23, 6, 0.6], 'papel', {
            renglones: [`es un ${dice}`],
            cuerpo: 4,
          }),
        ]),
    caja(
      'linea-de-palabra-de-seis',
      'celda-de-seis',
      [SEIS, SUELO_DE_SEIS, 9.4],
      [44, 2.4, 1.9],
      'tungsteno',
      {
        luz: abierta ? 1 : 0,
        aparte: [0, 0, 6],
        turno: 0.7,
      },
    ),
  ];
};

export function montaje(estado: EstadoDeCelda): Montaje {
  return {
    metros: 1e-8,
    pose: { mira: [19, 10, 0], distancia: 208, grados: -16, altura: 28 },
    corte: { grados: 90, pasaPor: [VASO.x, 0, 0], recorrido: 8, parte: 0.5 },
    solidos: [
      ...suelo(estado.abierta),
      ...celdaDeSeis(estado.seis),
      ...condensador(estado.carga),
      ...motas(estado),
      ...regla(estado),
      palabra('linea-de-palabra', PUERTA, estado.abierta ? 1 : 0, [0, 0, 16]),
      palabra('linea-vecina', VECINA, estado.vecina ? 1 : 0, [6, 0, 16]),
      ...lineaDeBit(estado.bit),
      ...precarga(estado),
      ...amplificador(estado),
    ],
  };
}
