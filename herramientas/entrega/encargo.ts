/**
 * Qué pruebas pide lo que cambia una rama, y qué se queda sin mirar.
 *
 * Hay pruebas que pasan por todas las láminas, o por todos los simuladores, de uno en uno. De esas se piden solo los que
 * pueden notar el cambio, que son todos cuando cambia algo que usan todos. Las demás van enteras.
 */
import { alcanceDe } from './alcance.ts';
import type { Archivo, Uso } from './alcance.ts';

/** Unas pruebas que se pasan de una vez. */
export interface Tanda {
  readonly que: string;
  readonly pruebas: readonly string[];
  /** De todo por lo que pasan esas pruebas, lo que se mira. Sin nada, van enteras. */
  readonly cosas: readonly string[];
  /** Entre cuántas se cuenta lo que tarda. */
  readonly todas: number;
  /** De `cosas`, las que cambian: de cada una tiene que pasar alguna prueba. */
  readonly cambian: readonly string[];
  readonly familia: Familia | null;
  readonly conMilCasos: boolean;
}

export interface SinMirar {
  readonly que: string;
  readonly porque: string;
}

export interface Encargo {
  readonly tandas: readonly Tanda[];
  /** Las láminas que cambian y no tienen nada por lo que pueda pasar una prueba. */
  readonly sinNada: readonly string[];
  readonly sinMirar: readonly SinMirar[];
  /** Lo que cambia y solo miran esas pruebas: si se las saltan todas, no lo ha mirado nadie. */
  readonly soloPor: ReadonlyMap<string, readonly string[]>;
  /** Si algo de lo que cambia lo mira alguna prueba, o la comprobación del contenido. */
  readonly seMiraAlgo: boolean;
}

export interface Familia {
  readonly que: string;
  /** Las pruebas que pasan por todos. Cada uno lleva su nombre en el título. */
  readonly esSuya: (archivo: Archivo) => boolean;
  /** De qué archivos sale cada uno. Entre paréntesis, su nombre. */
  readonly cosa: RegExp;
  /** Los archivos sin los que no hay nada que probar, si no son esos mismos. */
  readonly basta?: RegExp;
  /** Cómo empieza el nombre de cualquiera. El título que no lleva ninguno no es de nadie, y se pasa siempre. */
  readonly nombre: string;
  /** Cómo se le dicen a Vitest: por el título, o por la variable a la que preguntan los simuladores. */
  readonly porVariable: boolean;
}

const LAMINAS: Familia = {
  que: 'las láminas',
  esSuya: ({ ruta, recorre }) =>
    ruta.startsWith('pruebas/laminas/') && recorre.some((patron) => patron.startsWith('contenido/laminas/')),
  cosa: /^contenido\/laminas\/([^/]+)\/.+\.tsx?$/u,
  basta: /^contenido\/laminas\/([^/]+)\/(?:montaje|relatos)\.ts$/u,
  nombre: 'lam-',
  porVariable: false,
};
const MOTORES: Familia = {
  que: 'los motores de los simuladores',
  esSuya: ({ ruta }) => ruta === 'pruebas/laboratorio/mesas.propiedades.ts',
  cosa: /^src\/domain\/(?:instrumentos|laboratorios)\/(.+)\/(?:instrumento|mesa)\.ts$/u,
  nombre: '(?:ins-|lab\\d)',
  porVariable: true,
};
const FAMILIAS: readonly Familia[] = [
  LAMINAS,
  MOTORES,
  {
    que: 'los dibujos de los simuladores',
    esSuya: ({ ruta }) =>
      /^pruebas\/laboratorio\/(?:vistas-\d+\.prueba\.ts|pintar\.prueba\.tsx)$/u.test(ruta),
    cosa: /^src\/ui\/(?:instrumentos|laboratorios|laboratorio\/_muestra)\/(.+)\/Vista\.tsx$/u,
    nombre: MOTORES.nombre,
    porVariable: true,
  },
  {
    que: 'los programas paso a paso',
    esSuya: ({ ruta }) => ruta === 'src/ui/evidencia/ejecucion/libro.prueba.ts',
    cosa: /^ejemplos\/([^_].*)\/ejecucion\.json$/u,
    nombre: '[\\w-]+/[\\w-]+',
    porVariable: false,
  },
  {
    que: 'las demás figuras',
    esSuya: ({ ruta }) =>
      ruta === 'src/ui/anatomia/disecciones.prueba.ts' ||
      ruta === 'pruebas/editorial/tablas.prueba.ts' ||
      ruta === 'pruebas/contenido/formulas.prueba.ts',
    cosa: /^contenido\/(?:disecciones|tablas|ecuaciones)\/([^/]+)\.ts$/u,
    nombre: '(?:dis|tab|ec)-',
    porVariable: false,
  },
];

