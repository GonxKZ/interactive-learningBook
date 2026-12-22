/**
 * Un árbol LSM: lo nuevo se junta en memoria, se vuelca ordenado en un archivo que ya no cambia, y los
 * archivos se van fundiendo para que no haya que mirar en tantos.
 *
 * Con la política «niveles», a partir del nivel 1 las tablas de un nivel no se pisan y cada nivel es
 * `razon` veces mayor que el anterior. Con «tamanos», un nivel junta `razon` tablas de un tamaño parecido y
 * las funde en una sola del nivel siguiente.
 */
import { buscarCelda, conCelda, lugarDe } from './comun.ts';
import type { Escritura, Medidas, Regla } from './comun.ts';
import { filtroRecordado, puedeEstar } from './bloom.ts';

/** Un archivo ordenado que no cambia nunca. Las lápidas son escrituras que borran. */
export interface Tabla {
  readonly id: number;
  readonly celdas: readonly Escritura[];
}

export type Politica = 'niveles' | 'tamanos';

export interface FormaDeLsm {
  readonly politica: Politica;
  /** Escrituras que caben en la memtable. */
  readonly enMemoria: number;
  /** Cuántas tablas junta el nivel 0 antes de fundirse, si va por niveles. */
  readonly enNivelCero: number;
  /** Cuántas veces mayor es cada nivel, o cuántas tablas parecidas se juntan antes de fundirlas. */
  readonly razon: number;
  /** Escrituras que caben en una tabla cuando va por niveles. */
  readonly porTabla: number;
  /** Escrituras que caben en una página. */
  readonly porPagina: number;
  /** Bits de filtro por clave; 0, sin filtros. */
  readonly bitsPorClave: number;
}

export interface Lsm {
  readonly clase: 'lsm';
  /** En el disco: los archivos, el manifiesto que dice cuáles valen y el registro de la memtable. */
  readonly archivos: Readonly<Record<number, Tabla>>;
  /** Por niveles, los identificadores de sus tablas. En el nivel 0 y por tamaños, la más nueva va primero. */
  readonly manifiesto: readonly (readonly number[])[];
  readonly registro: readonly Escritura[];
  /** En memoria. */
  readonly memtable: readonly Escritura[];
  readonly ultimaTabla: number;
}

export const lsmVacio = (): Lsm => ({
  clase: 'lsm',
  archivos: {},
  manifiesto: [],
  registro: [],
  memtable: [],
  ultimaTabla: 0,
});

/** Apunta una escritura en el registro, si toca, y la pone en la memtable. */
export const meterEnMemtable = (lsm: Lsm, escritura: Escritura, apuntar: boolean): Lsm => ({
  ...lsm,
  registro: apuntar ? [...lsm.registro, escritura] : lsm.registro,
  memtable: conCelda(lsm.memtable, escritura),
});

export const tablasDe = ({ archivos, manifiesto }: Lsm, nivel: number): readonly Tabla[] =>
  (manifiesto[nivel] ?? []).flatMap((id) => archivos[id] ?? []);

export const paginasDeTabla = ({ celdas }: Tabla, { porPagina }: FormaDeLsm): number =>
  Math.ceil(celdas.length / porPagina);

export const bytesDeTabla = (tabla: Tabla, forma: FormaDeLsm, { pagina }: Medidas): number =>
  paginasDeTabla(tabla, forma) * pagina;

const primera = ({ celdas }: Rango): number => celdas[0]?.clave ?? 0;
const ultima = ({ celdas }: Rango): number => celdas.at(-1)?.clave ?? 0;
export const rangoDe = (tabla: Tabla): readonly [number, number] => [primera(tabla), ultima(tabla)];

/** Lo que hace falta saber de una tabla para ver si pisa a otra: su primera clave y la última. */
type Rango = Pick<Tabla, 'celdas'>;

