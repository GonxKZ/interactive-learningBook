/**
 * Un programa en dos núcleos, a los dos lados de un murete de vidrio.
 *
 * Detrás está lo que ve el programa: sus instrucciones y dieciséis registros, con lo que ha dejado en ellos cada núcleo.
 * Delante, lo que no ve. Las casillas, los puestos de la cola y las operaciones de la caché están todos, uno a uno. Cada
 * instrucción tiene una ficha en cada núcleo, y la ficha va del montón al decodificador, a su unidad y al vidrio.
 */
import { registro64 } from '#dominio/instrumentos/ins-decodificador/x86-nombres.ts';
import type { Copias, Impreso, Montaje, Solido, V3 } from '#dominio/montaje/montaje.ts';
import type { Estado } from './casos.ts';
import { casillasDe, CON_CACHE, correr, registrosEn, resultados, SENCILLO, ZEN_4 } from './nucleos.ts';
import type { Corrida, Unidad, Viaje } from './nucleos.ts';
import { PROGRAMAS } from './programas.ts';
import type { Programa } from './programas.ts';

export { estadoDelPaso, PASOS, REPOSO } from './casos.ts';

/* ---- Medidas, en centímetros de papel. El murete está en z = 0: detrás, la ISA; delante, los núcleos ---- */

const SUELO = 0.2;
const FICHA: V3 = [1.05, 0.34, 1.05];
const TURNOS = { arriba: 0, medio: 0.35, abajo: 0.7 } as const;
/** Cuánto sube al despiezar cada bloque, con su letrero y con la ficha que tenga encima. */
type Aparte = Pick<Solido, 'aparte' | 'turno'>;
const DE_LO_VISIBLE: Aparte = { aparte: [0, 2.4, 0], turno: TURNOS.arriba };
const DE_LA_UNIDAD: Aparte = { aparte: [0, 1.6, 0], turno: TURNOS.arriba };
const DEL_DECODIFICADOR: Aparte = { aparte: [0, 1.2, 0], turno: TURNOS.medio };
const DE_LAS_CASILLAS: Aparte = { aparte: [0, 1.4, 0], turno: TURNOS.medio };
const DE_LA_COLA: Aparte = { aparte: [0, 1, 0], turno: TURNOS.abajo };
const DE_LA_CACHE: Aparte = { aparte: [0, 0.8, 0], turno: TURNOS.abajo };

interface Sitio {
  readonly letra: 's' | 'z';
  readonly nombre: string;
  /** El centro de la columna por la que pasan las fichas. */
  readonly x: number;
  /** Dónde están, en x, los decodificadores y las ALU. */
  readonly bocas: readonly number[];
}
const SITIOS: readonly [sencillo: Sitio, zen: Sitio] = [
  { letra: 's', nombre: 'sencillo', x: -12, bocas: [0] },
  { letra: 'z', nombre: 'Zen 4', x: 2.75, bocas: [-5.25, -1.75, 1.75, 5.25] },
];
const Z = { decodificador: 13.5, cola: 10.8, casillas: 7.3, unidad: 3.9, monton: 17.2 } as const;
/** La ficha se pone detrás del letrero de su bloque. */
const DETRAS = 0.5;

/** A la derecha del núcleo grande van las unidades que no hacen cuentas y la caché de operaciones. */
const AL_LADO = 13.75;
const CACHE_Z = 11.4;
interface AlLado {
  readonly pieza: string;
  readonly unidad: Unidad;
  /** Cuál es de las de su clase. */
  readonly puesto: number;
  readonly nombre: string;
  readonly en: readonly [x: number, z: number];
  readonly mide: readonly [ancho: number, fondo: number];
}
const DE_AL_LADO: readonly AlLado[] = [
  ...[0, 1, 2].map((puesto): AlLado => ({
    pieza: 'z-agus',
    unidad: 'agu',
    puesto,
    nombre: `AGU ${puesto}`,
    en: [11 + puesto * 2.1, Z.unidad],
    mide: [2, 2.4],
  })),
  { pieza: 'z-saltos', unidad: 'saltos', puesto: 0, nombre: 'saltos', en: [AL_LADO, 6.4], mide: [4.4, 2.2] },
];

