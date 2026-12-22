/**
 * Motor de los accesos: uno o varios warps leen de la memoria global. Cada petición se atiende línea a
 * línea. Primero se juntan los carriles que caen en ella y se ve qué sectores faltan; después, cada
 * sector que falta hace su viaje. Lo que ya ha viajado se queda en la L2 y no vuelve a viajar.
 */
import type { Cifra } from '#dominio/anatomia/anatomia.ts';
import { crearAzar } from '#dominio/azar/azar.ts';
import type { Azar } from '#dominio/azar/azar.ts';
import type { IdPieza } from '#dominio/compartido/identificadores.ts';
import { haCambiado } from '#dominio/laboratorios/nucleo/motor.ts';
import type {
  Motor,
  Narracion,
  PiezaViva,
  RelacionViva,
  Transicion,
} from '#dominio/laboratorios/nucleo/motor.ts';
import { CARRILES } from '../comun/bancos.ts';
import {
  BYTES_POR_LINEA,
  BYTES_POR_SECTOR,
  SECTORES_POR_LINEA,
  agrupar,
  lineaDelSector,
  sectorDe,
} from '../comun/sectores.ts';
import type { LineaPedida } from '../comun/sectores.ts';
import { BYTES_DEL_MODELO, CAMPOS, peticionesDe, rechazo, rechazoDeWarps } from './lecturas.ts';
import type { Lectura, Peticion } from './lecturas.ts';

export interface ConfiguracionDeAccesos {
  readonly lectura: Lectura;
  /** Warps que leen, uno detrás de otro: el warp 1 sigue donde acaba el 0. */
  readonly warps: number;
  /** Semilla de las lecturas al azar. */
  readonly semilla: number;
}

/** De dónde han salido las direcciones. */
export type Origen = Lectura | { readonly tipo: 'a-mano' };

export interface EstadoDeAccesos {
  readonly origen: Origen;
  readonly peticiones: readonly [Peticion, ...Peticion[]];
  /** Posición en `peticiones` de la que se está atendiendo. */
  readonly actual: number;
  /** Cuántas de las peticiones se han lanzado alguna vez. */
  readonly lanzadas: number;
  /** Líneas de esa petición que ya se han mirado. */
  readonly miradas: number;
  /** Sectores de la última línea mirada que todavía no han viajado. */
  readonly pendientes: readonly number[];
  /** Los sectores que ya están en la L2, en el orden en que viajaron. */
  readonly traidos: readonly number[];
  /** Sectores que han pedido los warps hasta ahora, vinieran de la memoria o estuvieran ya en la L2. */
  readonly pedidos: number;
  /** Viajes hechos en lecturas anteriores: con los de esta forman el reloj. */
  readonly viajesAnteriores: number;
  readonly azar: Azar;
}

export type AccionDeAccesos =
  | { readonly tipo: 'mirar-linea' }
  | { readonly tipo: 'traer-sector' }
  | { readonly tipo: 'lanzar' }
  | { readonly tipo: 'terminar' }
  | { readonly tipo: 'repetir' }
  | { readonly tipo: 'leer'; readonly lectura: Lectura; readonly warps: number }
  | { readonly tipo: 'pintar'; readonly carril: number; readonly direccion: number };

export type SucesoDeAccesos =
  | {
      readonly tipo: 'linea-mirada';
      readonly warp: number;
      readonly linea: number;
      readonly carriles: readonly number[];
      /** Sectores que hay que traer de la memoria. */
      readonly faltan: readonly number[];
      /** Sectores que ya estaban en la L2. */
      readonly estaban: readonly number[];
      /** Carriles que ya tienen su dato, porque su sector estaba en la L2. */
      readonly servidos: readonly number[];
    }
  | {
      readonly tipo: 'viaje';
      readonly warp: number;
      readonly numero: number;
      readonly sector: number;
      readonly carriles: readonly number[];
      readonly usados: number;
    }
  | { readonly tipo: 'lanzada'; readonly peticion: Peticion }
  | {
      readonly tipo: 'servida';
      readonly viajes: number;
      readonly pedidos: number;
      readonly usados: number;
    }
  | { readonly tipo: 'otra-vez'; readonly enLaL2: number }
  | {
      readonly tipo: 'nueva-lectura';
      readonly lectura: Lectura;
      readonly warps: number;
      /** Carriles del warp 0 que piden otra dirección que antes. */
      readonly cambiados: readonly number[];
    }
  | {
      readonly tipo: 'pintado';
      readonly carril: number;
      readonly direccion: number;
      /** Si la lectura tenía más cargas, que desaparecen. */
      readonly quedaSola: boolean;
      /** Si ya se había mirado alguna línea: lo que había en la L2 se pierde. */
      readonly empezada: boolean;
      /** Las piezas que dejan de verse como estaban, además del carril. */
      readonly cambian: readonly IdPieza[];
    }
  | { readonly tipo: 'ya-lo-pedia'; readonly carril: number; readonly direccion: number }
  | { readonly tipo: 'espera'; readonly motivo: keyof typeof ESPERAS }
  | { readonly tipo: 'rechazado'; readonly motivo: string };

export type MotorDeAccesos = Motor<ConfiguracionDeAccesos, EstadoDeAccesos, AccionDeAccesos, SucesoDeAccesos>;