const ES_PRUEBA = /\.(?:prueba|propiedades)\.tsx?$/u;
/** Necesitan el libro construido, y Vitest las aparta. */
const CON_EL_LIBRO = 'pruebas/construccion/';
const MOTOR = /^src\/domain\/(?:instrumentos\/[^/]+|laboratorios\/[^/]+\/[^/]+)\//u;
/**
 * Las páginas, las figuras y los programas los mira enteros la comprobación del contenido. Los documentos, la de la prosa y
 * una prueba que nombra su carpeta y abre todos sus enlaces.
 */
const LO_MIRA_OTRA = /^(?:contenido|docs|ejemplos|rayosx)\//u;

/** Esto lo leen algunas pruebas, pero solo por cómo se llama lo que hay dentro. */
const LO_LANZA_GITHUB = '.github/';
const SE_VE_EN_CHROME = /\.css$|\.navegador\.ts$/u;

/** Por qué no se ha podido mirar un archivo. */
function porque(ruta: string, sigue: boolean): string {
  if (!sigue)
    return ES_PRUEBA.test(ruta) ? 'es una prueba, y se ha quitado' : 'se ha quitado, y ya no lo usa nadie';
  if (ruta.startsWith(LO_LANZA_GITHUB)) return 'solo se sabe si va bien lanzándolo en GitHub';
  if (ruta.endsWith('.astro')) return 'se ve al construir el libro';
  return 'no llega a él ninguna prueba';
}