/* ---- Un núcleo en un momento ---- */

interface Momento extends Sitio {
  readonly programa: Programa;
  readonly corrida: Corrida;
  readonly ciclo: number;
}
interface Ejecutado {
  readonly programa: Programa;
  readonly corridas: readonly [sencillo: Corrida, zen: Corrida];
  readonly salen: ReadonlyMap<number, bigint>;
}
const EJECUTADOS = new Map<string, Ejecutado>();
/** El programa, ejecutado por los dos. Se guarda, porque hace falta en cada paso. */
function ejecutado({ programa, yaDescifradas, apuesta }: Estado): Ejecutado {
  const clave = `${programa} ${String(yaDescifradas)} ${apuesta}`;
  const hecho = EJECUTADOS.get(clave);
  if (hecho !== undefined) return hecho;
  const suyo = PROGRAMAS[programa];
  const nuevo: Ejecutado = {
    programa: suyo,
    corridas: [correr(suyo, SENCILLO), correr(suyo, yaDescifradas ? CON_CACHE : ZEN_4, apuesta)],
    salen: resultados(suyo),
  };
  EJECUTADOS.set(clave, nuevo);
  return nuevo;
}

/** Lo que está dentro en ese ciclo: ha entrado, no ha acabado y no se ha tirado. */
const estaDentro = ({ entra, acaba, seTira }: Viaje, ciclo: number): boolean =>
  entra <= ciclo && ciclo < (acaba ?? seTira ?? Infinity);
/** Si esa unidad empieza a hacer algo en ese ciclo. */
const trabaja = ({ corrida, ciclo }: Momento, unidad: Unidad, puesto: number): boolean =>
  corrida.viajes.some(
    (viaje) =>
      viaje.unidad === unidad &&
      viaje.puesto === puesto &&
      viaje.calcula === ciclo &&
      estaDentro(viaje, ciclo),
  );

/* ---- Detrás del murete, lo que ve el programa ---- */

/** Lo que hay en un registro. Una dirección es un número que no cabe, y en su sitio va una flecha. */
function escrito(valor: bigint): Pick<Impreso, 'texto' | 'cuerpo'> {
  if (valor >= 1000n) return { texto: '→', cuerpo: 0.65 };
  // Con tres cifras hay que apretarse, que si no los valores de los dos núcleos parecen un número solo.
  return { texto: String(valor), cuerpo: valor < 100n ? 0.65 : 0.54 };
}
/** El tablero de los registros, al lado del del programa. Delante de él van las cuentas de ciclos. */
const REGISTROS = {
  x: 7.4,
  z: -7.565,
  ancho: 11.2,
  fondo: 7.97,
  casilla: [2.55, 1.74],
  paso: [2.7, 1.89],
} as const;

/** Los registros en los que ya ha escrito alguna de las instrucciones que cuentan. */
const yaEscritos = ({ programa, corrida, ciclo }: Momento): ReadonlySet<number | null> =>
  new Set(
    corrida.viajes.flatMap(({ cual, acaba }) =>
      acaba !== null && acaba <= ciclo ? [programa.instrucciones[cual]?.escribe ?? null] : [],
    ),
  );

/**
 * Los registros son de la ISA, así que hay un solo tablero. En cada casilla están los dos valores: a la izquierda el
 * que ha dejado el núcleo sencillo, y a la derecha, el de Zen 4. Cuando los dos acaban, en todas hay dos veces lo mismo.
 */