type Paso = Transicion<EstadoDeAccesos, SucesoDeAccesos>;

/**
 * Ciclos del reloj de la memoria que ocupa el bus de la RTX 4070 Laptop para traer un sector. El bus tiene
 * 128 bits y mueve dos veces por ciclo, así que lo mejor posible es 1. Sale de
 * `pruebas/lab12/accesos/medido.json`, y su prueba comprueba que sigue siendo este.
 */
export const CICLOS_POR_SECTOR = 1.04;

const plural = (cuantos: number, singular: string, varios: string): string =>
  `${cuantos} ${cuantos === 1 ? singular : varios}`;

const enumerar = (lista: readonly (number | string)[]): string => {
  const ultimo = lista.at(-1);
  if (ultimo === undefined) return '';
  return lista.length === 1 ? String(ultimo) : `${lista.slice(0, -1).join(', ')} y ${ultimo}`;
};

const decimal = (valor: number, cifras: number): string => valor.toFixed(cifras).replace('.', ',');

const hexadecimal = (direccion: number): string => `0x${direccion.toString(16).padStart(5, '0')}`;

/** Los carriles, dichos en corto cuando van seguidos: «del 0 al 7». */
function nombrarCarriles(carriles: readonly number[]): string {
  const [primero = 0] = carriles;
  const ultimo = carriles.at(-1) ?? primero;
  if (carriles.length === 1) return `el carril ${primero}`;
  if (carriles.length === CARRILES) return 'los 32 carriles';
  const seguidos = carriles.length > 2 && ultimo - primero === carriles.length - 1;
  if (seguidos) return `los carriles ${primero} a ${ultimo}`;
  return carriles.length <= 4 ? `los carriles ${enumerar(carriles)}` : `${carriles.length} carriles`;
}

const mayuscula = (texto: string): string => texto.charAt(0).toUpperCase() + texto.slice(1);

const idCarril = (warp: number, carril: number): IdPieza => `warp-${warp}/carril-${carril}`;

const idSector = (sector: number): IdPieza =>
  `linea-${lineaDelSector(sector)}/sector-${sector % SECTORES_POR_LINEA}`;

/** La petición que se está atendiendo. */
const peticionActual = ({ peticiones, actual }: EstadoDeAccesos): Peticion =>
  peticiones[actual] ?? peticiones[0];

/** La última petición que ha lanzado un warp en esta pasada, o `null` si todavía no ha lanzado ninguna. */
const peticionDe = ({ peticiones, actual }: EstadoDeAccesos, warp: number): Peticion | null =>
  peticiones.slice(0, actual + 1).findLast((peticion) => peticion.warp === warp) ?? null;

const lineasDe = (estado: EstadoDeAccesos): readonly LineaPedida[] =>
  agrupar(peticionActual(estado).direcciones);

const carrilesDe = (linea: LineaPedida): number[] =>
  linea.sectores.flatMap(({ carriles }) => carriles).sort((uno, otro) => uno - otro);

const quedanPeticiones = ({ actual, peticiones }: EstadoDeAccesos): boolean => actual < peticiones.length - 1;

/** Los carriles del warp que pide ahora y que todavía no tienen su dato: los de líneas sin mirar y los que esperan un viaje. */
function carrilesQueEsperan(estado: EstadoDeAccesos): readonly number[] {
  const { direcciones } = peticionActual(estado);
  const sinMirar = new Set(
    lineasDe(estado)
      .slice(estado.miradas)
      .map(({ linea }) => linea),
  );
  return direcciones.flatMap((direccion, carril) => {
    const sector = sectorDe(direccion);
    return sinMirar.has(lineaDelSector(sector)) || estado.pendientes.includes(sector) ? [carril] : [];
  });
}

/** Las peticiones que ya han salido alguna vez, también las de una lectura que se repite. */
const pedidasDe = ({ peticiones, lanzadas }: EstadoDeAccesos): readonly Peticion[] =>
  peticiones.slice(0, lanzadas);

/** Cuántos bytes distintos de un sector ha pedido algún carril. */
function bytesUsados(estado: EstadoDeAccesos, sector: number): number {
  const palabras = new Set<number>();
  for (const { bytes, direcciones } of pedidasDe(estado)) {
    for (const direccion of direcciones) {
      if (sectorDe(direccion) !== sector) continue;
      for (let byte = 0; byte < bytes; byte += 4) palabras.add(direccion + byte);
    }
  }
  return palabras.size * 4;
}

/** De todo lo que ha viajado, cuántos bytes distintos ha pedido algún carril. */
function usadosDeLoTraido(estado: EstadoDeAccesos): number {
  const traidos = new Set(estado.traidos);
  const palabras = new Set<number>();
  for (const { bytes, direcciones } of pedidasDe(estado)) {
    for (const direccion of direcciones) {
      if (!traidos.has(sectorDe(direccion))) continue;
      for (let byte = 0; byte < bytes; byte += 4) palabras.add(direccion + byte);
    }
  }
  return palabras.size * 4;
}

/** Si la petición en curso ya está entera, cuenta cómo ha quedado la lectura. */
function alAcabar(estado: EstadoDeAccesos): readonly SucesoDeAccesos[] {
  if (accionSiguiente(estado) !== null) return [];
  return [
    {
      tipo: 'servida',
      viajes: estado.traidos.length,
      pedidos: estado.pedidos,
      usados: usadosDeLoTraido(estado),
    },
  ];
}

