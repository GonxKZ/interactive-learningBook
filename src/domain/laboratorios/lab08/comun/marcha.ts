/**
 * Cómo trabaja una mesa de este laboratorio: hace las operaciones de una lista, una detrás de otra y paso
 * a paso, y apunta lo que cada una le cuesta a la memoria.
 *
 * Cada mesa pone su estructura: qué pasos tiene una operación, qué bytes toca cada paso y cómo queda la
 * memoria después. Lo demás es igual en todas y está aquí: qué toca ahora, la caché por la que pasan
 * los accesos, las cuentas y lo que se cuenta al lector.
 */
import type { IdPieza } from '#dominio/compartido/identificadores.ts';
import { crearCache, recorrer } from '#dominio/laboratorios/lab02/comun/cache.ts';
import type {
  ConfiguracionDeCache,
  EstadoDeCache,
  Geometria,
} from '#dominio/laboratorios/lab02/comun/cache.ts';
import type { Transicion } from '#dominio/laboratorios/nucleo/motor.ts';
import { contar } from './memoria.ts';
import type { Acceso, Cuentas } from './memoria.ts';

/** Lo que se sabe de cualquier paso. Cada mesa añade lo suyo: qué ha pasado y qué cambia. */
export interface PasoMedido {
  /** Comparaciones que deciden por dónde sigue la operación o si ha encontrado lo que busca. */
  readonly comparaciones: number;
}

/** Una operación entera, calculada al empezarla sobre la memoria tal como está. */
export interface Plan<Paso, Resultado> {
  readonly pasos: readonly Paso[];
  readonly resultado: Resultado;
}

export interface Montaje<Datos, Operacion> {
  readonly datos: Datos;
  /** Lo que hará la mesa si nadie interviene. */
  readonly programa: readonly Operacion[];
  readonly geometria: Geometria;
}

export interface Estructura<Configuracion, Datos, Operacion, Paso extends PasoMedido, Resultado> {
  readonly montar: (configuracion: Configuracion) => Montaje<Datos, Operacion>;
  /** Por qué no se puede hacer una operación, en una frase para quien la ha pedido, o `null` si se puede. */
  readonly motivo: (datos: Datos, operacion: Operacion) => string | null;
  readonly planear: (datos: Datos, operacion: Operacion) => Plan<Paso, Resultado>;
  /** Los bytes que lee y escribe un paso, en el orden en que lo hace el programa. */
  readonly accesos: (datos: Datos, paso: Paso) => readonly Acceso[];
  readonly aplicar: (datos: Datos, paso: Paso) => Datos;
}

export interface EnCurso<Operacion, Paso, Resultado> {
  readonly operacion: Operacion;
  readonly quedan: readonly Paso[];
  readonly dados: number;
  readonly resultado: Resultado;
}

/** Lo que lleva hecho en la memoria la operación en curso o, si no hay ninguna, lo que hizo la última. */
export interface Medida {
  readonly traza: readonly Acceso[];
  readonly comparaciones: number;
  readonly fallos: number;
}

export interface Terminada<Operacion, Resultado> {
  readonly operacion: Operacion;
  readonly resultado: Resultado;
  readonly cuentas: Cuentas;
}

export interface Marcha<Datos, Operacion, Paso, Resultado> {
  readonly datos: Datos;
  readonly pendientes: readonly Operacion[];
  readonly enCurso: EnCurso<Operacion, Paso, Resultado> | null;
  readonly medida: Medida;
  readonly terminadas: readonly Terminada<Operacion, Resultado>[];
  readonly geometria: Geometria;
  readonly cache: EstadoDeCache;
  /** Líneas traídas de la memoria desde el principio. Es el reloj de la mesa: nunca baja. */
  readonly traidas: number;
}

export type Accion<Operacion> =
  /** Da el paso siguiente; si no hay ninguna operación en marcha, empieza la primera de la lista. */
  | { readonly tipo: 'paso' }
  /** Da de una vez todos los pasos que le quedan a la operación. */
  | { readonly tipo: 'terminar' }
  /** Pone una operación la primera de la lista. */
  | { readonly tipo: 'pedir'; readonly operacion: Operacion }
  /** Otro programa ocupa la caché entera: las líneas de la mesa se pierden. */
  | { readonly tipo: 'enfriar' };

