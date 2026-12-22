/**
 * Lo que cuestan los dos motores de `lab11/almacenamiento` con muchos más datos de los que caben en el dibujo.
 * Se usan las mismas funciones que la mesa, sin pasar por sus estados.
 *
 * Las fórmulas son de Comer (1979, p. 133, que cita a Yao), O'Neil y otros (1996, teorema 3.1) y Luo y Carey,
 * «LSM-based Storage Techniques: A Survey» (arXiv:1812.07527, tabla 1).
 */
import {
  RAIZ,
  arbolVacio,
  cambiar,
  hijoPara,
  hojasDe,
  paginaDe,
} from '#dominio/laboratorios/lab11/almacenamiento/arbol.ts';
import { filtroDe, puedeEstar } from '#dominio/laboratorios/lab11/almacenamiento/bloom.ts';
import { hacerPlan } from '#dominio/laboratorios/lab11/almacenamiento/estado.ts';
import {
  lsmVacio,
  meterEnMemtable,
  mirarEn,
  planDeFusion,
  planDeVolcado,
  porAntiguedad,
  tablasDe,
} from '#dominio/laboratorios/lab11/almacenamiento/lsm.ts';
import type { FormaDeLsm, Lsm, Politica } from '#dominio/laboratorios/lab11/almacenamiento/lsm.ts';
import { SEMILLA, crearSorteo } from './modelo.ts';

/** Lo que se le pide a RocksDB y al modelo: escrituras, claves distintas entre las que caen y razones. */
export const ESCRITURAS = 40_960;
export const REPETIDAS = 16_000;
export const POR_MEMTABLE = 128;
export const COMPARADAS = [4, 10] as const;

/** Las claves del 1 al `cuantas`, barajadas. */
export function barajadas(cuantas: number, semilla: number): readonly number[] {
  const sorteo = crearSorteo(semilla);
  const claves = Array.from({ length: cuantas }, (_, orden) => orden + 1);
  for (let ultima = cuantas - 1; ultima > 0; ultima -= 1) {
    const otra = sorteo(0, ultima);
    [claves[ultima], claves[otra]] = [claves[otra] ?? 0, claves[ultima] ?? 0];
  }
  return claves;
}

export const alAzar = (cuantas: number, maxima: number, semilla: number): readonly number[] => {
  const sorteo = crearSorteo(semilla);
  return Array.from({ length: cuantas }, () => sorteo(1, maxima));
};

/* ── Árbol: cuánto se llenan las hojas ─────────────────────────────────────────────────────────────── */

/** Qué parte de las hojas queda ocupada después de meter unas claves, en ese orden. */
export function ocupacion(claves: readonly number[], porHoja: number): number {
  const capacidades = { porHoja, porRama: 64 };
  let arbol = arbolVacio();
  claves.forEach((clave, orden) => {
    const camino = [RAIZ];
    for (let pagina = paginaDe(arbol, RAIZ); pagina?.tipo === 'rama';) {
      const hijo = hijoPara(pagina, clave);
      camino.push(hijo);
      pagina = paginaDe(arbol, hijo);
    }
    const cambio = cambiar(arbol, camino, { clave, version: orden + 1, borra: false }, capacidades, []);
    // Aquí no se apunta nada: solo interesa la forma del árbol.
    if (cambio !== null) arbol = { ...cambio.arbol, porEscribir: [] };
  });
  const hojas = hojasDe(arbol);
  return hojas.reduce((suma, { hoja }) => suma + hoja.celdas.length, 0) / (hojas.length * porHoja);
}

/**
 * La media de varios tamaños. Con uno solo no vale: las hojas se llenan y se parten casi a la vez, y la
 * ocupación sube y baja según el momento en el que se mire.
 */
export function ocupacionMedia(porHoja: number): number {
  const tamanos = Array.from({ length: 8 }, (_, vez) => Math.round(porHoja * 60 * 2 ** (vez / 8)));
  return (
    tamanos.reduce((suma, cuantas, vez) => suma + ocupacion(barajadas(cuantas, SEMILLA + vez), porHoja), 0) /
    tamanos.length
  );
}

/* ── LSM: cuánto se escribe ────────────────────────────────────────────────────────────────────────── */

export interface MedidaDeLsm {
  readonly politica: Politica;
  readonly razon: number;
  readonly escrituras: number;
  /** Bytes escritos por cada byte del cliente, al volcar y al fundir, sin contar el registro. */
  readonly volcado: number;
  readonly fusion: number;
  /** Tablas de cada nivel al acabar. */
  readonly tablas: readonly number[];
  /** Escrituras guardadas por cada clave que vale. Esta y las siguientes son la media de toda la historia. */
  readonly espacio: number;
  /** Páginas que se leen al buscar una clave que no está, sin filtros y con diez bits por clave. */
  readonly ausenteSinFiltro: number;
  readonly ausenteConFiltro: number;
  /** Tandas o niveles en los que hay que mirar. */
  readonly tandas: number;
}

/**
 * Cada cuántos volcados se mira. Lo que se ocupa sube poco a poco y baja de golpe al fundir, así que un solo
 * momento engaña. Y no es múltiplo de 4 ni de 10: con esas razones se miraría siempre recién ordenado.
 */