interface AccionDelPiloto {
  readonly tipo: 'mirar-linea' | 'traer-sector' | 'lanzar';
}

function accionSiguiente(estado: EstadoDeAccesos): AccionDelPiloto | null {
  if (estado.pendientes.length > 0) return { tipo: 'traer-sector' };
  if (estado.miradas < lineasDe(estado).length) return { tipo: 'mirar-linea' };
  return quedanPeticiones(estado) ? { tipo: 'lanzar' } : null;
}

/** La acción que se ha pedido no toca todavía, y el suceso dice qué va antes. */
function esperar(estado: EstadoDeAccesos): Paso {
  const antes = {
    'traer-sector': 'pendientes',
    'mirar-linea': 'lineas',
    lanzar: 'peticiones',
  } as const;
  const siguiente = accionSiguiente(estado);
  return {
    estado,
    sucesos: [{ tipo: 'espera', motivo: siguiente === null ? 'nada' : antes[siguiente.tipo] }],
  };
}

function mirarLinea(estado: EstadoDeAccesos): Paso {
  const pedida = estado.pendientes.length > 0 ? undefined : lineasDe(estado)[estado.miradas];
  if (pedida === undefined) return esperar(estado);
  const enLaL2 = new Set(estado.traidos);
  const estaban = pedida.sectores.filter(({ sector }) => enLaL2.has(sector));
  const faltan = pedida.sectores.filter(({ sector }) => !enLaL2.has(sector)).map(({ sector }) => sector);
  const despues: EstadoDeAccesos = {
    ...estado,
    miradas: estado.miradas + 1,
    pendientes: faltan,
    pedidos: estado.pedidos + pedida.sectores.length,
  };
  return {
    estado: despues,
    sucesos: [
      {
        tipo: 'linea-mirada',
        warp: peticionActual(estado).warp,
        linea: pedida.linea,
        carriles: carrilesDe(pedida),
        faltan,
        estaban: estaban.map(({ sector }) => sector),
        servidos: estaban.flatMap(({ carriles }) => carriles),
      },
      ...alAcabar(despues),
    ],
  };
}

function traerSector(estado: EstadoDeAccesos): Paso {
  const [sector, ...pendientes] = estado.pendientes;
  if (sector === undefined) {
    return esperar(estado);
  }
  const { warp, direcciones } = peticionActual(estado);
  const despues: EstadoDeAccesos = { ...estado, pendientes, traidos: [...estado.traidos, sector] };
  return {
    estado: despues,
    sucesos: [
      {
        tipo: 'viaje',
        warp,
        numero: despues.traidos.length,
        sector,
        carriles: direcciones.flatMap((direccion, carril) =>
          sectorDe(direccion) === sector ? [carril] : [],
        ),
        usados: bytesUsados(estado, sector),
      },
      ...alAcabar(despues),
    ],
  };
}

function lanzar(estado: EstadoDeAccesos): Paso {
  if (accionSiguiente(estado)?.tipo !== 'lanzar') {
    return esperar(estado);
  }
  const actual = estado.actual + 1;
  const despues = { ...estado, actual, lanzadas: Math.max(estado.lanzadas, actual + 1), miradas: 0 };
  return { estado: despues, sucesos: [{ tipo: 'lanzada', peticion: peticionActual(despues) }] };
}

function terminar(estado: EstadoDeAccesos): Paso {
  let actual = estado;
  const sucesos: SucesoDeAccesos[] = [];
  for (let accion = accionSiguiente(actual); accion !== null; accion = accionSiguiente(actual)) {
    const paso = reducir(actual, accion);
    actual = paso.estado;
    sucesos.push(...paso.sucesos);
  }
  return sucesos.length === 0
    ? { estado, sucesos: [{ tipo: 'espera', motivo: 'nada' }] }
    : { estado: actual, sucesos };
}

/** Empieza una lectura de datos que no se han leído nunca: la L2 no tiene nada de ellos. */
const empezar = (
  estado: Pick<EstadoDeAccesos, 'traidos' | 'viajesAnteriores'>,
  origen: Origen,
  peticiones: readonly [Peticion, ...Peticion[]],
  azar: Azar,
): EstadoDeAccesos => ({
  origen,
  peticiones,
  actual: 0,
  lanzadas: 1,
  miradas: 0,
  pendientes: [],
  traidos: [],
  pedidos: 0,
  viajesAnteriores: estado.viajesAnteriores + estado.traidos.length,
  azar,
});

/** Las peticiones de una lectura, que siempre son una o más. */
function preparar(
  lectura: Lectura,
  warps: number,
  azar: Azar,
): { readonly peticiones: readonly [Peticion, ...Peticion[]]; readonly azar: Azar } {
  const preparada = peticionesDe(lectura, warps, azar);
  const [primera, ...resto] = preparada.peticiones;
  if (primera === undefined) throw new RangeError('Una lectura necesita al menos un warp y un campo');
  return { peticiones: [primera, ...resto], azar: preparada.azar };
}