/**
 * Todo el tramo que van a ocupar unas tablas cuando estén fundidas, de la menor de sus claves a la mayor. Una
 * tabla de abajo que quepa en el hueco entre dos de ellas también se pisa, porque la nueva pasa por encima.
 */
const tramoQueOcupan = (tablas: readonly Tabla[]): Rango => {
  const enOrden = tablas.flatMap(({ celdas }) => celdas).toSorted((una, otra) => una.clave - otra.clave);
  return { celdas: [...enOrden.slice(0, 1), ...enOrden.slice(-1)] };
};

export const sePisan = (una: Rango, otra: Rango): boolean =>
  primera(una) <= ultima(otra) && primera(otra) <= ultima(una);

/** Por qué se mira o no se mira una tabla al buscar una clave o un tramo. */
export type Mirada =
  'fuera-de-rango' | 'el-filtro-dice-que-no' | 'no-estaba' | 'encontrada' | 'recorrida' | 'nada-en-el-tramo';

/** Qué pasa al buscar una clave en una tabla. Solo se lee una página si no la descartan ni el rango ni el filtro. */
export function mirarEn(
  tabla: Tabla,
  clave: number,
  { bitsPorClave }: FormaDeLsm,
): { readonly mirada: Mirada; readonly celda: Escritura | null } {
  if (clave < primera(tabla) || clave > ultima(tabla)) return { mirada: 'fuera-de-rango', celda: null };
  if (bitsPorClave > 0 && !puedeEstar(filtroRecordado(tabla.celdas, bitsPorClave), clave)) {
    return { mirada: 'el-filtro-dice-que-no', celda: null };
  }
  const celda = buscarCelda(tabla.celdas, clave);
  return celda === undefined ? { mirada: 'no-estaba', celda: null } : { mirada: 'encontrada', celda };
}

/**
 * Las escrituras de una tabla que caen en un tramo, y cuántas páginas hay que leer. Si la tabla empieza antes y
 * acaba después, hay que leer una aunque no haya ninguna: hasta verla no se sabe.
 */
export function tramoDe(
  { celdas }: Tabla,
  desde: number,
  hasta: number,
  { porPagina }: FormaDeLsm,
): { readonly celdas: readonly Escritura[]; readonly paginas: number } {
  const [empieza, tras] = [lugarDe(celdas, desde), lugarDe(celdas, hasta + 1)];
  if (empieza === tras) return { celdas: [], paginas: empieza > 0 && tras < celdas.length ? 1 : 0 };
  return {
    celdas: celdas.slice(empieza, tras),
    paginas: Math.floor((tras - 1) / porPagina) - Math.floor(empieza / porPagina) + 1,
  };
}

/** Todas las tablas que valen, de la más nueva a la más antigua. */
export const porAntiguedad = (lsm: Lsm): readonly Tabla[] =>
  lsm.manifiesto.flatMap((_, nivel) => tablasDe(lsm, nivel));

/**
 * Funde varias listas ordenadas en una. De cada clave queda la versión más nueva. Las lápidas se quitan solo
 * si debajo no queda nada que pudieran estar tapando.
 */
export function fundir(
  listas: readonly (readonly Escritura[])[],
  quitarLapidas: boolean,
): readonly Escritura[] {
  const masNueva = new Map<number, Escritura>();
  for (const escritura of listas.flat()) {
    const otra = masNueva.get(escritura.clave);
    if (otra === undefined || otra.version < escritura.version) masNueva.set(escritura.clave, escritura);
  }
  return [...masNueva.values()]
    .filter(({ borra }) => !(borra && quitarLapidas))
    .toSorted((una, otra) => una.clave - otra.clave);
}

/** Un trabajo de fondo: qué tablas entran, cuáles salen y en qué nivel quedan. */
export interface Plan {
  /** Una mudanza baja una tabla de nivel sin volver a escribirla, porque no pisa a ninguna. */
  readonly causa: 'volcado' | 'fusion' | 'mudanza';
  readonly desde: number;
  readonly hasta: number;
  /** Identificadores de las tablas que se funden. Un volcado no tiene. */
  readonly entran: readonly number[];
  readonly salen: readonly Tabla[];
  /** Cuántas versiones viejas se han quedado por el camino, y cuántas lápidas. */
  readonly tiradas: number;
  readonly lapidas: number;
}