export function encargar(
  cambian: readonly string[],
  archivos: readonly Archivo[],
  sigue: (ruta: string) => boolean,
): Encargo {
  const alcance = alcanceDe(archivos);
  const rutas = archivos.map(({ ruta }) => ruta);
  const esCosa = (ruta: string): boolean => FAMILIAS.some(({ cosa }) => cosa.test(ruta));
  /** Los que notan el cambio por sí mismos, y no porque pasen por todas las láminas o por todos los simuladores. */
  const loNotan = new Set(alcance(cambian, (usado, uso) => uso === 'importa' || !esCosa(usado)));
  const motores = new Set(cambian.flatMap((ruta) => MOTOR.exec(ruta)?.[0] ?? []));
  const conMilCasos = (ruta: string): boolean =>
    [...motores].some((carpeta) => ruta.startsWith(carpeta)) ||
    (ruta.endsWith('.propiedades.ts') && cambian.includes(ruta));
  const nombresEn = (algunas: Iterable<string>, cual: RegExp): ReadonlySet<string> =>
    new Set([...algunas].flatMap((ruta) => cual.exec(ruta)?.[1] ?? []));

  const deLasFamilias = FAMILIAS.flatMap((familia): readonly Tanda[] => {
    const { que, esSuya, cosa, basta = cosa } = familia;
    const suyas = archivos.filter(esSuya).map(({ ruta }) => ruta);
    const todas = [...nombresEn(rutas, basta)].toSorted();
    const tocadas = nombresEn(loNotan, cosa);
    const conMas = familia === MOTORES ? nombresEn(rutas.filter(conMilCasos), cosa) : new Set<string>();
    const tanda = (titulo: string, pruebas: readonly string[], cosas: readonly string[]): Tanda => ({
      que: titulo,
      pruebas,
      cosas,
      todas: todas.length,
      cambian: cosas.filter((una) => tocadas.has(una)),
      familia,
      conMilCasos: false,
    });
    const cambiadas = todas.filter((una) => tocadas.has(una));
    return [
      tanda(
        `${que}, todas`,
        suyas.filter((ruta) => loNotan.has(ruta)),
        todas,
      ),
      tanda(
        que,
        suyas.filter((ruta) => !loNotan.has(ruta)),
        cambiadas.filter((una) => !conMas.has(una)),
      ),
      {
        ...tanda(
          `${que}, con mil casos`,
          suyas,
          cambiadas.filter((una) => conMas.has(una)),
        ),
        conMilCasos: true,
      },
    ];
  });

  const deFamilia = new Set(
    FAMILIAS.flatMap(({ esSuya }) => archivos.filter(esSuya).map(({ ruta }) => ruta)),
  );
  const enteras = [...new Set(alcance(cambian))]
    .filter(
      (ruta) => ES_PRUEBA.test(ruta) && !ruta.startsWith(CON_EL_LIBRO) && !deFamilia.has(ruta) && sigue(ruta),
    )
    .toSorted();
  const deUnaVez = (que: string, mil: boolean): Tanda => ({
    que,
    pruebas: enteras.filter((ruta) => conMilCasos(ruta) === mil),
    cosas: [],
    todas: 0,
    cambian: [],
    familia: null,
    conMilCasos: mil,
  });

  const montadas = nombresEn(rutas, LAMINAS.basta ?? LAMINAS.cosa);
  const sinNada = [...nombresEn(cambian.filter(sigue), LAMINAS.cosa)].filter((una) => !montadas.has(una));
  /** Que recorra o lea su carpeta no dice nada de algo que ya no está en ella. */
  const loMira = (usado: string, uso: Uso): boolean =>
    uso === 'importa' || (uso !== 'nombra' && sigue(usado));
  const pruebasDe = (ruta: string): readonly string[] =>
    ruta.startsWith(LO_LANZA_GITHUB)
      ? []
      : [...alcance([ruta], loMira)].filter(
          (quien) => ES_PRUEBA.test(quien) && !quien.startsWith(CON_EL_LIBRO) && sigue(quien),
        );
  const soloPor = new Map(
    cambian.filter((ruta) => !LO_MIRA_OTRA.test(ruta)).map((ruta) => [ruta, pruebasDe(ruta)] as const),
  );
  const nadie = [...soloPor].flatMap(([ruta, suyas]) => (suyas.length === 0 ? ruta : []));
  const enChrome = cambian.filter((ruta) => SE_VE_EN_CHROME.test(ruta) && sigue(ruta));
  return {
    tandas: [
      ...deLasFamilias.filter(({ cosas }) => cosas.length > 0),
      deUnaVez('las pruebas de esos motores, con mil casos', true),
      deUnaVez('las demás pruebas a las que llega el cambio', false),
    ].filter(({ pruebas }) => pruebas.length > 0),
    sinNada,
    sinMirar: [
      ...enChrome.map((que) => ({ que, porque: 'se ve en Chrome, con medir.yml' })),
      ...nadie
        .filter((que) => !enChrome.includes(que))
        .map((que) => ({ que, porque: porque(que, sigue(que)) })),
    ],
    soloPor,
    seMiraAlgo: nadie.length < cambian.length,
  };
}