function leer(estado: EstadoDeAccesos, lectura: Lectura, warps: number): Paso {
  const motivo = rechazoDeWarps(warps) ?? rechazo(lectura);
  if (motivo !== null) return { estado, sucesos: [{ tipo: 'rechazado', motivo }] };
  const { peticiones, azar } = preparar(lectura, warps, estado.azar);
  const antes = peticionDe(estado, 0)?.direcciones ?? [];
  return {
    estado: empezar(estado, lectura, peticiones, azar),
    sucesos: [
      {
        tipo: 'nueva-lectura',
        lectura,
        warps,
        cambiados: peticiones[0].direcciones.flatMap((direccion, carril) =>
          direccion === antes[carril] ? [] : [carril],
        ),
      },
    ],
  };
}

function pintar(estado: EstadoDeAccesos, carril: number, direccion: number): Paso {
  const rechazar = (motivo: string): Paso => ({ estado, sucesos: [{ tipo: 'rechazado', motivo }] });
  const peticion = peticionActual(estado);
  const antes = peticion.direcciones[carril];
  if (antes === undefined) return rechazar('Los carriles van del 0 al 31.');
  if (!Number.isInteger(direccion) || direccion < 0 || direccion + peticion.bytes > BYTES_DEL_MODELO) {
    return rechazar(`La memoria del modelo tiene los bytes 0 a ${BYTES_DEL_MODELO - 1}.`);
  }
  if (direccion % peticion.bytes !== 0) {
    return rechazar(
      `Una carga de ${peticion.bytes} bytes tiene que empezar en un múltiplo de ${peticion.bytes}.`,
    );
  }
  if (antes === direccion) return { estado, sucesos: [{ tipo: 'ya-lo-pedia', carril, direccion }] };
  const direcciones = peticion.direcciones.map((suya, otro) => (otro === carril ? direccion : suya));
  const pintada: Peticion = { warp: 0, campo: null, bytes: peticion.bytes, direcciones };
  const despues = empezar(estado, { tipo: 'a-mano' }, [pintada], estado.azar);
  // Si el byte nuevo cae en el mismo sector, el sector se queda como estaba y no hay que señalarlo.
  const tocadas = new Set<IdPieza>(['carga', idSector(sectorDe(antes)), idSector(sectorDe(direccion))]);
  return {
    estado: despues,
    sucesos: [
      {
        tipo: 'pintado',
        carril,
        direccion,
        quedaSola: estado.peticiones.length > 1,
        empezada: estado.miradas > 0 || estado.traidos.length > 0,
        cambian: [...tocadas].filter((id) => haCambiado(examinar(estado, id), examinar(despues, id))),
      },
    ],
  };
}

function reducir(estado: EstadoDeAccesos, accion: AccionDeAccesos): Paso {
  switch (accion.tipo) {
    case 'mirar-linea':
      return mirarLinea(estado);
    case 'traer-sector':
      return traerSector(estado);
    case 'lanzar':
      return lanzar(estado);
    case 'terminar':
      return terminar(estado);
    case 'repetir':
      if (accionSiguiente(estado) !== null) {
        return { estado, sucesos: [{ tipo: 'espera', motivo: 'repeticion' }] };
      }
      return {
        estado: { ...estado, actual: 0, miradas: 0 },
        sucesos: [{ tipo: 'otra-vez', enLaL2: estado.traidos.length }],
      };
    case 'leer':
      return leer(estado, accion.lectura, accion.warps);
    case 'pintar':
      return pintar(estado, accion.carril, accion.direccion);
  }
}

const nombrarPeticion = ({ warp, campo }: Peticion): string =>
  campo === null ? `el warp ${warp}` : `el warp ${warp}, que lee «${campo}»`;

function contarLectura(lectura: Lectura, warps: number): string {
  const quien = warps === 1 ? 'Un warp lee' : `${warps} warps seguidos leen`;
  switch (lectura.tipo) {
    case 'paso': {
      const corrido =
        lectura.desplazamiento === 0 ? '' : `, en un vector corrido ${lectura.desplazamiento} bytes`;
      const cual = lectura.paso === 1 ? 'i' : `${lectura.paso}·i`;
      if (lectura.paso === 0)
        return `${quien} siempre el mismo elemento de ${lectura.bytes} bytes${corrido}.`;
      return `${quien} datos de ${lectura.bytes} bytes: el hilo i, el elemento ${cual}${corrido}.`;
    }
    case 'particulas': {
      const campos = CAMPOS.slice(0, lectura.campos).map((campo) => `«${campo}»`);
      const cuales = lectura.campos === CAMPOS.length ? 'los ocho campos' : enumerar(campos);
      const donde =
        lectura.disposicion === 'structs'
          ? 'guardada como un array de structs'
          : 'guardada como un vector por campo';
      return `${quien} ${cuales} de su partícula, ${donde}.`;
    }
    case 'azar':
      return `${quien} un \`float\` al azar por carril, de una tabla de ${lectura.kibibytes} KiB.`;
  }
}