const enTrozos = (celdas: readonly Escritura[], cuantas: number): readonly (readonly Escritura[])[] =>
  Array.from({ length: Math.ceil(celdas.length / cuantas) }, (_, trozo) =>
    celdas.slice(trozo * cuantas, (trozo + 1) * cuantas),
  );

const conNumero = (lsm: Lsm, listas: readonly (readonly Escritura[])[]): readonly Tabla[] =>
  listas.map((celdas, orden) => ({ id: lsm.ultimaTabla + orden + 1, celdas }));

/** La memtable, convertida en una tabla del nivel 0. */
export const planDeVolcado = (lsm: Lsm): Plan => ({
  causa: 'volcado',
  desde: 0,
  hasta: 0,
  entran: [],
  salen: conNumero(lsm, [lsm.memtable]),
  tiradas: 0,
  lapidas: 0,
});

/** La versión de la escritura que lleva más tiempo en una tabla. */
const masAntigua = ({ celdas }: Tabla): number => Math.min(...celdas.map(({ version }) => version));

/** Cuántas tablas caben en un nivel antes de que haya que bajar alguna. */
export const cabenEn = (nivel: number, { enNivelCero, razon }: FormaDeLsm): number =>
  nivel === 0 ? enNivelCero : enNivelCero * razon ** (nivel - 1);

/** La próxima fusión que hace falta, o `null` si todo está en su sitio. */
export function planDeFusion(lsm: Lsm, forma: FormaDeLsm, quitadas: readonly Regla[]): Plan | null {
  const { politica, razon, porTabla } = forma;
  for (let nivel = 0; nivel < lsm.manifiesto.length; nivel += 1) {
    const suyas = tablasDe(lsm, nivel);
    const tope = politica === 'tamanos' ? razon : cabenEn(nivel, forma);
    const sobran =
      politica === 'tamanos'
        ? suyas.length >= tope
        : suyas.length > tope || (nivel === 0 && suyas.length === tope);
    if (!sobran) continue;
    const hasta = nivel + 1;
    // Del nivel 0 bajan todas, porque se pisan entre sí. De los demás, la que guarda la escritura más antigua.
    const bajan =
      politica === 'tamanos' || nivel === 0
        ? suyas
        : suyas.toSorted((una, otra) => masAntigua(una) - masAntigua(otra) || una.id - otra.id).slice(0, 1);
    const deAbajo =
      politica === 'tamanos'
        ? []
        : tablasDe(lsm, hasta).filter((otra) => sePisan(tramoQueOcupan(bajan), otra));
    const entran = [...bajan, ...deAbajo];
    const [sola, ...otras] = entran;
    if (politica === 'niveles' && nivel > 0 && sola !== undefined && otras.length === 0) {
      const entra = [sola.id];
      return { causa: 'mudanza', desde: nivel, hasta, entran: entra, salen: [sola], tiradas: 0, lapidas: 0 };
    }
    const quedaDebajo =
      lsm.manifiesto.slice(hasta + 1).some((ids) => ids.length > 0) ||
      (politica === 'tamanos' && (lsm.manifiesto[hasta] ?? []).length > 0);
    const sinLapidas = !quedaDebajo || quitadas.includes('guardar-las-lapidas');
    const celdas = entran.map((tabla) => tabla.celdas);
    const conLapidas = fundir(celdas, false);
    const juntas = sinLapidas ? fundir(celdas, true) : conLapidas;
    const listas =
      politica === 'tamanos' ? (juntas.length === 0 ? [] : [juntas]) : enTrozos(juntas, porTabla);
    return {
      causa: 'fusion',
      desde: nivel,
      hasta,
      entran: entran.map(({ id }) => id),
      salen: conNumero(lsm, listas),
      tiradas: celdas.flat().length - conLapidas.length,
      lapidas: conLapidas.length - juntas.length,
    };
  }
  return null;
}

