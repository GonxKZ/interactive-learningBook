/**
 * Copias de un mismo programa que comparten una tabla, dentro de un grupo de control. El lector las abre, las
 * cierra y las hace escribir, y compara lo que pasa con lo que decía cada cuenta.
 */
import type { Motor, Narracion, PiezaViva } from '#dominio/laboratorios/nucleo/motor.ts';
import {
  MIB_POR_TROZO,
  cuantosVen,
  cuentaDelGrupo,
  cuentasDe,
  disponible,
  libre,
  ocupada,
} from './cuentas.ts';
import type { Cuentas, Maquina, Proceso } from './cuentas.ts';

export interface Configuracion {
  readonly total: number;
  readonly sistema: number;
  /** El máximo del grupo de control, si lo tiene. */
  readonly maximo: number | null;
  /** En cuántos trozos de 10 MiB está repartida la tabla. */
  readonly trozos: number;
  readonly propia: number;
  /** Cuántas copias hay abiertas al empezar. */
  readonly copias: number;
  readonly cache: number;
  /** Lo que ocurre si nadie interviene. */
  readonly guion: readonly Accion[];
}

export type Accion =
  | { readonly tipo: 'abrir' }
  | { readonly tipo: 'cerrar'; readonly proceso: number }
  | { readonly tipo: 'escribir'; readonly proceso: number; readonly trozo: number }
  | { readonly tipo: 'leer'; readonly mib: number }
  | { readonly tipo: 'maximo'; readonly mib: number | null };

export interface Estado extends Maquina {
  readonly maximo: number | null;
  readonly partes: number;
  readonly procesosCreados: number;
  readonly trozosCreados: number;
  readonly pendientes: readonly Accion[];
}

export type Suceso =
  | {
      readonly tipo: 'abre';
      readonly proceso: number;
      readonly de: number | null;
      readonly gastada: number;
      readonly expulsados: number;
    }
  | {
      readonly tipo: 'cierra';
      readonly proceso: number;
      readonly liberada: number;
      readonly antes: Cuentas;
    }
  | {
      readonly tipo: 'escribe';
      readonly proceso: number;
      readonly trozo: number;
      readonly nuevo: number;
      readonly viejo: number;
      readonly expulsados: number;
    }
  | { readonly tipo: 'escribe-en-lo-suyo'; readonly proceso: number; readonly trozo: number }
  | { readonly tipo: 'no-cabe'; readonly hacen: number; readonly quedan: number }
  | { readonly tipo: 'no-esta'; readonly proceso: number }
  | { readonly tipo: 'sin-trozo' | 'sin-leer' | 'mismo-maximo' }
  | { readonly tipo: 'lee'; readonly mib: number; readonly guardados: number; readonly expulsados: number }
  | { readonly tipo: 'nuevo-maximo'; readonly mib: number | null; readonly expulsados: number }
  | {
      readonly tipo: 'mata';
      readonly proceso: number;
      readonly residente: number;
      readonly liberada: number;
    };

interface Resultado {
  readonly estado: Estado;
  readonly sucesos: readonly Suceso[];
}

const sinCambios = (estado: Estado, suceso: Suceso): Resultado => ({ estado, sucesos: [suceso] });

function iniciar(configuracion: Configuracion): Estado {
  const { total, sistema, maximo, trozos, propia, copias, cache, guion } = configuracion;
  const tabla = Array.from({ length: trozos }, (_, trozo) => trozo + 1);
  return {
    total,
    sistema,
    maximo,
    propia,
    cache,
    partes: trozos,
    procesos: Array.from({ length: copias }, (_, n) => ({ n: n + 1, trozos: tabla })),
    procesosCreados: copias,
    trozosCreados: copias === 0 ? 0 : trozos,
    pendientes: guion,
  };
}

/** Lo que aún pueden gastar los programas, contando con que los archivos dejen su sitio. */
const quedanPara = (estado: Estado): number =>
  Math.min(disponible(estado), (estado.maximo ?? Infinity) - ocupada(estado));