/** Las que más tardan, con los segundos que les lleva pasar por todo en la CI del 30 de diciembre de 2026. */
const TARDAN: Readonly<Record<string, number>> = {
  'pruebas/laboratorio/pintar.prueba.tsx': 720,
  'pruebas/laboratorio/mesas.propiedades.ts': 470,
  'pruebas/laminas/nombre-a-la-vista.prueba.ts': 420,
  'pruebas/laminas/en-su-sitio.prueba.ts': 335,
  'pruebas/arquitectura/reglas.prueba.ts': 215,
  'pruebas/laminas/se-lee.prueba.ts': 185,
  'pruebas/laboratorio/vistas-1.prueba.ts': 155,
  'pruebas/laboratorio/vistas-2.prueba.ts': 155,
  'pruebas/laboratorio/vistas-4.prueba.ts': 150,
  'pruebas/laminas/planos.prueba.ts': 130,
  'herramientas/calidad/dibujos-afectados.prueba.ts': 95,
  'pruebas/laboratorio/vistas-3.prueba.ts': 80,
  'pruebas/laboratorio/vistas-5.prueba.ts': 70,
  'pruebas/laboratorio/vistas-6.prueba.ts': 70,
};
const LAS_DEMAS = 0.7;
/** Lo que se alarga una prueba con mil casos en vez de cien. */
const CON_MIL_CASOS = 12;

const segundosDe = ({ pruebas, cosas, todas, conMilCasos }: Tanda): readonly number[] =>
  pruebas.map(
    (una) =>
      (TARDAN[una] ?? LAS_DEMAS) *
      (cosas.length === 0 ? 1 : cosas.length / todas) *
      (conMilCasos ? CON_MIL_CASOS : 1),
  );

/** Lo que se le deja tardar a una máquina de GitHub, que pasa a la vez cuatro archivos de pruebas. */
const TOPE = 150;
const A_LA_VEZ = 4;
/** GitHub nos deja unas veinte máquinas a la vez, para todos. */
export const MAS_MAQUINAS = 6;

/** En cuántas máquinas se reparten para acabar en unos minutos. Un archivo solo se puede partir si pasa por varias cosas. */
export function cuantasMaquinas(tandas: readonly Tanda[]): number {
  const total = tandas.flatMap(segundosDe).reduce((suma, uno) => suma + uno, 0);
  const masLarga = Math.max(0, ...tandas.filter(({ cosas }) => cosas.length > 0).flatMap(segundosDe));
  return Math.min(
    MAS_MAQUINAS,
    Math.max(1, Math.ceil(total / (TOPE * A_LA_VEZ)), Math.ceil(masLarga / TOPE)),
  );
}

/**
 * Lo que le toca a una máquina. De lo que va de uno en uno, siempre los mismos, estén en la tanda que estén: así la que pasa
 * uno sabe si de él no ha pasado ninguna prueba.
 */
export function parteDe(tandas: readonly Tanda[], parte: number, de: number): readonly Tanda[] {
  const todas = [...new Set(tandas.flatMap(({ cosas }) => cosas))].toSorted();
  const orden = new Map(todas.map((una, lugar) => [una, lugar]));
  const leToca = (lugar: number): boolean => lugar % de === parte - 1;
  return tandas
    .map((una) => {
      if (una.familia === null) return { ...una, pruebas: una.pruebas.filter((_, lugar) => leToca(lugar)) };
      const suyas = (cosas: readonly string[]) => cosas.filter((cosa) => leToca(orden.get(cosa) ?? 0));
      return { ...una, cosas: suyas(una.cosas), cambian: suyas(una.cambian) };
    })
    .filter(({ familia, pruebas, cosas }) => pruebas.length > 0 && (familia === null || cosas.length > 0));
}

/** Lo que se le pide a Vitest con `-t`: los títulos que nombran una de esas cosas y, si toca, los que no nombran ninguna. */
export function titulosDe(cosas: readonly string[], nombre: string, conLosDeNadie: boolean): string {
  const suyos = `(?:^|[^\\w-])(?:${cosas.join('|')})(?![\\w-])`;
  return conLosDeNadie ? `${suyos}|^(?!.*(?:^|[^\\w-])${nombre})` : suyos;
}