function contarLinea(suceso: Extract<SucesoDeAccesos, { tipo: 'linea-mirada' }>): string {
  const { linea, carriles, faltan, estaban } = suceso;
  const caen = carriles.length === 1 ? 'cae' : 'caen';
  const inicio = `${mayuscula(nombrarCarriles(carriles))} ${caen} en la línea ${linea}`;
  if (faltan.length === 0) {
    return `${inicio}, y lo que piden está ya en la L2: ${plural(estaban.length, 'sector', 'sectores')} y ningún viaje.`;
  }
  const viajes = `hay que traer ${plural(faltan.length, 'sector', 'sectores')}`;
  if (estaban.length === 0) return `${inicio}: ${viajes}.`;
  return `${inicio}: ${viajes}, porque ${estaban.length === 1 ? 'el otro está' : `los otros ${estaban.length} están`} ya en la L2.`;
}

function contarViaje(suceso: Extract<SucesoDeAccesos, { tipo: 'viaje' }>): string {
  const { numero, sector, carriles, usados } = suceso;
  const donde = `del sector ${sector % SECTORES_POR_LINEA} de la línea ${lineaDelSector(sector)}`;
  const quien = mayuscula(nombrarCarriles(carriles));
  const usan = carriles.length === 1 ? 'usa' : 'usan';
  const sobran = BYTES_POR_SECTOR - usados;
  const resto = sobran === 0 ? 'los usan todos' : `${usan} ${usados} y sobran ${sobran}`;
  return `Viaje ${numero}: llegan los 32 bytes ${donde}. ${quien} ${resto === 'los usan todos' && carriles.length === 1 ? 'los usa todos' : resto}.`;
}

const ESPERAS = {
  pendientes: 'Antes tienen que llegar los sectores que faltan de la última línea.',
  lineas: 'Antes hay que mirar las líneas que quedan de esta petición.',
  peticiones: 'Esta petición ya está servida. El siguiente warp tiene que lanzar la suya.',
  repeticion: 'La lectura tiene que acabar antes de repetirla.',
  nada: 'Todos los carriles tienen ya su dato y no queda nada que traer.',
} as const;

function narrar(suceso: SucesoDeAccesos): Narracion {
  switch (suceso.tipo) {
    case 'linea-mirada':
      return {
        texto: contarLinea(suceso),
        piezas: [
          'carga',
          ...suceso.faltan.map(idSector),
          ...suceso.servidos.map((carril) => idCarril(suceso.warp, carril)),
        ],
      };
    case 'viaje':
      return {
        texto: contarViaje(suceso),
        piezas: [
          'carga',
          `viaje-${suceso.numero}`,
          idSector(suceso.sector),
          ...suceso.carriles.map((carril) => idCarril(suceso.warp, carril)),
        ],
      };
    case 'lanzada':
      return {
        texto: `Lanza su carga ${nombrarPeticion(suceso.peticion)}: el carril 0 pide el byte ${suceso.peticion.direcciones[0] ?? 0}.`,
        piezas: [
          `warp-${suceso.peticion.warp}`,
          ...suceso.peticion.direcciones.map((_, carril) => idCarril(suceso.peticion.warp, carril)),
        ],
      };
    case 'servida': {
      const traidos = suceso.viajes * BYTES_POR_SECTOR;
      const ahorro = suceso.pedidos - suceso.viajes;
      const total = `La lectura termina con ${plural(suceso.viajes, 'viaje', 'viajes')}: ${traidos} bytes traídos y ${suceso.usados} usados.`;
      return {
        texto:
          ahorro === 0
            ? total
            : `${total} ${ahorro === 1 ? 'Otro sector pedido estaba' : `Otros ${ahorro} sectores pedidos estaban`} ya en la L2.`,
        piezas: ['carga'],
      };
    }
    case 'otra-vez':
      return {
        texto: `La misma lectura empieza otra vez, y en la L2 siguen los ${plural(suceso.enLaL2, 'sector', 'sectores')} que trajo la anterior.`,
      };
    case 'nueva-lectura':
      return {
        texto: contarLectura(suceso.lectura, suceso.warps),
        piezas: suceso.cambiados.map((carril) => idCarril(0, carril)),
      };
    case 'pintado': {
      const sector = sectorDe(suceso.direccion);
      const sola = suceso.quedaSola ? ' De la lectura queda solo esta carga.' : '';
      const otraVez = suceso.empezada ? ' Se empieza de nuevo, con la L2 vacía.' : '';
      return {
        texto: `El carril ${suceso.carril} pide ahora el byte ${suceso.direccion}, que está en el sector ${sector % SECTORES_POR_LINEA} de la línea ${lineaDelSector(sector)}.${sola}${otraVez}`,
        piezas: [idCarril(0, suceso.carril), ...suceso.cambian],
      };
    }
    case 'ya-lo-pedia':
      return { texto: `El carril ${suceso.carril} ya pide el byte ${suceso.direccion}.` };
    case 'espera':
      return { texto: ESPERAS[suceso.motivo] };
    case 'rechazado':
      return { texto: suceso.motivo };
  }
}