/** Quita archivos de la memoria hasta que el grupo quepa en su máximo y en la máquina. */
function hacerSitio(estado: Estado): { readonly estado: Estado; readonly expulsados: number } {
  const cache = Math.max(0, Math.min(estado.cache, quedanPara(estado)));
  return { estado: { ...estado, cache }, expulsados: estado.cache - cache };
}

function abrir(estado: Estado): Resultado {
  const [madre] = estado.procesos;
  const gastada = estado.propia + (madre === undefined ? estado.partes * MIB_POR_TROZO : 0);
  const quedan = quedanPara(estado);
  if (gastada > quedan) return sinCambios(estado, { tipo: 'no-cabe', hacen: gastada, quedan });
  const n = estado.procesosCreados + 1;
  const nuevos = Array.from({ length: estado.partes }, (_, trozo) => estado.trozosCreados + trozo + 1);
  const copia: Proceso = { n, trozos: madre?.trozos ?? nuevos };
  const conSitio = hacerSitio({
    ...estado,
    procesos: [...estado.procesos, copia],
    procesosCreados: n,
    trozosCreados: estado.trozosCreados + (madre === undefined ? nuevos.length : 0),
  });
  return {
    estado: conSitio.estado,
    sucesos: [{ tipo: 'abre', proceso: n, de: madre?.n ?? null, gastada, expulsados: conSitio.expulsados }],
  };
}

function cerrar(estado: Estado, proceso: number): Resultado {
  const antes = cuentasDe(estado, proceso);
  if (antes === null) return sinCambios(estado, { tipo: 'no-esta', proceso });
  const despues = { ...estado, procesos: estado.procesos.filter(({ n }) => n !== proceso) };
  const liberada = disponible(despues) - disponible(estado);
  return { estado: despues, sucesos: [{ tipo: 'cierra', proceso, liberada, antes }] };
}

function escribir(estado: Estado, n: number, parte: number): Resultado {
  const proceso = estado.procesos.find((uno) => uno.n === n);
  if (proceso === undefined) return sinCambios(estado, { tipo: 'no-esta', proceso: n });
  const viejo = proceso.trozos[parte];
  if (viejo === undefined) return sinCambios(estado, { tipo: 'sin-trozo' });
  if (cuantosVen(estado, viejo) === 1) {
    return sinCambios(estado, { tipo: 'escribe-en-lo-suyo', proceso: n, trozo: viejo });
  }
  const quedan = quedanPara(estado);
  if (MIB_POR_TROZO > quedan) return sinCambios(estado, { tipo: 'no-cabe', hacen: MIB_POR_TROZO, quedan });
  const nuevo = estado.trozosCreados + 1;
  const trozos = proceso.trozos.map((trozo) => (trozo === viejo ? nuevo : trozo));
  const conSitio = hacerSitio({
    ...estado,
    procesos: estado.procesos.map((uno) => (uno.n === n ? { ...uno, trozos } : uno)),
    trozosCreados: nuevo,
  });
  return {
    estado: conSitio.estado,
    sucesos: [{ tipo: 'escribe', proceso: n, trozo: parte, nuevo, viejo, expulsados: conSitio.expulsados }],
  };
}

function leer(estado: Estado, mib: number): Resultado {
  if (mib <= 0) return sinCambios(estado, { tipo: 'sin-leer' });
  const conSitio = hacerSitio({ ...estado, cache: estado.cache + mib });
  const { cache } = conSitio.estado;
  return {
    estado: conSitio.estado,
    sucesos: [{ tipo: 'lee', mib, guardados: cache, expulsados: conSitio.expulsados }],
  };
}