function registros(momentos: readonly Momento[]): readonly Solido[] {
  const [ancho, fondo] = REGISTROS.casilla;
  const vistos = momentos.map((momento) => ({
    letra: momento.letra,
    valores: registrosEn(momento.corrida, momento.ciclo),
    escritos: yaEscritos(momento),
  }));
  return [
    {
      id: 'tablero-de-registros',
      pieza: 'isa',
      forma: 'caja',
      en: [REGISTROS.x, 0, REGISTROS.z],
      mide: [REGISTROS.ancho, SUELO, REGISTROS.fondo],
      material: 'carton',
    },
    ...Array.from({ length: 16 }, (_, cual) => cual).flatMap((cual): readonly Solido[] => {
      const suyo = { pieza: 'registros-visibles', ...DE_LO_VISIBLE } as const;
      const x = REGISTROS.x + ((cual % 4) - 1.5) * REGISTROS.paso[0];
      const z = REGISTROS.z + (Math.floor(cual / 4) - 1.5) * REGISTROS.paso[1];
      return [
        {
          id: `registro-${cual}`,
          ...suyo,
          forma: 'caja',
          en: [x, SUELO, z],
          mide: [ancho, 0.3, fondo],
          material: 'cobre',
        },
        {
          id: `registro-${cual}-nombre`,
          ...suyo,
          forma: 'caja',
          en: [x, SUELO + 0.3, z - 0.42],
          mide: [ancho - 0.08, 0.06, 0.8],
          material: 'papel',
          impresos: [{ texto: registro64(cual), en: [0, 0], cuerpo: 0.67, letra: 'codigo' }],
        },
        ...vistos.map(({ letra, valores, escritos }, lado): Solido => ({
          id: `${letra}-registro-${cual}`,
          ...suyo,
          forma: 'caja',
          en: [x + (lado - 0.5) * (ancho / 2 - 0.02), SUELO + 0.3, z + 0.42],
          mide: [ancho / 2 - 0.06, 0.06, 0.8],
          material: 'papel',
          luz: escritos.has(cual) ? 1 : 0,
          impresos: [{ ...escrito(valores[cual] ?? 0n), en: [0, 0], letra: 'codigo' }],
        })),
      ];
    }),
  ];
}

function cuentaDe({ corrida: { final, seHaParado }, ciclo }: Momento): string {
  if (ciclo < final) return `ciclo ${ciclo}`;
  return `${seHaParado ? 'para' : 'fin'} en el ${final}`;
}
/** La cuenta de ciclos de cada núcleo, delante de su columna de valores. Dice de quién es cada lado. */
const contadores = (momentos: readonly Momento[]): readonly Solido[] =>
  momentos.map((momento, lado): Solido => {
    const { letra, nombre, corrida, ciclo } = momento;
    const quieto = ciclo >= corrida.final;
    return {
      id: `${letra}-ciclos`,
      pieza: 'ciclos',
      forma: 'caja',
      en: [REGISTROS.x + (lado - 0.5) * 5.7, 0, -2.38],
      mide: [5.5, 0.4, 2],
      material: quieto && corrida.seHaParado ? 'carton' : 'papel',
      luz: quieto && !corrida.seHaParado ? 1 : 0,

      ...DE_LO_VISIBLE,
      impresos: [
        { texto: nombre, en: [0, -0.43], cuerpo: 0.73 },
        { texto: cuentaDe(momento), en: [0, 0.43], cuerpo: 0.7 },
      ],
    };
  });

const PROGRAMA_X = -7.9;
interface Papel {
  readonly x: number;
  readonly ancho: number;
  readonly cuerpo: number;
}
/** El papel de cada instrucción. Si son pocas van en una columna, y así son más grandes. */
const papelDe = (cuantas: number, cual: number): Papel =>
  cuantas > 4
    ? { x: PROGRAMA_X + (cual < 4 ? -3.5 : 3.5), ancho: 6.85, cuerpo: 0.64 }
    : { x: PROGRAMA_X, ancho: 10.4, cuerpo: 0.74 };