function describir(accion: AccionDeAccesos, estado: EstadoDeAccesos): string {
  switch (accion.tipo) {
    case 'mirar-linea': {
      const pedida = estado.pendientes.length > 0 ? undefined : lineasDe(estado)[estado.miradas];
      return pedida === undefined
        ? 'No queda ninguna línea que mirar'
        : `El warp junta a los carriles que caen en la línea ${pedida.linea}`;
    }
    case 'traer-sector': {
      const [sector] = estado.pendientes;
      return sector === undefined
        ? 'No falta ningún sector'
        : `Viaja el sector ${sector % SECTORES_POR_LINEA} de la línea ${lineaDelSector(sector)}`;
    }
    case 'lanzar': {
      const siguiente = estado.peticiones[estado.actual + 1];
      return siguiente === undefined
        ? 'No queda ninguna carga que lanzar'
        : `Lanza su carga ${nombrarPeticion(siguiente)}`;
    }
    case 'terminar':
      return 'La lectura sigue hasta el final';
    case 'repetir':
      return 'Los mismos warps vuelven a leer lo mismo';
    case 'leer':
      return rechazo(accion.lectura) === null && rechazoDeWarps(accion.warps) === null
        ? contarLectura(accion.lectura, accion.warps).slice(0, -1)
        : 'Una lectura que el modelo no puede hacer';
    case 'pintar':
      return `El carril ${accion.carril} pasa a pedir el byte ${accion.direccion}`;
  }
}

function resumir(origen: Origen): string {
  switch (origen.tipo) {
    case 'paso':
      return `Paso ${origen.paso}, ${origen.bytes} bytes por carril`;
    case 'particulas':
      return `${plural(origen.campos, 'campo', 'campos')} de una partícula, ${origen.disposicion === 'structs' ? 'en structs' : 'en vectores'}`;
    case 'azar':
      return `Al azar en ${origen.kibibytes} KiB`;
    case 'a-mano':
      return 'Direcciones puestas a mano';
  }
}

function examinarCarga(estado: EstadoDeAccesos): PiezaViva {
  const viajes = estado.traidos.length;
  const usados = usadosDeLoTraido(estado);
  const traidos = viajes * BYTES_POR_SECTOR;
  const terminada = accionSiguiente(estado) === null;
  const enElBus: Cifra = {
    nombre: 'Lo que ocupa el bus, contando sectores',
    valor: `${decimal(viajes * CICLOS_POR_SECTOR, 1)} ciclos`,
    categoria: 'implementacion',
    matiz:
      'a 1,04 ciclos de la memoria por sector, medidos en una RTX 4070 Laptop con 32 sectores por warp; con menos de siete, o muy separados, tarda más',
  };
  return {
    id: 'carga',
    padre: null,
    nombre: 'La lectura',
    valor: resumir(estado.origen),
    explicacion: `Atiende ${nombrarPeticion(peticionActual(estado)).replace(/^el/u, 'al')}. Cada carril pide su dato y la memoria solo sabe traer sectores enteros de 32 bytes.`,
    cifras: [
      { nombre: 'Sectores pedidos', valor: String(estado.pedidos), categoria: 'implementacion' },
      { nombre: 'Viajes a la memoria', valor: String(viajes), categoria: 'implementacion' },
      { nombre: 'Bytes traídos', valor: String(traidos), categoria: 'implementacion' },
      { nombre: 'Bytes usados', valor: String(usados), categoria: 'implementacion' },
      ...(viajes === 0
        ? []
        : [
            {
              nombre: 'Aprovechado',
              valor: `${decimal((100 * usados) / traidos, 1)} %`,
              categoria: 'implementacion',
            } satisfies Cifra,
          ]),
      ...(terminada && viajes > 0 ? [enElBus] : []),
    ],
    partes: [],
    relaciones: [
      {
        tipo: 'describe',
        hacia: `warp-${peticionActual(estado).warp}`,
        explicacion: 'Dice qué byte pide cada carril.',
      },
    ],
  };
}

/** Los warps de la lectura, en orden. */
const warpsDe = ({ peticiones }: EstadoDeAccesos): readonly number[] => [
  ...new Set(peticiones.map(({ warp }) => warp)),
];

/** Los carriles de un warp que ya tienen lo último que han pedido. */
function servidosDe(estado: EstadoDeAccesos, warp: number): number {
  const peticion = peticionDe(estado, warp);
  if (peticion === null) return 0;
  return peticion === peticionActual(estado) ? CARRILES - carrilesQueEsperan(estado).length : CARRILES;
}

function examinarWarp(estado: EstadoDeAccesos, warp: number): PiezaViva | null {
  if (!warpsDe(estado).includes(warp)) return null;
  const peticion = peticionDe(estado, warp);
  return {
    id: `warp-${warp}`,
    padre: null,
    nombre: `Warp ${warp}`,
    valor:
      peticion === null
        ? 'No ha lanzado su carga'
        : `${servidosDe(estado, warp)} de ${CARRILES} carriles con su dato`,
    explicacion:
      'Sus 32 carriles ejecutan a la vez la misma carga, cada uno con su dirección. El warp no puede usar lo que lee hasta que ha llegado todo.',
    partes: Array.from({ length: CARRILES }, (_, carril) => idCarril(warp, carril)),
    relaciones: [],
  };
}