/** Mata copias hasta que el grupo quepa. Todas tienen la misma memoria residente, y cae la más reciente. */
function matarHastaQueQuepa(estado: Estado): Resultado {
  let actual = estado;
  const sucesos: Suceso[] = [];
  while (quedanPara(actual) < 0) {
    const victima = actual.procesos.at(-1);
    if (victima === undefined) break;
    const residente = cuentasDe(actual, victima.n)?.residente ?? 0;
    const despues = { ...actual, procesos: actual.procesos.slice(0, -1) };
    sucesos.push({
      tipo: 'mata',
      proceso: victima.n,
      residente,
      liberada: disponible(despues) - disponible(actual),
    });
    actual = despues;
  }
  return { estado: actual, sucesos };
}

function ponerMaximo(estado: Estado, mib: number | null): Resultado {
  if (mib === estado.maximo) return sinCambios(estado, { tipo: 'mismo-maximo' });
  const conSitio = hacerSitio({ ...estado, maximo: mib });
  const vivos = matarHastaQueQuepa(conSitio.estado);
  return {
    estado: vivos.estado,
    sucesos: [{ tipo: 'nuevo-maximo', mib, expulsados: conSitio.expulsados }, ...vivos.sucesos],
  };
}

function aplicar(estado: Estado, accion: Accion): Resultado {
  switch (accion.tipo) {
    case 'abrir':
      return abrir(estado);
    case 'cerrar':
      return cerrar(estado, accion.proceso);
    case 'escribir':
      return escribir(estado, accion.proceso, accion.trozo);
    case 'leer':
      return leer(estado, accion.mib);
    case 'maximo':
      return ponerMaximo(estado, accion.mib);
  }
}

const sonIguales = (una: Accion, otra: Accion | undefined): boolean =>
  otra !== undefined &&
  Object.keys(una).length === Object.keys(otra).length &&
  Object.entries(una).every(
    ([clave, valor]) => new Map<string, unknown>(Object.entries(otra)).get(clave) === valor,
  );

/** Lo que el lector hace por su cuenta no gasta el guion. Un paso del guion se gasta aunque ya no proceda. */
function reducir(estado: Estado, accion: Accion): Resultado {
  const [toca, ...resto] = estado.pendientes;
  const resultado = aplicar(estado, accion);
  if (!sonIguales(accion, toca)) return resultado;
  return { ...resultado, estado: { ...resultado.estado, pendientes: resto } };
}

/** Un número de MiB como se escribe en español, con un decimal si hace falta. */
const enMib = (mib: number): string => {
  const decimas = Math.round(mib * 10);
  const entera = String(Math.trunc(decimas / 10));
  return `${decimas % 10 === 0 ? entera : `${entera},${decimas % 10}`} MiB`;
};

function describir(accion: Accion): string {
  switch (accion.tipo) {
    case 'abrir':
      return 'Se abre otra copia del programa';
    case 'cerrar':
      return `Se cierra la copia ${accion.proceso}`;
    case 'escribir':
      return `La copia ${accion.proceso} escribe en el trozo ${accion.trozo + 1} de su tabla`;
    case 'leer':
      return `El programa lee ${enMib(accion.mib)} de archivos`;
    case 'maximo':
      return accion.mib === null
        ? 'Se quita el máximo del grupo'
        : `Se pone un máximo de ${enMib(accion.mib)} al grupo`;
  }
}

const trasExpulsar = (expulsados: number): string =>
  expulsados === 0 ? '' : ` Para hacer sitio, el sistema olvida ${enMib(expulsados)} de archivos.`;

const conArchivos = (piezas: readonly string[], expulsados: number): readonly string[] =>
  expulsados === 0 ? [...piezas, 'grupo'] : [...piezas, 'grupo', 'archivos'];