/** El programa. Al final se oscurecen las instrucciones por las que no ha pasado. */
function delPrograma({ instrucciones }: Programa, noCuentan: ReadonlySet<number>): readonly Solido[] {
  return [
    {
      id: 'tablero-del-programa',
      pieza: 'isa',
      forma: 'caja',
      en: [PROGRAMA_X, 0, -5.365],
      mide: [14.4, SUELO, 7.97],
      material: 'carton',
      impresos: [{ texto: 'x86-64', en: [0, 3.2], cuerpo: 0.84 }],
    },
    ...instrucciones.map(({ texto, etiqueta }, cual): Solido => {
      const { x, ancho, cuerpo } = papelDe(instrucciones.length, cual);
      const linea = (dicho: string, en: Impreso['en'], suyo = cuerpo): Impreso => ({
        texto: dicho,
        en,
        cuerpo: suyo,
        letra: 'codigo',
      });
      const suya = `${cual + 1} ${texto}`;
      return {
        id: `instruccion-${cual + 1}`,
        pieza: 'instrucciones',
        forma: 'caja',
        en: [x, SUELO, -8.5 + (cual % 4) * 1.55],
        mide: [ancho, 0.16, 1.35],
        material: noCuentan.has(cual) ? 'carton' : 'papel',
        tono: noCuentan.has(cual) ? -0.45 : 0,
        impresos:
          etiqueta === undefined
            ? [linea(suya, [0, 0])]
            : [linea(`${etiqueta}:`, [-1.8, -0.32], 0.58), linea(suya, [0, 0.31], 0.58)],
      };
    }),
  ];
}

const MURETE_X = -0.2;
/** Lo que separa el murete, escrito encima. En dos letreros: el motor recorta los textos de más de 51 letras. */
const DEL_MURETE = [
  { id: 'murete-detras', x: -10, ancho: 12.4, texto: 'detrás, lo que ve un programa' },
  { id: 'murete-delante', x: 4.2, ancho: 14.4, texto: 'delante, lo que decide el fabricante' },
] as const;
const MURETE: readonly Solido[] = [
  {
    id: 'murete',
    pieza: 'pared',
    forma: 'caja',
    en: [MURETE_X, 0, -0.65],
    mide: [33.6, 0.7, 0.9],
    material: 'vidrio',
  },
  ...DEL_MURETE.map(({ id, x, ancho, texto }): Solido => ({
    id,
    pieza: 'pared',
    forma: 'caja',
    en: [MURETE_X + x, 0.7, -0.65],
    mide: [ancho, 0.06, 0.8],
    material: 'papel',
    impresos: [{ texto, en: [0, 0], cuerpo: 0.62 }],
  })),
];

/* ---- Las fichas ---- */

type EnLaMesa = Pick<Solido, 'en' | 'aparte' | 'turno'>;

/** Encima de la unidad que la está haciendo. */
function enSuUnidad({ x, bocas }: Sitio, { unidad, puesto }: Viaje): EnLaMesa {
  if (unidad === 'alu')
    return { en: [x + (bocas[puesto] ?? 0), SUELO + 1, Z.unidad - DETRAS], ...DE_LA_UNIDAD };
  const suya = DE_AL_LADO.find((una) => una.unidad === unidad && una.puesto === puesto);
  const [suX, suZ] = suya?.en ?? [AL_LADO, Z.unidad];
  return { en: [suX, SUELO + 0.8, suZ - DETRAS], ...DE_LA_UNIDAD };
}

/** Por donde entra: un decodificador o, si ya estaba descifrada, la caché de operaciones. */
function alEntrar({ x, bocas, corrida: { nucleo, viajes } }: Momento, viaje: Viaje): EnLaMesa {
  const orden = viajes.filter(({ entra }) => entra === viaje.entra).indexOf(viaje);
  return nucleo === CON_CACHE
    ? {
        en: [AL_LADO + ((orden % 3) - 1) * 1.4, SUELO + 0.3, CACHE_Z + (orden < 3 ? -0.75 : 0.75)],
        ...DE_LA_CACHE,
      }
    : { en: [x + (bocas[orden] ?? 0), SUELO + 0.8, Z.decodificador - DETRAS], ...DEL_DECODIFICADOR };
}

