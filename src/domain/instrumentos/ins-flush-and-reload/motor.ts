/**
 * Flush+Reload reducido a lo que importa: unas cuantas líneas de caché, alguien que lee una de ellas sin
 * decir cuál y alguien que solo tiene un reloj.
 *
 * Los tiempos de acierto y de fallo son los que se midieron en el capítulo. El ruido es simulado: sale de
 * un generador con semilla, y la ficha del instrumento lo dice.
 */
import type { IdPieza } from '#dominio/compartido/identificadores.ts';
import { haCambiado } from '#dominio/laboratorios/nucleo/motor.ts';
import type { Motor, PiezaViva, Transicion } from '#dominio/laboratorios/nucleo/motor.ts';

export interface Configuracion {
  /** Cuántas líneas se vigilan. */
  readonly lineas: number;
  /** La que lee la víctima en cada ronda. */
  readonly secreto: number;
  /** Lo que tarda una lectura que está en la caché, en ciclos del contador de tiempo. */
  readonly acierto: number;
  /** Lo que tarda una que no está. */
  readonly fallo: number;
  /** Cuánto puede apartarse una medida de esos tiempos, hacia arriba o hacia abajo. */
  readonly ruido: number;
  /** Por debajo de este tiempo, quien mide cree que la línea estaba en la caché. */
  readonly umbral: number;
  /** Líneas que lee otro programa mientras actúa la víctima, una lista por ronda. */
  readonly ajenas: readonly (readonly number[])[];
  /** Si las líneas se echan de la caché al empezar cada ronda. */
  readonly vaciar: boolean;
  readonly rondas: number;
  readonly semilla: number;
}

/** Lo que se sabe de una línea en la ronda en curso. */
export interface Medida {
  readonly ciclos: number;
  /** Si ya se había medido en esta ronda. Medirla la trae a la caché, y desde entonces sale rápida. */
  readonly repetida: boolean;
}

export type Fase = 'sin-preparar' | 'vacia' | 'leida';

export interface Estado extends Configuracion {
  readonly ronda: number;
  readonly fase: Fase;
  readonly enCache: readonly boolean[];
  /** La última medida de cada línea en esta ronda. */
  readonly medidas: readonly (Medida | null)[];
  /** En cuántas rondas ha salido rápida cada línea, contando solo la primera medida de la ronda. */
  readonly rapidas: readonly number[];
  readonly hechas: number;
  readonly azar: number;
}

export type Accion =
  | { readonly tipo: 'preparar' }
  | { readonly tipo: 'dejar-actuar' }
  | { readonly tipo: 'medir'; readonly linea: number };

export type Suceso =
  | {
      readonly tipo: 'preparar';
      readonly ronda: number;
      readonly vaciadas: boolean;
      readonly piezas: readonly IdPieza[];
    }
  | { readonly tipo: 'actua'; readonly piezas: readonly IdPieza[] }
  | {
      readonly tipo: 'medir';
      readonly linea: number;
      readonly medida: Medida;
      readonly rapida: boolean;
      readonly piezas: readonly IdPieza[];
    }
  | { readonly tipo: 'no-procede'; readonly motivo: string };

const iniciar = (configuracion: Configuracion): Estado => ({
  ...configuracion,
  ronda: 0,
  fase: 'sin-preparar',
  // El programa que se vigila ya ha usado sus líneas, así que al empezar están todas.
  enCache: Array.from({ length: configuracion.lineas }, () => true),
  medidas: Array.from({ length: configuracion.lineas }, () => null),
  rapidas: Array.from({ length: configuracion.lineas }, () => 0),
  hechas: 0,
  azar: configuracion.semilla,
});

/** Generador de Lehmer con los parámetros de Park y Miller. */
const siguienteAzar = (azar: number): number => (azar * 48271) % 2147483647;

const esRapida = ({ umbral }: Estado, { ciclos }: Medida): boolean => ciclos < umbral;

/** Las líneas que más veces han salido rápidas, si alguna lo ha hecho. */
export function candidatas({ rapidas }: Estado): readonly number[] {
  const mas = Math.max(0, ...rapidas);
  return mas === 0 ? [] : rapidas.flatMap((veces, linea) => (veces === mas ? [linea] : []));
}

const todasMedidas = ({ medidas }: Estado): boolean => medidas.every((medida) => medida !== null);

const noProcede = (estado: Estado, motivo: string): Transicion<Estado, Suceso> => ({
  estado,
  sucesos: [{ tipo: 'no-procede', motivo }],
});

const cambiadas = (antes: Estado, ahora: Estado): readonly IdPieza[] =>
  piezasDe(ahora).filter((id) => haCambiado(examinar(antes, id), examinar(ahora, id)));