/** Escribe en el disco las tablas de un plan. Todavía no valen: el manifiesto no las nombra. */
export const escribirTablas = (lsm: Lsm, { salen }: Plan): Lsm => ({
  ...lsm,
  archivos: { ...lsm.archivos, ...Object.fromEntries(salen.map((tabla) => [tabla.id, tabla])) },
  ultimaTabla: Math.max(lsm.ultimaTabla, ...salen.map(({ id }) => id)),
});

const sinArchivos = (archivos: Lsm['archivos'], ids: readonly number[]): Lsm['archivos'] =>
  Object.fromEntries(Object.entries(archivos).filter(([id]) => !ids.includes(Number(id))));

/** Borra los archivos que han entrado en una fusión. En una mudanza sale la misma tabla que entra, y se queda. */
export const tirarTablas = (lsm: Lsm, { entran, salen }: Plan): Lsm => ({
  ...lsm,
  archivos: sinArchivos(
    lsm.archivos,
    entran.filter((id) => !salen.some((tabla) => tabla.id === id)),
  ),
});

/** El manifiesto pasa a nombrar las tablas nuevas y deja de nombrar las viejas, todo de una vez. */
export function estrenar(lsm: Lsm, plan: Plan, { politica }: FormaDeLsm): Lsm {
  const niveles = Array.from({ length: Math.max(lsm.manifiesto.length, plan.hasta + 1) }, (_, nivel) => {
    const quedan = (lsm.manifiesto[nivel] ?? []).filter((id) => !plan.entran.includes(id));
    if (nivel !== plan.hasta) return quedan;
    const nuevas = plan.salen.map(({ id }) => id);
    if (politica === 'tamanos' || nivel === 0) return [...nuevas, ...quedan];
    const primeraDe = (id: number): number => lsm.archivos[id]?.celdas[0]?.clave ?? 0;
    return [...quedan, ...nuevas].toSorted((una, otra) => primeraDe(una) - primeraDe(otra));
  });
  while (niveles.at(-1)?.length === 0) niveles.pop();
  const volcada = plan.causa === 'volcado';
  return {
    ...lsm,
    manifiesto: niveles,
    ...(volcada ? { memtable: [], registro: [] } : {}),
  };
}

/** Se va la luz: queda el disco. */
export const apagarLsm = (lsm: Lsm): Lsm => ({ ...lsm, memtable: [] });

/** Al volver, se borran los archivos que el manifiesto no nombra. */
export function sobrantes({ archivos, manifiesto }: Lsm): readonly number[] {
  const valen = new Set(manifiesto.flat());
  return Object.keys(archivos)
    .map(Number)
    .filter((id) => !valen.has(id));
}

export const sinSobrantes = (lsm: Lsm): Lsm => ({
  ...lsm,
  archivos: sinArchivos(lsm.archivos, sobrantes(lsm)),
});

/** Lo primero que encontraría una consulta, de lo más nuevo a lo más antiguo; puede ser una lápida. */
export function buscarEnLsm(lsm: Lsm, clave: number): Escritura | undefined {
  const nueva = buscarCelda(lsm.memtable, clave);
  if (nueva !== undefined) return nueva;
  for (const { celdas } of porAntiguedad(lsm)) {
    const suya = buscarCelda(celdas, clave);
    if (suya !== undefined) return suya;
  }
  return undefined;
}

/** Todo lo que encontraría una consulta de cada clave, de menor a mayor. */
export const contenidoDelLsm = (lsm: Lsm): readonly Escritura[] =>
  fundir([lsm.memtable, ...porAntiguedad(lsm).map(({ celdas }) => celdas)], true);