/** Dónde está la ficha de una instrucción que ha entrado y no ha acabado. Si está encima de algo, se levanta con ello. */
function pasando(momento: Momento, viaje: Viaje, ciclo: number): EnLaMesa {
  const { x, corrida } = momento;
  if (ciclo === viaje.entra) return alEntrar(momento, viaje);
  if (ciclo === viaje.calcula) return enSuUnidad(momento, viaje);
  // El que va en orden no tiene cola: espera en el decodificador, y luego en la ALU a que conteste la memoria.
  if (corrida.nucleo.enOrden)
    return ciclo < viaje.calcula ? alEntrar(momento, viaje) : enSuUnidad(momento, viaje);
  const puesto = corrida.viajes.indexOf(viaje);
  return { en: [x - 7.6 + 1.2 * puesto, SUELO + 0.24, Z.cola], ...DE_LA_COLA };
}

function sitioDeLaFicha(momento: Momento, cual: number, viaje: Viaje | undefined): EnLaMesa {
  const { x, corrida, ciclo } = momento;
  const suSitio = x + (cual - 3.5) * 1.25;
  if (viaje !== undefined && estaDentro(viaje, ciclo)) return pasando(momento, viaje, ciclo);
  // La que no se puede hacer se queda donde estaba al verse que no. Las que iban detrás vuelven al montón.
  if (viaje?.falla === true) return pasando(momento, viaje, corrida.final - 1);
  const cuenta = viaje !== undefined && viaje.acaba !== null;
  return { en: [suSitio, 0, cuenta ? 0.55 : Z.monton] };
}

const fichas = (momento: Momento): readonly Solido[] =>
  momento.programa.instrucciones.map((_, cual): Solido => {
    const { letra, corrida, ciclo } = momento;
    const viaje = corrida.viajes.findLast((uno) => uno.cual === cual && uno.entra <= ciclo);
    const dentro = viaje !== undefined && estaDentro(viaje, ciclo);
    const tirada = viaje !== undefined && !dentro && viaje.seTira !== null;
    return {
      id: `${letra}-ficha-${cual + 1}`,
      pieza: 'fichas',
      forma: 'caja',
      ...sitioDeLaFicha(momento, cual, viaje),
      mide: FICHA,
      material: tirada ? 'carton' : 'dato',
      tono: tirada ? -0.6 : 0,
      luz: dentro ? 1 : 0,
      impresos: [{ texto: String(cual + 1), en: [0, 0], cuerpo: 0.86, letra: 'codigo' }],
    };
  });

/* ---- Delante, los dos núcleos ---- */

/** El nombre de un bloque, en papel: se lee igual con luz y sin ella. */
const letrero = (
  id: string,
  suyo: Pick<Solido, 'pieza' | 'aparte' | 'turno'>,
  en: V3,
  ancho: number,
  texto: string,
): Solido => ({
  id: `${id}-letrero`,
  ...suyo,
  forma: 'caja',
  en,
  mide: [ancho, 0.1, 0.8],
  material: 'papel',
  impresos: [{ texto, en: [0, 0], cuerpo: 0.57 }],
});

/** Los que descifran, uno por boca. */
function decodificadores(momento: Momento, pieza: string): readonly Solido[] {
  const { letra, x, bocas, corrida, ciclo } = momento;
  const descifradas =
    corrida.nucleo === CON_CACHE ? 0 : corrida.viajes.filter(({ entra }) => entra === ciclo).length;
  const suyo = { pieza, ...DEL_DECODIFICADOR };
  return bocas.flatMap((boca, cual): readonly Solido[] => {
    const id = `${letra}-decodificador-${cual}`;
    return [
      {
        id,
        ...suyo,
        forma: 'caja',
        en: [x + boca, SUELO, Z.decodificador],
        mide: [3.2, 0.8, 2.4],
        material: 'tungsteno',
        luz: cual < descifradas ? 1 : 0,
      },
      letrero(id, suyo, [x + boca, SUELO + 0.8, Z.decodificador + 0.66], 2.86, 'descifra'),
    ];
  });
}