function examinarCarril(estado: EstadoDeAccesos, warp: number, carril: number): PiezaViva | null {
  if (!warpsDe(estado).includes(warp) || carril >= CARRILES) return null;
  const ficha = {
    id: idCarril(warp, carril),
    padre: `warp-${warp}`,
    nombre: `Carril ${carril} del warp ${warp}`,
  };
  const peticion = peticionDe(estado, warp);
  if (peticion === null) {
    return {
      ...ficha,
      valor: 'Todavía no pide nada',
      explicacion: `El warp ${warp} lanza su carga cuando el anterior tiene la suya.`,
      partes: [],
      relaciones: [],
    };
  }
  const { bytes, direcciones } = peticion;
  const direccion = direcciones[carril] ?? 0;
  const sector = sectorDe(direccion);
  const espera = peticion === peticionActual(estado) && carrilesQueEsperan(estado).includes(carril);
  const companeros = direcciones.filter((otra) => sectorDe(otra) === sector).length - 1;
  const comparte =
    companeros === 0
      ? 'Ningún otro carril de su warp usa ese sector.'
      : `${companeros === 1 ? 'Otro carril' : `Otros ${companeros} carriles`} de su warp ${companeros === 1 ? 'usa' : 'usan'} el mismo sector.`;
  return {
    ...ficha,
    valor: `${espera ? 'Espera' : 'Tiene'} ${bytes} bytes desde ${hexadecimal(direccion)}`,
    explicacion: `Su dato empieza en el byte ${direccion}, dentro del sector ${sector % SECTORES_POR_LINEA} de la línea ${lineaDelSector(sector)}. ${comparte}`,
    partes: [],
    relaciones: [{ tipo: 'necesita', hacia: idSector(sector), explicacion: 'Su dato está en ese sector.' }],
  };
}

/** Las líneas que toca alguna petición de la lectura, de menor a mayor. */
const lineasTocadas = ({ peticiones }: EstadoDeAccesos): readonly number[] =>
  [
    ...new Set(
      peticiones.flatMap(({ direcciones }) =>
        direcciones.map((direccion) => lineaDelSector(sectorDe(direccion))),
      ),
    ),
  ].sort((una, otra) => una - otra);

const tocaLaLinea = ({ peticiones }: EstadoDeAccesos, linea: number): boolean =>
  peticiones.some(({ direcciones }) =>
    direcciones.some((direccion) => lineaDelSector(sectorDe(direccion)) === linea),
  );

const sectoresDeLinea = (linea: number): readonly number[] =>
  Array.from({ length: SECTORES_POR_LINEA }, (_, sector) => linea * SECTORES_POR_LINEA + sector);

function examinarLinea(estado: EstadoDeAccesos, linea: number): PiezaViva | null {
  if (!tocaLaLinea(estado, linea)) return null;
  const sectores = sectoresDeLinea(linea);
  const traidos = sectores.filter((sector) => estado.traidos.includes(sector)).length;
  const pendientes = sectores.filter((sector) => estado.pendientes.includes(sector)).length;
  return {
    id: `linea-${linea}`,
    padre: 'memoria-global',
    nombre: `Línea ${linea}`,
    valor: `${traidos} de 4 sectores traídos`,
    explicacion:
      pendientes === 0
        ? `Son los bytes ${linea * BYTES_POR_LINEA} a ${(linea + 1) * BYTES_POR_LINEA - 1}. Puede viajar un sector sin que viajen los otros tres.`
        : `Son los bytes ${linea * BYTES_POR_LINEA} a ${(linea + 1) * BYTES_POR_LINEA - 1}. ${pendientes === 1 ? 'Queda 1 sector' : `Quedan ${pendientes} sectores`} por llegar.`,
    categoria: 'implementacion',
    partes: sectores.map(idSector),
    relaciones: [],
  };
}

function examinarSector(estado: EstadoDeAccesos, sector: number): PiezaViva | null {
  if (!tocaLaLinea(estado, lineaDelSector(sector))) return null;
  const viaje = estado.traidos.indexOf(sector) + 1;
  const pendiente = estado.pendientes.includes(sector);
  const usados = bytesUsados(estado, sector);
  const carriles = warpsDe(estado).flatMap((warp) =>
    (peticionDe(estado, warp)?.direcciones ?? []).flatMap((direccion, carril) =>
      sectorDe(direccion) === sector ? [idCarril(warp, carril)] : [],
    ),
  );
  let valor = 'En la memoria';
  if (pendiente) valor = 'Pedido, sin llegar';
  else if (viaje > 0) valor = `Traído en el viaje ${viaje}`;
  return {
    id: idSector(sector),
    padre: `linea-${lineaDelSector(sector)}`,
    nombre: `Sector ${sector % SECTORES_POR_LINEA} de la línea ${lineaDelSector(sector)}`,
    valor,
    explicacion:
      usados === 0
        ? 'Hasta ahora ningún carril pide nada de este sector.'
        : `De sus 32 bytes, los warps han pedido ${usados}.`,
    cifras: [{ nombre: 'Bytes pedidos', valor: `${usados} de 32`, categoria: 'implementacion' }],
    partes: [],
    relaciones: [
      ...carriles.map((carril): RelacionViva => ({
        tipo: 'alimenta',
        hacia: carril,
        explicacion: 'Tiene el dato que pide.',
      })),
      ...(viaje > 0
        ? [
            {
              tipo: 'copia',
              hacia: 'l2',
              explicacion: 'Al viajar deja una copia en la L2, y quien lo pida después la usa.',
            } satisfies RelacionViva,
          ]
        : []),
    ],
  };
}