function preparar(estado: Estado): Transicion<Estado, Suceso> {
  if (estado.ronda === estado.rondas)
    return noProcede(estado, 'Ya se han hecho todas las rondas de esta escena.');
  const siguiente: Estado = {
    ...estado,
    ronda: estado.ronda + 1,
    fase: 'vacia',
    enCache: estado.enCache.map((esta) => esta && !estado.vaciar),
    medidas: estado.medidas.map(() => null),
  };
  return {
    estado: siguiente,
    sucesos: [
      {
        tipo: 'preparar',
        ronda: siguiente.ronda,
        vaciadas: estado.vaciar,
        piezas: cambiadas(estado, siguiente),
      },
    ],
  };
}

function dejarActuar(estado: Estado): Transicion<Estado, Suceso> {
  if (estado.fase === 'sin-preparar') return noProcede(estado, 'Antes hay que empezar una ronda.');
  if (estado.fase === 'leida') return noProcede(estado, 'La víctima ya ha hecho su lectura en esta ronda.');
  const leidas = [estado.secreto, ...(estado.ajenas[estado.ronda - 1] ?? [])];
  const siguiente: Estado = {
    ...estado,
    fase: 'leida',
    enCache: estado.enCache.map((esta, linea) => esta || leidas.includes(linea)),
  };
  return { estado: siguiente, sucesos: [{ tipo: 'actua', piezas: cambiadas(estado, siguiente) }] };
}

function medir(estado: Estado, linea: number): Transicion<Estado, Suceso> {
  const estaba = estado.enCache[linea];
  if (estaba === undefined) return noProcede(estado, 'Esa línea no es de las que se vigilan.');
  const azar = siguienteAzar(estado.azar);
  const desvio = Math.round((azar / 2147483647) * 2 * estado.ruido) - estado.ruido;
  const repetida = estado.medidas[linea] !== null;
  const medida: Medida = { ciclos: (estaba ? estado.acierto : estado.fallo) + desvio, repetida };
  const rapida = esRapida(estado, medida);
  const cuenta = rapida && !repetida && estado.fase === 'leida';
  const siguiente: Estado = {
    ...estado,
    // Para cronometrar una lectura hay que hacerla, y eso trae la línea.
    enCache: estado.enCache.map((esta, cual) => esta || cual === linea),
    medidas: estado.medidas.map((antes, cual) => (cual === linea ? medida : antes)),
    rapidas: estado.rapidas.map((veces, cual) => (cual === linea && cuenta ? veces + 1 : veces)),
    hechas: estado.hechas + 1,
    azar,
  };
  return {
    estado: siguiente,
    sucesos: [{ tipo: 'medir', linea, medida, rapida, piezas: cambiadas(estado, siguiente) }],
  };
}

function reducir(estado: Estado, accion: Accion): Transicion<Estado, Suceso> {
  switch (accion.tipo) {
    case 'preparar':
      return preparar(estado);
    case 'dejar-actuar':
      return dejarActuar(estado);
    case 'medir':
      return medir(estado, accion.linea);
  }
}

function siguiente(estado: Estado): Accion | null {
  if (estado.fase === 'vacia') return { tipo: 'dejar-actuar' };
  if (estado.fase === 'leida' && !todasMedidas(estado))
    return { tipo: 'medir', linea: estado.medidas.indexOf(null) };
  return estado.ronda < estado.rondas ? { tipo: 'preparar' } : null;
}

function describir(accion: Accion, estado: Estado): string {
  switch (accion.tipo) {
    case 'preparar':
      return estado.vaciar ? 'Echa todas las líneas de la caché' : 'Empieza una ronda sin vaciar nada';
    case 'dejar-actuar':
      return 'Deja que la víctima haga su lectura';
    case 'medir':
      return `Cronometra la línea ${accion.linea}`;
  }
}

function narrarMedida({ linea, medida, rapida }: Suceso & { tipo: 'medir' }): string {
  const { ciclos, repetida } = medida;
  if (repetida)
    return `La línea ${linea} tarda ${ciclos} ciclos. No dice nada nuevo, porque la medida anterior ya la había traído a la caché.`;
  return rapida
    ? `La línea ${linea} tarda ${ciclos} ciclos. Estaba en la caché, así que alguien la ha leído.`
    : `La línea ${linea} tarda ${ciclos} ciclos. Ha habido que traerla de la memoria.`;
}

const nombradas = (lineas: readonly number[]): string =>
  lineas.length < 2
    ? `la ${lineas[0] ?? 0}`
    : `${lineas
        .slice(0, -1)
        .map((linea) => `la ${linea}`)
        .join(', ')} y la ${lineas.at(-1) ?? 0}`;

const deLinea = (linea: number): IdPieza => `linea/${linea}`;

function examinarLinea(estado: Estado, linea: number): PiezaViva | null {
  const medida = estado.medidas[linea];
  const veces = estado.rapidas[linea];
  if (medida === undefined || veces === undefined) return null;
  return {
    id: deLinea(linea),
    padre: 'cache',
    nombre: `Línea ${linea}`,
    valor: medida === null ? 'sin medir' : `${medida.ciclos} ciclos`,
    explicacion:
      medida === null
        ? 'No se sabe si está en la caché. Para averiguarlo hay que leerla con un reloj delante.'
        : medida.repetida
          ? 'La has medido más de una vez en esta ronda. Desde la primera está en la caché, la leyera o no la víctima.'
          : esRapida(estado, medida)
            ? 'Ha tardado poco, así que estaba en la caché antes de medirla.'
            : 'Ha tardado mucho. No estaba, y ahora sí, porque medirla la ha traído.',
    cifras: [
      {
        nombre: 'Rondas en las que ha salido rápida',
        valor: `${veces} de ${estado.ronda}`,
        categoria: 'ilustracion',
      },
    ],
    partes: [],
    relaciones: [],
  };
}