/** Las que hacen las cuentas, una por boca. */
function alus(momento: Momento, pieza: string): readonly Solido[] {
  const { letra, x, bocas } = momento;
  const suyo = { pieza, ...DE_LA_UNIDAD };
  return bocas.flatMap((boca, cual): readonly Solido[] => {
    const id = `${letra}-alu-${cual}`;
    return [
      {
        id,
        ...suyo,
        forma: 'caja',
        en: [x + boca, SUELO, Z.unidad],
        mide: [3.2, 1, 2.4],
        material: 'silicio',
        luz: trabaja(momento, 'alu', cual) ? 1 : 0,
      },
      letrero(id, suyo, [x + boca, SUELO + 1, Z.unidad + 0.66], 2.86, `ALU ${cual}`),
    ];
  });
}

/** Las que calculan direcciones y la que comprueba los saltos. Solo las tiene Zen 4. */
const lasDeAlLado = (momento: Momento): readonly Solido[] =>
  DE_AL_LADO.flatMap(({ pieza, unidad, puesto, nombre, en: [x, z], mide: [ancho, fondo] }) => {
    const id = `z-${unidad}-${puesto}`;
    const suyo = { pieza, ...DE_LA_UNIDAD };
    const bloque: Solido = {
      id,
      ...suyo,
      forma: 'caja',
      en: [x, SUELO, z],
      mide: [ancho, 0.8, fondo],
      material: 'silicio',
      tono: 0.3,
      luz: trabaja(momento, unidad, puesto) ? 1 : 0,
    };
    return [bloque, letrero(id, suyo, [x, SUELO + 0.8, z + 0.6], unidad === 'agu' ? 1.8 : 2.6, nombre)];
  });

const luces = (cuantas: number, encendidas: ReadonlySet<number>): Uint8Array =>
  Uint8Array.from({ length: cuantas }, (_, cual) => (encendidas.has(cual) ? 255 : 0));

/** Lo que solo tiene el sencillo: dieciséis casillas, y ninguna de sobra. */
function delSencillo({ x, programa, corrida, ciclo }: Momento): readonly Solido[] {
  return [
    {
      id: 's-base',
      pieza: 'sencillo',
      forma: 'caja',
      en: [x, 0, 8.7],
      mide: [9.8, SUELO, 15],
      material: 'ceramica',
      impresos: [{ texto: 'Un núcleo sencillo', en: [0, 6.85], cuerpo: 0.84 }],
    },
    {
      id: 's-casillas',
      pieza: 's-registros',
      forma: 'caja',
      en: [x - 3.85, SUELO, Z.casillas - 0.55],
      mide: [0.9, 0.4, 0.9],
      material: 'cobre',
      ...DE_LAS_CASILLAS,
      copias: {
        cuantas: [8, 1, 2],
        paso: [1.1, 1, 1.1],
        luces: luces(16, casillasDe(programa, corrida, ciclo).enUso),
        edicion: ciclo,
      },
    },
  ];
}

/** Lo que tiene de más Zen 4, contado: 224 casillas, 320 puestos y 6912 operaciones guardadas. */
export const CUANTO = { casillas: [28, 8], cola: [64, 5], cache: [64, 108] } as const;
const PASO = { casillas: [0.6, 0.54], cola: [0.26, 0.4], cache: [0.07, 0.07] } as const;
/** Donde empiezan, para que queden centrados en su columna. */
const empieza = (que: keyof typeof CUANTO, eje: 0 | 1): number =>
  -((CUANTO[que][eje] - 1) * PASO[que][eje]) / 2;
/** La columna de la caché de operaciones en la que está la línea de este programa. */
const LINEA = 6;

