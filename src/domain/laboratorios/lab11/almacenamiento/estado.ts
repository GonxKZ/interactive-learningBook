/** La configuración y el estado de la mesa `lab11/almacenamiento`. */
import {
  apagarArbol,
  arbolVacio,
  buscarEnArbol,
  bytesDeApuntes,
  cambiar,
  capacidadesDe,
  cerrarControl,
  contenidoDelArbol,
  escribirPagina,
  forzarRegistro,
  hijoPara,
  paginaDe,
  RAIZ,
  sucias,
} from './arbol.ts';
import type { Apunte, Arbol } from './arbol.ts';
import { SIN_CUENTAS, buscarCelda } from './comun.ts';
import type { Celda, Cuentas, Escritura, Medidas, Operacion, Regla } from './comun.ts';
import {
  buscarEnLsm,
  bytesDeTabla,
  contenidoDelLsm,
  escribirTablas,
  estrenar,
  lsmVacio,
  meterEnMemtable,
  planDeFusion,
  planDeVolcado,
  tirarTablas,
} from './lsm.ts';
import type { FormaDeLsm, Lsm, Plan } from './lsm.ts';

/** Lo que manda en una historia de principio a fin. */
export interface Condiciones {
  readonly motor: 'arbol' | 'lsm';
  readonly medidas: Medidas;
  /** Páginas que caben en la caché del árbol. */
  readonly marcos: number;
  /** Apuntes que junta el registro del árbol antes de hacer un punto de control; 0, nunca. */
  readonly controlCada: number;
  readonly forma: FormaDeLsm;
  /** Cuántas operaciones avanza cada paso; 0, se ve cada página y cada tabla. */
  readonly deUnaVez: number;
  readonly quitadas: readonly Regla[];
  /** Cuántas veces se puede ir la luz al mirar todas las historias. */
  readonly cortes: number;
}

export interface ConfiguracionDeAlmacen extends Condiciones {
  /** Claves que ya están guardadas, en el orden en el que llegaron. */
  readonly previas: readonly number[];
  readonly pedidos: readonly Operacion[];
  readonly guion: readonly Previsto[];
}

/** Algo que pasa solo, cuando se han dado unos cuantos pasos desde lo anterior del guion. */
export interface Previsto {
  readonly tras: number;
  readonly accion: AccionDeAlmacen;
}

export type AccionDeAlmacen =
  | { readonly tipo: 'seguir' }
  /** Un cliente pide algo más, detrás de lo que ya esté esperando. */
  | { readonly tipo: 'pedir'; readonly operacion: Operacion }
  /** Se va la luz. Con `aMedias`, mientras se escribe la página que tocaba ahora: tiene que tocar alguna. */
  | { readonly tipo: 'cortar-la-luz'; readonly aMedias: boolean }
  | { readonly tipo: 'encender' }
  /** Árbol: una página con cambios pasa al disco, aunque haya una escritura a medias. */
  | { readonly tipo: 'escribir-pagina'; readonly pagina: number }
  /** Lo que hay en memoria pasa al disco ya: un punto de control o un volcado. */
  | { readonly tipo: 'poner-al-dia' };

/** Una consulta de varias claves seguidas, a medias. */
export interface Tramo {
  readonly desde: number;
  readonly hasta: number;
  readonly halladas: readonly Escritura[];
}

/** Lo que se está haciendo. Entre un paso y otro se puede ir la luz. */
export type Tarea =
  /** Árbol: se baja hacia la hoja. `escritura` es `null` si es una consulta. */
  | {
      readonly tipo: 'baja';
      readonly clave: number;
      readonly escritura: Escritura | null;
      readonly camino: readonly number[];
      readonly leidas: number;
      readonly tramo: Tramo | null;
    }
  /** Árbol: la hoja ya ha cambiado en memoria y falta apuntarlo en el disco. */
  | { readonly tipo: 'confirma'; readonly escritura: Escritura }
  | { readonly tipo: 'control'; readonly paginas: readonly number[] }
  /** LSM: quedan tablas por mirar. */
  | {
      readonly tipo: 'mira';
      readonly clave: number;
      readonly tablas: readonly number[];
      readonly leidas: number;
      readonly tramo: Tramo | null;
    }
  | { readonly tipo: 'obra'; readonly plan: Plan; readonly hecho: 'escritas' | 'estrenadas' | 'tiradas' }
  /** Después de un corte. En el árbol quedan apuntes por rehacer. */
  | { readonly tipo: 'recupera'; readonly apuntes: number };