function narrar(suceso: Suceso): Narracion {
  switch (suceso.tipo) {
    case 'abre': {
      const origen =
        suceso.de === null
          ? `Carga la tabla entera y gasta ${enMib(suceso.gastada)}.`
          : `Comparte la tabla de la copia ${suceso.de} y gasta ${enMib(suceso.gastada)}, lo que es solo suyo.`;
      return {
        texto: `La copia ${suceso.proceso} arranca. ${origen}${trasExpulsar(suceso.expulsados)}`,
        piezas: conArchivos([`proceso-${suceso.proceso}`, 'maquina'], suceso.expulsados),
      };
    }
    case 'cierra':
      return {
        texto: `La copia ${suceso.proceso} termina y quedan disponibles ${enMib(suceso.liberada)} más. Su memoria única decía ${enMib(suceso.antes.unica)}, la proporcional ${enMib(suceso.antes.proporcional)} y la residente ${enMib(suceso.antes.residente)}.`,
        piezas: [`proceso-${suceso.proceso}`, 'maquina', 'grupo'],
      };
    case 'escribe':
      return {
        texto: `La copia ${suceso.proceso} escribe en un trozo que compartía. El sistema le da uno para ella sola, y los demás siguen viendo el de antes.${trasExpulsar(suceso.expulsados)}`,
        piezas: conArchivos(
          [`proceso-${suceso.proceso}`, `trozo-${suceso.nuevo}`, `trozo-${suceso.viejo}`],
          suceso.expulsados,
        ),
      };
    case 'escribe-en-lo-suyo':
      return {
        texto: `La copia ${suceso.proceso} ya era la única que veía ese trozo. Escribe en él y no gasta nada más.`,
      };
    case 'no-cabe':
      return {
        texto: `Hacen falta ${enMib(suceso.hacen)} y quedan ${enMib(suceso.quedan)}, aunque se olviden todos los archivos. En un sistema de verdad moriría algún proceso, y aquí la operación no se hace.`,
      };
    case 'no-esta':
      return { texto: `No hay ninguna copia ${suceso.proceso} abierta.` };
    case 'sin-trozo':
      return { texto: 'La tabla no tiene ese trozo.' };
    case 'sin-leer':
      return { texto: 'No hay nada que leer.' };
    case 'mismo-maximo':
      return { texto: 'El grupo ya estaba así.' };
    case 'lee':
      return {
        texto: `El programa lee ${enMib(suceso.mib)}. El sistema guarda lo leído por si alguien lo vuelve a pedir, y el grupo tiene ahora ${enMib(suceso.guardados)} de archivos.${suceso.expulsados === 0 ? '' : ` Los ${enMib(suceso.expulsados)} más antiguos han dejado su sitio.`}`,
        piezas: ['archivos', 'grupo', 'maquina'],
      };
    case 'nuevo-maximo':
      return {
        texto:
          suceso.mib === null
            ? 'El grupo se queda sin máximo. Solo lo limita la memoria de la máquina.'
            : `El grupo no podrá pasar de ${enMib(suceso.mib)}.${trasExpulsar(suceso.expulsados)}`,
        piezas: suceso.expulsados === 0 ? ['grupo'] : ['grupo', 'archivos', 'maquina'],
      };
    case 'mata':
      return {
        texto: `No cabe ni olvidando los archivos. El sistema mata la copia ${suceso.proceso}, que tenía ${enMib(suceso.residente)} residentes, y recupera ${enMib(suceso.liberada)}.`,
        piezas: [`proceso-${suceso.proceso}`, 'grupo', 'maquina'],
      };
  }
}

const cifra = (nombre: string, mib: number): { nombre: string; valor: string; categoria: 'ilustracion' } => ({
  nombre,
  valor: enMib(mib),
  categoria: 'ilustracion',
});

const trozosVivos = ({ procesos }: Estado): readonly number[] =>
  [...new Set(procesos.flatMap(({ trozos }) => trozos))].sort((uno, otro) => uno - otro);

function examinarMaquina(estado: Estado): PiezaViva {
  return {
    id: 'maquina',
    padre: null,
    nombre: 'La máquina',
    valor: `${enMib(disponible(estado))} disponibles`,
    explicacion:
      'La memoria libre es la que no usa nadie. La disponible suma además la de los archivos ya leídos, que se puede recuperar en cuanto haga falta.',
    cifras: [
      cifra('Total', estado.total),
      cifra('Libre (MemFree)', libre(estado)),
      cifra('Disponible (MemAvailable)', disponible(estado)),
    ],
    partes: ['grupo'],
    relaciones: [],
  };
}