export type Suceso<Operacion, Paso, Resultado> =
  | { readonly tipo: 'empieza'; readonly operacion: Operacion }
  /** `sinCambio` son las piezas del paso que al acabar la acción están igual que al empezarla. */
  | { readonly tipo: 'paso'; readonly paso: Paso; readonly sinCambio?: readonly IdPieza[] }
  /** Direcciones de las líneas que el paso ha tenido que traer de la memoria. */
  | { readonly tipo: 'trae'; readonly lineas: readonly number[] }
  | {
      readonly tipo: 'termina';
      readonly operacion: Operacion;
      readonly resultado: Resultado;
      readonly cuentas: Cuentas;
    }
  | { readonly tipo: 'rechaza'; readonly operacion: Operacion; readonly motivo: string }
  | { readonly tipo: 'pide'; readonly operacion: Operacion }
  | { readonly tipo: 'enfria'; readonly lineas: number }
  | { readonly tipo: 'ya-fria' }
  | { readonly tipo: 'nada' };

const MEDIDA_A_CERO: Medida = { traza: [], comparaciones: 0, fallos: 0 };

/** Una caché de un nivel, con LRU y escritura diferida, como la L1 de datos de un procesador corriente. */
export const configuracionDeCache = (geometria: Geometria): ConfiguracionDeCache => ({
  niveles: [
    { ...geometria, nombre: 'L1d', reemplazo: 'lru', escritura: 'diferida', reservaEnEscritura: true },
  ],
  semilla: 0,
});

/** Líneas que caben ahora mismo en la caché con algo dentro. */
export function lineasEnCache({ niveles: [primero] }: EstadoDeCache): number {
  return primero.conjuntos.reduce((suma, { vias }) => suma + vias.filter((via) => via !== null).length, 0);
}

/** Cada conjunto lleva apuntado en qué orden ha usado las vías ocupadas, sin olvidar ninguna, y no repite líneas. */
export const cacheEntera = ({ niveles: [{ conjuntos }] }: EstadoDeCache): boolean =>
  conjuntos.every(({ vias, orden }) => {
    const ocupadas = vias.flatMap((via, lugar) => (via === null ? [] : [lugar]));
    const etiquetas = new Set(vias.flatMap((via) => via?.etiqueta ?? []));
    return (
      etiquetas.size === ocupadas.length &&
      orden.length === ocupadas.length &&
      ocupadas.every((lugar) => orden.includes(lugar))
    );
  });

/** Las cuentas de la operación en curso o, si no hay ninguna, las de la última. */
export function cuentasDeAhora<Datos, Operacion, Paso, Resultado>({
  medida,
  geometria,
}: Marcha<Datos, Operacion, Paso, Resultado>): Cuentas {
  return contar(medida.traza, medida, geometria.bytesPorLinea);
}

export function iniciarMarcha<Configuracion, Datos, Operacion, Paso extends PasoMedido, Resultado>(
  estructura: Estructura<Configuracion, Datos, Operacion, Paso, Resultado>,
  configuracion: Configuracion,
): Marcha<Datos, Operacion, Paso, Resultado> {
  const { datos, programa, geometria } = estructura.montar(configuracion);
  return {
    datos,
    pendientes: programa,
    enCurso: null,
    medida: MEDIDA_A_CERO,
    terminadas: [],
    geometria,
    cache: crearCache(configuracionDeCache(geometria)),
    traidas: 0,
  };
}

/** Lo que haría la mesa si nadie interviene, o `null` si no le queda nada. */
export function quedaAlgo<Datos, Operacion, Paso, Resultado>({
  enCurso,
  pendientes,
}: Marcha<Datos, Operacion, Paso, Resultado>): boolean {
  return enCurso !== null || pendientes.length > 0;
}