export interface Equivocada {
  readonly clave: number;
  readonly version: number | null;
  readonly debia: number | null;
}

export interface EstadoDeAlmacen {
  readonly escena: Condiciones;
  readonly datos: Arbol | Lsm;
  readonly luz: boolean;
  readonly tarea: Tarea | null;
  readonly pedidos: readonly Operacion[];
  readonly guion: readonly Previsto[];
  /** El número de la última escritura. */
  readonly version: number;
  readonly cuentas: Cuentas;
  readonly cortes: number;
  /** Lo que recuerda quien mira: de cada clave, lo último que se confirmó, y las consultas mal contestadas. */
  readonly confirmadas: readonly Escritura[];
  readonly equivocadas: readonly Equivocada[];
}

/** Mete unas claves en un árbol sin contar nada y lo deja todo en el disco. */
function arbolCon(claves: readonly number[], condiciones: Condiciones): Arbol {
  const capacidades = capacidadesDe(condiciones.medidas);
  let arbol = arbolVacio();
  claves.forEach((clave, orden) => {
    const camino = [RAIZ];
    for (let pagina = paginaDe(arbol, RAIZ); pagina?.tipo === 'rama';) {
      const hijo = hijoPara(pagina, clave);
      camino.push(hijo);
      pagina = paginaDe(arbol, hijo);
    }
    arbol =
      cambiar(arbol, camino, { clave, version: orden + 1, borra: false }, capacidades, [])?.arbol ?? arbol;
  });
  arbol = forzarRegistro(arbol).arbol;
  for (const id of sucias(arbol)) arbol = escribirPagina(arbol, id, []).arbol;
  return { ...apagarArbol(cerrarControl(arbol)), ultimoLsn: arbol.ultimoLsn };
}

/** Hace de una vez todo un volcado o toda una fusión. */
export const hacerPlan = (lsm: Lsm, plan: Plan, forma: FormaDeLsm): Lsm =>
  tirarTablas(estrenar(escribirTablas(lsm, plan), plan, forma), plan);

function lsmCon(claves: readonly number[], { forma }: Condiciones): Lsm {
  let lsm = lsmVacio();
  const ordenar = (): void => {
    if (lsm.memtable.length > 0) lsm = hacerPlan(lsm, planDeVolcado(lsm), forma);
    for (let plan = planDeFusion(lsm, forma, []); plan !== null; plan = planDeFusion(lsm, forma, [])) {
      lsm = hacerPlan(lsm, plan, forma);
    }
  };
  claves.forEach((clave, orden) => {
    lsm = meterEnMemtable(lsm, { clave, version: orden + 1, borra: false }, true);
    if (lsm.memtable.length >= forma.enMemoria) ordenar();
  });
  ordenar();
  return lsm;
}

export function iniciar({ previas, pedidos, guion, ...escena }: ConfiguracionDeAlmacen): EstadoDeAlmacen {
  const ultimas = new Map(previas.map((clave, orden) => [clave, orden + 1]));
  return {
    escena,
    datos: escena.motor === 'arbol' ? arbolCon(previas, escena) : lsmCon(previas, escena),
    luz: true,
    tarea: null,
    pedidos,
    guion,
    version: previas.length,
    cuentas: SIN_CUENTAS,
    cortes: 0,
    confirmadas: [...ultimas]
      .map(([clave, version]) => ({ clave, version, borra: false }))
      .toSorted((una, otra) => una.clave - otra.clave),
    equivocadas: [],
  };
}