const CADA = 17;

type Momento = Pick<MedidaDeLsm, 'espacio' | 'ausenteSinFiltro' | 'ausenteConFiltro' | 'tandas'>;

/** Lo que se ocupa y lo que se lee ahora. Las claves guardadas son pares; las que se buscan, impares. */
function mirar(lsm: Lsm, forma: FormaDeLsm, buscadas: readonly number[]): Momento {
  const tablas = porAntiguedad(lsm);
  const guardadas = tablas.reduce((suma, { celdas }) => suma + celdas.length, 0);
  const vivas = new Set(tablas.flatMap(({ celdas }) => celdas.map(({ clave }) => clave))).size;
  const paginasPorBusqueda = (bitsPorClave: number): number => {
    const con = { ...forma, bitsPorClave };
    const leidas = buscadas.reduce(
      (suma, clave) =>
        suma + tablas.filter((tabla) => mirarEn(tabla, clave, con).mirada === 'no-estaba').length,
      0,
    );
    return leidas / buscadas.length;
  };
  return {
    espacio: guardadas / vivas,
    ausenteSinFiltro: paginasPorBusqueda(0),
    ausenteConFiltro: paginasPorBusqueda(10),
    tandas: lsm.manifiesto.reduce((suma, _, nivel) => {
      const suyas = tablasDe(lsm, nivel).length;
      return suma + (nivel === 0 || forma.politica === 'tamanos' ? suyas : Math.min(1, suyas));
    }, 0),
  };
}

export const formaDe = (politica: Politica, razon: number, enMemoria: number): FormaDeLsm => ({
  politica,
  enMemoria,
  enNivelCero: 4,
  razon,
  porTabla: enMemoria,
  porPagina: 4,
  bitsPorClave: 0,
});

/** Mete unas claves, cuenta lo que se escribe y mira de vez en cuando lo que se ocupa y lo que se lee. */
export function medirLsm(claves: readonly number[], forma: FormaDeLsm): MedidaDeLsm {
  let lsm: Lsm = lsmVacio();
  let [volcadas, fundidas] = [0, 0];
  const momentos: Momento[] = [];
  const buscadas = alAzar(500, Math.max(...claves) - 1, SEMILLA + 5).map((clave) => 2 * clave + 1);
  claves.forEach((clave, orden) => {
    lsm = meterEnMemtable(lsm, { clave: 2 * clave, version: orden + 1, borra: false }, false);
    // RocksDB guarda en la memtable todas las versiones, así que se llena por escrituras y no por claves.
    if ((orden + 1) % forma.enMemoria !== 0) return;
    volcadas += lsm.memtable.length;
    lsm = hacerPlan(lsm, planDeVolcado(lsm), forma);
    for (let plan = planDeFusion(lsm, forma, []); plan !== null; plan = planDeFusion(lsm, forma, [])) {
      if (plan.causa === 'fusion') {
        fundidas += plan.salen.reduce((suma, { celdas }) => suma + celdas.length, 0);
      }
      lsm = hacerPlan(lsm, plan, forma);
    }
    if (((orden + 1) / forma.enMemoria) % CADA === 0) momentos.push(mirar(lsm, forma, buscadas));
  });
  const media = (cual: keyof Momento): number =>
    momentos.reduce((suma, momento) => suma + momento[cual], 0) / momentos.length;
  return {
    politica: forma.politica,
    razon: forma.razon,
    escrituras: claves.length,
    volcado: volcadas / claves.length,
    fusion: fundidas / claves.length,
    tablas: lsm.manifiesto.map((ids) => ids.length),
    espacio: media('espacio'),
    ausenteSinFiltro: media('ausenteSinFiltro'),
    ausenteConFiltro: media('ausenteConFiltro'),
    tandas: media('tandas'),
  };
}

/** Por tandas y sin claves repetidas, la cuenta es exacta: cada nivel vuelve a escribir lo que le llega. */
export function fusionPorTandas(volcados: number, razon: number): number {
  let suma = 0;
  for (let tanda = razon; tanda <= volcados; tanda *= razon) suma += Math.floor(volcados / tanda) * tanda;
  return suma / volcados;
}

/* ── Bloom ─────────────────────────────────────────────────────────────────────────────────────────── */

export interface MedidaDeFiltro {
  readonly bitsPorClave: number;
  readonly funciones: number;
  /** Qué parte de las claves que no están pasa el filtro. */
  readonly pasan: number;
  /** (1 − e^(−k n/m))^k */
  readonly teoria: number;
}

export function medirFiltro(bitsPorClave: number, preguntas: number): MedidaDeFiltro {
  const claves = Array.from({ length: 1000 }, (_, orden) => orden);
  const filtro = filtroDe(claves, bitsPorClave);
  let pasan = 0;
  for (let vez = 0; vez < preguntas; vez += 1) if (puedeEstar(filtro, 10_000 + vez)) pasan += 1;
  const { funciones } = filtro;
  return {
    bitsPorClave,
    funciones,
    pasan: pasan / preguntas,
    teoria: (1 - Math.exp(-funciones / bitsPorClave)) ** funciones,
  };
}