/** Lo que Zen 4 guarda en copias: las casillas, los puestos de la cola y las operaciones ya descifradas. */
function deZen4(momento: Momento): readonly Solido[] {
  const { x, programa, corrida, ciclo } = momento;
  const { viajes, nucleo } = corrida;
  const { enUso } = casillasDe(programa, corrida, ciclo);
  const enLaCola = viajes.flatMap((viaje, puesto) =>
    viaje.entra < ciclo && estaDentro(viaje, ciclo) ? [puesto] : [],
  );
  // Lo que se descifra se queda guardado, una operación detrás de otra en la misma línea.
  const guardadas = viajes.flatMap(({ cual, entra }) =>
    nucleo === CON_CACHE || entra < ciclo ? [LINEA + cual * CUANTO.cache[0]] : [],
  );
  const copias = (que: keyof typeof CUANTO, encendidas: readonly number[]): Copias => {
    const [aLoLargo, aLoAncho] = CUANTO[que];
    return {
      cuantas: [aLoLargo, 1, aLoAncho],
      paso: [PASO[que][0], 1, PASO[que][1]],
      luces: luces(aLoLargo * aLoAncho, new Set(encendidas)),
      edicion: ciclo,
    };
  };
  const enLaEsquina = (que: keyof typeof CUANTO, [suX, suZ]: readonly [number, number]): V3 => [
    suX + empieza(que, 0),
    SUELO,
    suZ + empieza(que, 1),
  ];
  return [
    {
      id: 'z-base',
      pieza: 'zen4',
      forma: 'caja',
      en: [5.25, 0, 8.7],
      mide: [22.5, SUELO, 15],
      material: 'ceramica',
      impresos: [{ texto: 'Zen 4', en: [x - 5.25, 6.85], cuerpo: 0.84 }],
    },
    {
      id: 'z-casillas',
      pieza: 'z-registros',
      forma: 'caja',
      en: enLaEsquina('casillas', [x, Z.casillas]),
      mide: [0.5, 0.4, 0.42],
      material: 'cobre',
      ...DE_LAS_CASILLAS,
      copias: copias('casillas', [...enUso]),
    },
    {
      id: 'z-cola',
      pieza: 'z-cola',
      forma: 'caja',
      en: enLaEsquina('cola', [x, Z.cola]),
      mide: [0.2, 0.24, 0.32],
      material: 'aluminio',
      ...DE_LA_COLA,
      copias: copias('cola', enLaCola),
    },
    {
      id: 'z-cache-de-operaciones',
      pieza: 'z-cache',
      forma: 'caja',
      en: enLaEsquina('cache', [AL_LADO, CACHE_Z]),
      mide: [0.05, 0.3, 0.05],
      material: 'oro',
      ...DE_LA_CACHE,
      copias: copias('cache', guardadas),
    },
  ];
}

interface Guardado {
  readonly casilla: number;
  /** Los nombres que hay apuntados a ella. Casi siempre uno, y más si se ha copiado un registro en otro. */
  readonly registros: readonly number[];
  readonly valor: string;
  /** Es el valor que ve ahora el programa en alguno de esos registros. */
  readonly seVe: boolean;
}
const NOMBRES_POR_RENGLON = 4;
/** Lo que se levantan los papeles sobre las casillas: más pegados, los huecos que hay entre ellas les marcan rayas. */
const HOLGURA = 0.3;
/** Un papel con lo que guarda una casilla, justo delante de ella. */
function papelDeCasilla({ x }: Sitio, { casilla, registros, valor, seVe }: Guardado): Solido {
  const columna = casilla % CUANTO.casillas[0];
  const fila = Math.floor(casilla / CUANTO.casillas[0]);
  const nombres = registros.map(registro64);
  const renglones = Array.from({ length: Math.ceil(nombres.length / NOMBRES_POR_RENGLON) }, (_, i) =>
    nombres.slice(i * NOMBRES_POR_RENGLON, (i + 1) * NOMBRES_POR_RENGLON).join(' '),
  );
  // Lo que le falte de ancho y de fondo lo coge hacia la derecha y hacia delante.
  const [ancho, fondo] = [nombres.length === 1 ? 1.5 : 6.5, 0.9 + 0.8 * renglones.length];
  // El de la primera se mete un poco, que si no se sale del núcleo.
  const suX = x + empieza('casillas', 0) + columna * PASO.casillas[0] + (columna === 0 ? 0.15 : 0);
  return {
    id: `z-papel-${casilla}`,
    pieza: 'z-registros',
    forma: 'caja',
    en: [
      suX + (ancho - 1.5) / 2,
      SUELO + 0.4 + HOLGURA,
      Z.casillas + empieza('casillas', 1) + fila * PASO.casillas[1] + 0.3 + fondo / 2,
    ],
    mide: [ancho, 0.08, fondo],
    material: 'papel',
    luz: seVe ? 1 : 0,
    ...DE_LAS_CASILLAS,
    impresos: [
      ...renglones.map((texto, i): Impreso => ({
        texto,
        en: [0, 0.45 + 0.8 * i - fondo / 2],
        cuerpo: 0.68,
        letra: 'codigo',
      })),
      { texto: valor, en: [0, fondo / 2 - 0.45], cuerpo: 0.72, letra: 'codigo' },
    ],
  };
}