function examinarGrupo(estado: Estado): PiezaViva {
  return {
    id: 'grupo',
    padre: 'maquina',
    nombre: 'El grupo de control',
    valor: `${enMib(cuentaDelGrupo(estado))}${estado.maximo === null ? ', sin máximo' : ` de ${enMib(estado.maximo)}`}`,
    explicacion:
      'Suma lo que gastan sus procesos, cada trozo una sola vez, y los archivos que han leído. Es lo que se compara con el máximo.',
    cifras: [cifra('Programas (anon)', ocupada(estado)), cifra('Archivos (file)', estado.cache)],
    termino: 'grupo-de-control',
    partes: [
      ...estado.procesos.map(({ n }) => `proceso-${n}`),
      ...trozosVivos(estado).map((trozo) => `trozo-${trozo}`),
      'archivos',
    ],
    relaciones: [],
  };
}

function examinarArchivos(estado: Estado): PiezaViva {
  return {
    id: 'archivos',
    padre: 'grupo',
    nombre: 'Archivos leídos',
    valor: enMib(estado.cache),
    explicacion:
      'La caché de páginas. Se apunta al grupo que la trajo, aunque el proceso que leyó el archivo ya no exista. Es lo primero que el sistema suelta cuando falta sitio.',
    termino: 'cache-de-paginas',
    partes: [],
    relaciones: [],
  };
}

function examinarProceso(estado: Estado, n: number): PiezaViva | null {
  const cuentas = cuentasDe(estado, n);
  const proceso = estado.procesos.find((uno) => uno.n === n);
  if (cuentas === null || proceso === undefined) return null;
  return {
    id: `proceso-${n}`,
    padre: 'grupo',
    nombre: `Copia ${n}`,
    valor: `${enMib(cuentas.residente)} residentes`,
    explicacion:
      'La residente cuenta entero todo lo que ve. La proporcional divide cada trozo entre quienes lo ven. La única cuenta solo lo que no ve nadie más.',
    cifras: [
      cifra('Residente (Rss)', cuentas.residente),
      cifra('Proporcional (Pss)', cuentas.proporcional),
      cifra('Única (Private)', cuentas.unica),
    ],
    termino: 'proceso',
    partes: [],
    relaciones: proceso.trozos.map((trozo) => ({
      tipo: 'apunta',
      hacia: `trozo-${trozo}`,
      explicacion:
        cuantosVen(estado, trozo) === 1 ? 'Solo lo ve esta copia.' : 'Lo comparte con otras copias.',
    })),
  };
}

function examinarTrozo(estado: Estado, trozo: number): PiezaViva | null {
  const cuantos = cuantosVen(estado, trozo);
  if (cuantos === 0) return null;
  return {
    id: `trozo-${trozo}`,
    padre: 'grupo',
    nombre: `Un trozo de la tabla`,
    valor: cuantos === 1 ? 'lo ve un proceso' : `lo ven ${cuantos} procesos`,
    explicacion:
      cuantos === 1
        ? 'Son 10 MiB de memoria física que se liberarán cuando ese proceso termine.'
        : `Son 10 MiB de memoria física, una sola vez. A cada proceso le suman 10 en la residente, ${enMib(MIB_POR_TROZO / cuantos)} en la proporcional y nada en la única.`,
    partes: [],
    relaciones: [],
  };
}

const PREGUNTAS = ['cerrar', 'entre-todas', 'otra-mas', 'cuantas-caben'];

const hayQue = (estado: Estado): number =>
  estado.propia + (estado.procesos.length === 0 ? estado.partes * MIB_POR_TROZO : 0);

function cuantasCaben(estado: Estado): number {
  const quedan = quedanPara(estado) - hayQue(estado);
  return quedan < 0 ? 0 : 1 + Math.floor(quedan / estado.propia);
}