/** Lo que encontraría ahora una consulta de esa clave: su versión, o `null` si no está. */
export function visible({ datos }: Pick<EstadoDeAlmacen, 'datos'>, clave: number): number | null {
  if (datos.clase === 'arbol') return buscarEnArbol(datos, clave)?.version ?? null;
  const escritura = buscarEnLsm(datos, clave);
  return escritura === undefined || escritura.borra ? null : escritura.version;
}

/** Con la luz apagada, o a medio recuperar, todavía no se le puede preguntar nada. */
export const atiende = ({ luz, tarea }: Pick<EstadoDeAlmacen, 'luz' | 'tarea'>): boolean =>
  luz && tarea?.tipo !== 'recupera';

export const contenido = ({ datos }: Pick<EstadoDeAlmacen, 'datos'>): readonly Celda[] =>
  datos.clase === 'arbol' ? contenidoDelArbol(datos) : contenidoDelLsm(datos);

/**
 * Lo confirmado que ahora no se encontraría. De la clave que se está escribiendo no se dice nada: puede haber ya
 * algo más nuevo. En el LSM se juntan antes todas las tablas: buscar cada clave en todas ellas, en cada paso, tarda
 * diez veces más.
 */
export function incumplidas(estado: EstadoDeAlmacen): readonly Escritura[] {
  const { confirmadas, datos, tarea } = estado;
  if (!atiende(estado)) return [];
  const escribiendo = tarea?.tipo === 'confirma' ? tarea.escritura.clave : null;
  const hay = datos.clase === 'lsm' ? contenido(estado) : null;
  return confirmadas.filter(({ clave, version, borra }) => {
    if (clave === escribiendo) return false;
    const encontrada = hay === null ? visible(estado, clave) : (buscarCelda(hay, clave)?.version ?? null);
    return borra ? encontrada !== null : encontrada === null || encontrada < version;
  });
}

export const apuntesDe = ({ datos }: Pick<EstadoDeAlmacen, 'datos'>): readonly (Apunte | Escritura)[] =>
  datos.registro;

export const bytesDeEscritura = ({ borra }: Escritura, { celda, clave }: Medidas): number =>
  borra ? clave : celda;

/** Lo que ocupa el registro ahora. */
export const bytesDelRegistro = ({ datos, escena: { medidas } }: EstadoDeAlmacen): number =>
  datos.clase === 'arbol'
    ? bytesDeApuntes(datos.registro, medidas)
    : datos.registro.reduce(
        (suma, escritura) => suma + medidas.cabeceraDeApunte + bytesDeEscritura(escritura, medidas),
        0,
      );

/** Lo que ocupa todo en el disco. */
export function bytesEnDisco(estado: EstadoDeAlmacen): number {
  const { datos, escena } = estado;
  const { medidas, forma } = escena;
  const ordenados =
    datos.clase === 'arbol'
      ? Object.keys(datos.disco).length * medidas.pagina
      : Object.values(datos.archivos).reduce((suma, tabla) => suma + bytesDeTabla(tabla, forma, medidas), 0);
  return ordenados + bytesDelRegistro(estado);
}

/** Lo que ocuparían solo los datos que valen. */
export const bytesUtiles = ({ confirmadas, escena }: EstadoDeAlmacen): number =>
  confirmadas.filter(({ borra }) => !borra).length * escena.medidas.celda;

/** Las tres cuentas; `null` mientras no haya con qué dividir. */
export function amplificaciones(estado: EstadoDeAlmacen): {
  readonly escritura: number | null;
  readonly lectura: number | null;
  readonly espacio: number | null;
} {
  const { cuentas } = estado;
  const utiles = bytesUtiles(estado);
  return {
    escritura:
      cuentas.deUsuario === 0 ? null : (cuentas.enElRegistro + cuentas.enLosDatos) / cuentas.deUsuario,
    lectura: cuentas.consultas === 0 ? null : cuentas.leidasAlConsultar / cuentas.consultas,
    espacio: utiles === 0 ? null : bytesEnDisco(estado) / utiles,
  };
}