const COMO_VA: Readonly<Record<Fase, string>> = {
  'sin-preparar': 'Todavía no ha empezado ninguna ronda.',
  vacia: 'Está a punto de leer una de las líneas.',
  leida: 'Ha leído una línea en esta ronda. No ha devuelto nada ni ha escrito nada.',
};

const PIEZAS = ['victima', 'cache', 'reloj', 'deduccion'] as const;

function examinarGrupo(estado: Estado, id: IdPieza): PiezaViva | null {
  const comun = { id, padre: null, partes: [], relaciones: [] };
  switch (id) {
    case 'victima':
      return {
        ...comun,
        nombre: 'La víctima',
        valor: estado.fase === 'leida' ? 'ha leído una' : 'en espera',
        explicacion: COMO_VA[estado.fase],
        relaciones: [{ tipo: 'alimenta', hacia: 'cache', explicacion: 'Lo que lee se queda en la caché.' }],
      };
    case 'cache':
      return {
        ...comun,
        nombre: 'Las líneas vigiladas',
        valor: `${estado.lineas} líneas`,
        explicacion:
          'Son de quien mide y de la víctima a la vez. El programa no puede preguntar cuáles están en la caché.',
        partes: estado.medidas.map((_, linea) => deLinea(linea)),
      };
    case 'reloj':
      return {
        ...comun,
        nombre: 'El reloj',
        valor: `${estado.hechas} medidas`,
        explicacion: `Una lectura que está en la caché tarda unos ${estado.acierto} ciclos, y una que no, unos ${estado.fallo}. Por debajo de ${estado.umbral} se da por rápida.`,
        relaciones: estado.medidas.flatMap((medida, linea) =>
          medida === null
            ? []
            : [
                {
                  tipo: 'describe',
                  hacia: deLinea(linea),
                  explicacion: 'Su tiempo es lo único que se ve de ella.',
                },
              ],
        ),
      };
    case 'deduccion': {
      const cuales = candidatas(estado);
      return {
        ...comun,
        nombre: 'Lo que se puede deducir',
        valor: cuales.length === 0 ? 'nada todavía' : nombradas(cuales),
        explicacion:
          cuales.length === 0
            ? 'Ninguna línea ha salido rápida después de que actuara la víctima.'
            : cuales.length === 1
              ? 'Es la línea que más veces ha salido rápida.'
              : 'Han salido rápidas las mismas veces, y con estas medidas no se pueden distinguir.',
        relaciones: cuales.map((linea) => ({
          tipo: 'describe',
          hacia: deLinea(linea),
          explicacion: 'Podría ser la que lee la víctima.',
        })),
      };
    }
    default:
      return null;
  }
}

function examinar(estado: Estado, id: IdPieza): PiezaViva | null {
  const [grupo = '', cual] = id.split('/');
  if (cual === undefined) return examinarGrupo(estado, id);
  return grupo === 'linea' && /^\d+$/.test(cual) ? examinarLinea(estado, Number(cual)) : null;
}

const piezasDe = (estado: Estado): readonly IdPieza[] => [
  ...PIEZAS,
  ...estado.medidas.map((_, linea) => deLinea(linea)),
];

export const motor: Motor<Configuracion, Estado, Accion, Suceso> = {
  id: 'ins-flush-and-reload',
  iniciar,
  reducir,
  siguiente,
  describir,
  narrar: (suceso) => {
    switch (suceso.tipo) {
      case 'preparar':
        return {
          texto: suceso.vaciadas
            ? `Ronda ${suceso.ronda}. Las líneas salen de la caché, todas.`
            : `Ronda ${suceso.ronda}. Nadie ha vaciado nada, y las líneas siguen como estaban.`,
          piezas: suceso.piezas,
        };
      case 'actua':
        return { texto: 'La víctima lee una de las líneas. No dice cuál.', piezas: suceso.piezas };
      case 'medir':
        return { texto: narrarMedida(suceso), piezas: suceso.piezas };
      case 'no-procede':
        return { texto: suceso.motivo };
    }
  },
  piezas: () => PIEZAS,
  examinar,
  invariantes: [
    {
      nombre: 'después de medir una línea, esa línea está en la caché',
      seCumple: ({ medidas, enCache }) =>
        medidas.every((medida, linea) => medida === null || enCache[linea] === true),
    },
    {
      nombre: 'después de que la víctima lea, su línea está en la caché',
      seCumple: ({ fase, enCache, secreto }) => fase !== 'leida' || enCache[secreto] === true,
    },
  ],
};