function examinarViaje(estado: EstadoDeAccesos, numero: number): PiezaViva | null {
  const sector = estado.traidos[numero - 1];
  if (sector === undefined) return null;
  const usados = bytesUsados(estado, sector);
  return {
    id: `viaje-${numero}`,
    padre: 'viajes',
    nombre: `Viaje ${numero}`,
    valor: `${usados} de 32 bytes usados`,
    explicacion: `Trajo el sector ${sector % SECTORES_POR_LINEA} de la línea ${lineaDelSector(sector)}, entero, para que los warps usaran ${usados} de sus 32 bytes.`,
    partes: [],
    relaciones: [{ tipo: 'copia', hacia: idSector(sector), explicacion: 'Es el sector que trajo.' }],
  };
}

const NUMERO = /^(0|[1-9]\d*)$/u;

/** Un warp, uno de sus carriles, una línea, uno de sus sectores o un viaje: `warp-0/carril-3`, `linea-2`. */
function examinarParte(estado: EstadoDeAccesos, id: IdPieza): PiezaViva | null {
  const [cabeza = '', cola] = id.split('/');
  const [clase, numero = ''] = cabeza.split(/-(?=\d+$)/u);
  if (!NUMERO.test(numero)) return null;
  const valor = Number(numero);
  if (cola !== undefined) {
    const sector = /^sector-([0-3])$/u.exec(cola)?.[1];
    if (clase === 'linea' && sector !== undefined) {
      return examinarSector(estado, valor * SECTORES_POR_LINEA + Number(sector));
    }
    const carril = /^carril-(0|[1-9]\d*)$/u.exec(cola)?.[1];
    return clase === 'warp' && carril !== undefined ? examinarCarril(estado, valor, Number(carril)) : null;
  }
  if (clase === 'warp') return examinarWarp(estado, valor);
  if (clase === 'linea') return examinarLinea(estado, valor);
  return clase === 'viaje' ? examinarViaje(estado, valor) : null;
}

function examinar(estado: EstadoDeAccesos, id: IdPieza): PiezaViva | null {
  switch (id) {
    case 'carga':
      return examinarCarga(estado);
    case 'memoria-global':
      return {
        id,
        padre: null,
        nombre: 'Memoria global',
        valor: plural(lineasTocadas(estado).length, 'línea tocada', 'líneas tocadas'),
        explicacion:
          'Aquí salen solo las líneas de 128 bytes que toca esta lectura. Cada una está partida en cuatro sectores de 32.',
        categoria: 'implementacion',
        partes: lineasTocadas(estado).map((linea) => `linea-${linea}`),
        relaciones: [],
      };
    case 'l2':
      return {
        id,
        padre: null,
        nombre: 'Caché L2',
        valor: `${plural(estado.traidos.length, 'sector', 'sectores')} de esta lectura`,
        explicacion:
          'Guarda una copia de cada sector que ha viajado. La comparten todos los warps, así que un sector que trajo uno le sirve a otro.',
        categoria: 'implementacion',
        partes: [],
        relaciones: [],
      };
    case 'viajes':
      return {
        id,
        padre: null,
        nombre: 'Viajes',
        valor: `${estado.traidos.length} hechos`,
        explicacion: 'Cada viaje trae un sector entero de la memoria global, se use mucho o poco.',
        partes: estado.traidos.map((_, posicion) => `viaje-${posicion + 1}`),
        relaciones: [],
      };
    default:
      return examinarParte(estado, id);
  }
}

export const motorDeAccesos: MotorDeAccesos = {
  id: 'lab12/accesos',
  iniciar: ({ lectura, warps, semilla }) => {
    const { peticiones, azar } = preparar(lectura, warps, crearAzar(semilla));
    return empezar({ traidos: [], viajesAnteriores: 0 }, lectura, peticiones, azar);
  },
  reducir,
  siguiente: accionSiguiente,
  describir,
  reloj: {
    momento: ({ viajesAnteriores, traidos }) => viajesAnteriores + traidos.length,
    describir: (viajes) => plural(viajes, 'viaje', 'viajes'),
  },
  narrar,
  piezas: (estado) => [
    'carga',
    ...warpsDe(estado).map((warp): IdPieza => `warp-${warp}`),
    'memoria-global',
    'l2',
    'viajes',
  ],
  examinar,
  invariantes: [
    {
      nombre: 'un sector que ya está en la L2 no vuelve a viajar',
      seCumple: ({ traidos, pendientes }) =>
        new Set([...traidos, ...pendientes]).size === traidos.length + pendientes.length,
    },
    {
      nombre: 'solo viajan sectores que ha pedido algún carril',
      seCumple: (estado) => {
        const pedidos = new Set(pedidasDe(estado).flatMap(({ direcciones }) => direcciones.map(sectorDe)));
        return [...estado.traidos, ...estado.pendientes].every((sector) => pedidos.has(sector));
      },
    },
    {
      nombre: 'un carril tiene su dato solo si su sector ha llegado',
      seCumple: (estado) => {
        const esperan = new Set(carrilesQueEsperan(estado));
        return peticionActual(estado).direcciones.every(
          (direccion, carril) => esperan.has(carril) || estado.traidos.includes(sectorDe(direccion)),
        );
      },
    },
    {
      nombre: 'una petición nunca hace más viajes que carriles tiene el warp',
      seCumple: ({ traidos, lanzadas }) => traidos.length <= CARRILES * lanzadas,
    },
  ],
};