export function reducirMarcha<Configuracion, Datos, Operacion, Paso extends PasoMedido, Resultado>(
  estructura: Estructura<Configuracion, Datos, Operacion, Paso, Resultado>,
  marcha: Marcha<Datos, Operacion, Paso, Resultado>,
  accion: Accion<Operacion>,
): Transicion<Marcha<Datos, Operacion, Paso, Resultado>, Suceso<Operacion, Paso, Resultado>> {
  type EstaMarcha = Marcha<Datos, Operacion, Paso, Resultado>;
  type EsteSuceso = Suceso<Operacion, Paso, Resultado>;
  type EstaTransicion = Transicion<EstaMarcha, EsteSuceso>;

  /** Empieza la primera de la lista. Si no se puede hacer, la quita y dice por qué. */
  const empezar = (antes: EstaMarcha): EstaTransicion => {
    const [operacion, ...pendientes] = antes.pendientes;
    if (operacion === undefined) return { estado: antes, sucesos: [{ tipo: 'nada' }] };
    const motivo = estructura.motivo(antes.datos, operacion);
    if (motivo !== null)
      return { estado: { ...antes, pendientes }, sucesos: [{ tipo: 'rechaza', operacion, motivo }] };
    const { pasos, resultado } = estructura.planear(antes.datos, operacion);
    return {
      estado: {
        ...antes,
        pendientes,
        enCurso: { operacion, quedan: pasos, dados: 0, resultado },
        medida: MEDIDA_A_CERO,
      },
      sucesos: [{ tipo: 'empieza', operacion }],
    };
  };

  const cerrar = (
    antes: EstaMarcha,
    { operacion, resultado }: EnCurso<Operacion, Paso, Resultado>,
  ): EstaTransicion => {
    const cuentas = cuentasDeAhora(antes);
    return {
      estado: {
        ...antes,
        enCurso: null,
        terminadas: [...antes.terminadas, { operacion, resultado, cuentas }],
      },
      sucesos: [{ tipo: 'termina', operacion, resultado, cuentas }],
    };
  };

  /** Da un paso de la operación en curso y la cierra si era el último. */
  const avanzar = (antes: EstaMarcha, enCurso: EnCurso<Operacion, Paso, Resultado>): EstaTransicion => {
    const [paso, ...quedan] = enCurso.quedan;
    if (paso === undefined) return cerrar(antes, enCurso);
    const accesos = estructura.accesos(antes.datos, paso);
    const { estado: cache, ocurridos } = recorrer(
      configuracionDeCache(antes.geometria),
      antes.cache,
      accesos,
    );
    const lineas = ocurridos.flatMap(({ lineas: suyas }) =>
      suyas.flatMap(({ linea, desde }) =>
        desde === 'memoria' ? [linea * antes.geometria.bytesPorLinea] : [],
      ),
    );
    const siguiente = { ...enCurso, quedan, dados: enCurso.dados + 1 };
    const despues: EstaMarcha = {
      ...antes,
      datos: estructura.aplicar(antes.datos, paso),
      enCurso: siguiente,
      medida: {
        traza: [...antes.medida.traza, ...accesos],
        comparaciones: antes.medida.comparaciones + paso.comparaciones,
        fallos: antes.medida.fallos + ocurridos.filter(({ fallo }) => fallo).length,
      },
      cache,
      traidas: antes.traidas + lineas.length,
    };
    const sucesos: EsteSuceso[] = [{ tipo: 'paso', paso }];
    if (lineas.length > 0) sucesos.push({ tipo: 'trae', lineas });
    if (quedan.length > 0) return { estado: despues, sucesos };
    const final = cerrar(despues, siguiente);
    return { estado: final.estado, sucesos: [...sucesos, ...final.sucesos] };
  };

  const darPaso = (antes: EstaMarcha): EstaTransicion => {
    if (antes.enCurso !== null) return avanzar(antes, antes.enCurso);
    const empezada = empezar(antes);
    if (empezada.estado.enCurso === null) return empezada;
    const { estado, sucesos } = avanzar(empezada.estado, empezada.estado.enCurso);
    return { estado, sucesos: [...empezada.sucesos, ...sucesos] };
  };

  switch (accion.tipo) {
    case 'paso':
      return darPaso(marcha);
    case 'terminar': {
      let { estado, sucesos } = darPaso(marcha);
      while (estado.enCurso !== null) {
        const mas = avanzar(estado, estado.enCurso);
        estado = mas.estado;
        sucesos = [...sucesos, ...mas.sucesos];
      }
      return { estado, sucesos };
    }
    case 'pedir': {
      const { operacion } = accion;
      // Con una operación a medias la memoria aún va a cambiar: el motivo se mira al empezar esta.
      const motivo = marcha.enCurso === null ? estructura.motivo(marcha.datos, operacion) : null;
      if (motivo !== null) return { estado: marcha, sucesos: [{ tipo: 'rechaza', operacion, motivo }] };
      return {
        estado: { ...marcha, pendientes: [operacion, ...marcha.pendientes] },
        sucesos: [{ tipo: 'pide', operacion }],
      };
    }
    case 'enfriar': {
      const lineas = lineasEnCache(marcha.cache);
      if (lineas === 0) return { estado: marcha, sucesos: [{ tipo: 'ya-fria' }] };
      return {
        estado: { ...marcha, cache: crearCache(configuracionDeCache(marcha.geometria)) },
        sucesos: [{ tipo: 'enfria', lineas }],
      };
    }
  }
}