const RAX = 0;
/** Lo que guardan las casillas que se han pedido y la que tenía `rax` al empezar. */
function papelesDeCasillas(momento: Momento, salen: ReadonlyMap<number, bigint>): readonly Solido[] {
  const { programa, corrida, ciclo } = momento;
  const { pedidas, deCadaRegistro } = casillasDe(programa, corrida, ciclo);
  const alEmpezar: readonly Guardado[] =
    deCadaRegistro.get(RAX) === RAX ? [{ casilla: RAX, registros: [RAX], valor: '0', seVe: true }] : [];
  const lasPedidas = [...new Set(pedidas.map(({ casilla }) => casilla))].map((casilla): Guardado => {
    const suyas = pedidas.filter((una) => una.casilla === casilla);
    const [valor = '··'] = suyas.flatMap(({ viaje: { cual, lista, falla } }) =>
      falla || ciclo < lista ? [] : [String(salen.get(cual))],
    );
    const registros = [...new Set(suyas.map(({ registro }) => registro))];
    return {
      casilla,
      registros,
      valor,
      seVe: registros.some((registro) => deCadaRegistro.get(registro) === casilla),
    };
  });
  return [...alEmpezar, ...lasPedidas].map((uno) => papelDeCasilla(momento, uno));
}

export function montaje(estado: Estado): Montaje {
  const { ciclo, conNombres } = estado;
  const { programa, corridas, salen } = ejecutado(estado);
  const sencillo: Momento = { ...SITIOS[0], programa, corrida: corridas[0], ciclo };
  const zen: Momento = { ...SITIOS[1], programa, corrida: corridas[1], ciclo };
  const cuentan = new Set(zen.corrida.viajes.flatMap(({ cual, acaba }) => (acaba === null ? [] : [cual])));
  const hanAcabado = corridas.every(({ final }) => ciclo >= final);
  const noCuentan = programa.instrucciones.flatMap((_, cual) =>
    hanAcabado && !cuentan.has(cual) ? [cual] : [],
  );
  return {
    metros: 0.01,
    pose: { mira: [-0.3, 0, 4.2], distancia: 66, grados: 0, altura: 60 },
    solidos: [
      ...delPrograma(programa, new Set(noCuentan)),
      ...MURETE,
      ...registros([sencillo, zen]),
      ...contadores([sencillo, zen]),
      ...delSencillo(sencillo),
      ...deZen4(zen),
      ...(conNombres ? papelesDeCasillas(zen, salen) : []),
      ...lasDeAlLado(zen),
      ...decodificadores(sencillo, 's-decodificador'),
      ...alus(sencillo, 's-alu'),
      ...decodificadores(zen, 'z-decodificadores'),
      ...alus(zen, 'z-alus'),
      ...fichas(sencillo),
      ...fichas(zen),
    ],
  };
}