function examinarPregunta(estado: Estado, cual: string): PiezaViva | null {
  const ultima = estado.procesos.at(-1);
  const comun = { id: `pregunta-${cual}`, padre: 'preguntas', partes: [], relaciones: [] };
  switch (cual) {
    case 'cerrar':
      return {
        ...comun,
        nombre: '¿Cuánto recupero si cierro una?',
        valor: ultima === undefined ? 'ninguna abierta' : enMib(cuentasDe(estado, ultima.n)?.unica ?? 0),
        explicacion:
          'La memoria única de la copia que vayas a cerrar, la suma de sus campos Private. Aquí, la de la última que se abrió.',
      };
    case 'entre-todas':
      return {
        ...comun,
        nombre: '¿Cuánto gastan entre todas?',
        valor: enMib(ocupada(estado)),
        explicacion:
          'La suma de las proporcionales, porque así cada trozo compartido se cuenta una vez. Sumar residentes lo cuenta tantas veces como copias haya.',
      };
    case 'otra-mas':
      return {
        ...comun,
        nombre: '¿Cuánto costaría otra copia?',
        valor: enMib(hayQue(estado)),
        explicacion:
          'Lo que será solo suyo. Si ya hay dos o más abiertas, es la memoria única de una que no haya escrito en la tabla. La primera paga además la tabla.',
      };
    case 'cuantas-caben': {
      const caben = cuantasCaben(estado);
      return {
        ...comun,
        nombre: '¿Cuántas copias más caben?',
        valor: estado.procesos.length === 0 ? String(caben) : `${caben} más`,
        explicacion:
          'Lo que queda hasta el máximo del grupo o hasta agotar la memoria disponible, dividido entre lo que cuesta cada copia nueva. Los archivos leídos no quitan sitio.',
      };
    }
    default:
      return null;
  }
}

function examinar(estado: Estado, id: string): PiezaViva | null {
  if (id === 'maquina') return examinarMaquina(estado);
  if (id === 'grupo') return examinarGrupo(estado);
  if (id === 'archivos') return examinarArchivos(estado);
  if (id === 'preguntas') {
    return {
      id,
      padre: null,
      nombre: 'Qué quieres saber',
      valor: 'cuatro preguntas',
      explicacion: 'Cada pregunta tiene su cifra. La de al lado contesta a otra cosa.',
      partes: PREGUNTAS.map((cual) => `pregunta-${cual}`),
      relaciones: [],
    };
  }
  const { clase, resto = '' } = /^(?<clase>proceso|trozo|pregunta)-(?<resto>[\w-]+)$/u.exec(id)?.groups ?? {};
  if (clase === 'pregunta') return examinarPregunta(estado, resto);
  if (clase === 'proceso') return examinarProceso(estado, Number(resto));
  if (clase === 'trozo') return examinarTrozo(estado, Number(resto));
  return null;
}

const sumaDe = (estado: Estado, cuenta: keyof Cuentas): number =>
  estado.procesos.reduce((suma, { n }) => suma + (cuentasDe(estado, n)?.[cuenta] ?? 0), 0);

export const motor: Motor<Configuracion, Estado, Accion, Suceso> = {
  id: 'ins-que-numero-mirar',
  iniciar,
  reducir,
  siguiente: ({ pendientes }) => pendientes[0] ?? null,
  describir,
  narrar,
  piezas: () => ['maquina', 'preguntas'],
  examinar,
  invariantes: [
    {
      nombre: 'las memorias proporcionales suman lo que gastan los programas',
      seCumple: (estado) => Math.abs(sumaDe(estado, 'proporcional') - ocupada(estado)) < 1e-6,
    },
    {
      nombre: 'el grupo no pasa de su máximo ni de la memoria de la máquina',
      seCumple: (estado) =>
        libre(estado) >= 0 && (estado.maximo === null || cuentaDelGrupo(estado) <= estado.maximo),
    },
    {
      nombre: 'los archivos leídos nunca ocupan menos que nada',
      seCumple: ({ cache }) => cache >= 0,
    },
  ],
};
