/** Qué va en cada sitio del dibujo de la traducción. Lo que vale cada cosa lo sabe el motor; aquí se coloca. */
import type { IdPieza } from '#dominio/compartido/identificadores.ts';
import { mirarLinea, tieneBit } from '#dominio/laboratorios/lab03/traduccion/arquitecturas.ts';
import type {
  Acceso,
  Fallo,
  IdDeArquitectura,
  Nivel,
} from '#dominio/laboratorios/lab03/traduccion/arquitecturas.ts';
import {
  abiertaPor,
  arquitecturaDe,
  elCamino,
  lineaEn,
  nivelesDeLasTablas,
  reglasDe,
} from '#dominio/laboratorios/lab03/traduccion/consultas.ts';
import { trozosDe, valorDelTrozo } from '#dominio/laboratorios/lab03/traduccion/lector.ts';
import type { Trozo } from '#dominio/laboratorios/lab03/traduccion/lector.ts';
import { mesaDeTraduccion } from '#dominio/laboratorios/lab03/traduccion/mesa.ts';
import { bitLlamado } from '#dominio/laboratorios/lab03/traduccion/piezas.ts';
import { idDeLinea, idDeNiveles, idDeTlb } from '#dominio/laboratorios/lab03/traduccion/textos.ts';
import type {
  EntradaDeTlb,
  EstadoDeTraduccion,
  LineaLeida,
  Tarea,
  Traduccion,
} from '#dominio/laboratorios/lab03/traduccion/tipos.ts';

type Estado = EstadoDeTraduccion;

/** Las cifras de un número en hexadecimal, sin el `0x` que ya lleva la dirección. */
export const cifras = (valor: bigint | number): string => valor.toString(16);

// ── En qué va el acceso ──

/** El acceso que se está mirando, a medias o recién acabado. */
export interface Marcha {
  readonly acceso: Acceso;
  readonly leidas: readonly LineaLeida[];
  /** Lo siguiente que va a mirar el núcleo. `null` si ya ha acabado. */
  readonly toca: Extract<Tarea, { tipo: 'acceder' }>['fase'] | null;
  /** La tabla que toca, si toca una. */
  readonly nivel: number;
  readonly traduccion: Traduccion | null;
  readonly fallo: Fallo | null;
}

export function laMarcha(estado: Estado): Marcha | null {
  const { nucleo, enUnAcceso } = estado.mirada;
  const tarea = estado.nucleos[nucleo]?.tarea ?? null;
  if (!enUnAcceso) return null;
  if (tarea?.tipo === 'acceder') {
    const { orden, leidas, fase, nivel, traduccion } = tarea;
    return { acceso: orden, leidas, toca: fase, nivel, traduccion, fallo: null };
  }
  const hecho = estado.hechos.at(-1);
  if (hecho === undefined) return null;
  const { leidas, fallo, fisica, bits, por } = hecho;
  const traduccion =
    fisica === null || bits === null || por === null
      ? null
      : { fisica, bits, por, marco: Number((fisica >> BigInt(bits)) << BigInt(bits - 12)) };
  return { acceso: hecho, leidas, toca: null, nivel: 0, traduccion, fallo };
}

/** La TLB que ha dado la traducción, si ha sido una. */
export const tlbQueLoSabia = (marcha: Marcha | null): 1 | 2 | null => {
  const por = marcha?.traduccion?.por ?? 'tablas';
  if (por === 'tablas') return null;
  return por === 'tlb1' ? 1 : 2;
};

// ── La dirección ──

export type SitioDeTrozo = 'tira' | 'linea' | 'marco';

export interface TrozoDibujado {
  readonly trozo: Trozo;
  /** De más peso a menos. */
  readonly bits: readonly boolean[];
  readonly escrito: string;
  readonly sitio: SitioDeTrozo;
}

/** Dónde está cada trozo: en la tira, en la línea que ha elegido o junto al marco. */
function sitioDe(trozo: Trozo, nivel: number, marcha: Marcha | null): SitioDeTrozo {
  if (marcha === null) return 'tira';
  if (marcha.leidas.some((leida) => leida.nivel === nivel)) return 'linea';
  // Lo que ninguna tabla mira forma parte del desplazamiento: en una página grande son más de doce bits.
  const seQueda = marcha.traduccion !== null && trozo.bit < marcha.traduccion.bits;
  return seQueda ? 'marco' : 'tira';
}

export const trozosDibujados = (estado: Estado, marcha: Marcha | null): readonly TrozoDibujado[] =>
  trozosDe(arquitecturaDe(estado)).map((trozo, cual) => {
    const valor = valorDelTrozo(trozo, estado.direccion);
    const enHexadecimal = trozo.id === 'direccion/altos' || trozo.id === 'direccion/desplazamiento';
    return {
      trozo,
      bits: Array.from({ length: trozo.ancho }, (_, bit) =>
        tieneBit(estado.direccion, trozo.bit + trozo.ancho - 1 - bit),
      ),
      escrito: enHexadecimal
        ? cifras(valor).padStart(trozo.id === 'direccion/desplazamiento' ? 3 : 1, '0')
        : String(valor),
      sitio: sitioDe(trozo, cual - 1, marcha),
    };
  });

// ── Las tablas ──

/** Cómo se dibuja cada bit: su nombre corto, y con qué valor estrecha el paso y a qué accesos. */
interface Ojal {
  readonly corto: string;
  readonly cierraCon?: 0 | 1;
  readonly a?: (acceso: Acceso) => boolean;
}
const SIEMPRE = (): boolean => true;
const alEscribir = ({ clase }: Acceso): boolean => clase === 'escribir';
const alLeer = ({ clase }: Acceso): boolean => clase === 'leer';
const alEjecutar = ({ clase }: Acceso): boolean => clase === 'ejecutar';
const aUnPrograma = ({ modo }: Acceso): boolean => modo === 'usuario';

const OJALES_DE_X86: Readonly<Record<string, Ojal>> = {
  p: { corto: 'P', cierraCon: 0, a: SIEMPRE },
  rw: { corto: 'R/W', cierraCon: 0, a: alEscribir },
  us: { corto: 'U/S', cierraCon: 0, a: aUnPrograma },
  a: { corto: 'A' },
  d: { corto: 'D' },
  xd: { corto: 'XD', cierraCon: 1, a: alEjecutar },
};
/** Los bits de cada arquitectura, en el orden de sus columnas. */
const COLUMNAS: Readonly<Record<IdDeArquitectura, Readonly<Record<string, Ojal>>>> = {
  'x86-64': OJALES_DE_X86,
  'x86-64-5': OJALES_DE_X86,
  sv39: {
    v: { corto: 'V', cierraCon: 0, a: SIEMPRE },
    r: { corto: 'R', cierraCon: 0, a: alLeer },
    w: { corto: 'W', cierraCon: 0, a: alEscribir },
    x: { corto: 'X', cierraCon: 0, a: alEjecutar },
    u: { corto: 'U', cierraCon: 0, a: aUnPrograma },
    a: { corto: 'A' },
    d: { corto: 'D' },
  },
  aarch64: {
    valida: { corto: 'V', cierraCon: 0, a: SIEMPRE },
    tipo: { corto: 'T' },
    'ap-1': { corto: 'AP1', cierraCon: 0, a: aUnPrograma },
    'ap-2': { corto: 'AP2', cierraCon: 1, a: alEscribir },
    af: { corto: 'AF', cierraCon: 0, a: SIEMPRE },
    ng: { corto: 'nG' },
    pxn: { corto: 'PXN', cierraCon: 1, a: (acceso) => alEjecutar(acceso) && !aUnPrograma(acceso) },
    uxn: { corto: 'UXN', cierraCon: 1, a: (acceso) => alEjecutar(acceso) && aUnPrograma(acceso) },
  },
};

export const columnasDe = (id: IdDeArquitectura): readonly string[] =>
  Object.values(COLUMNAS[id]).map(({ corto }) => corto);

/** Las dos que se guardan para los bits que solo están encendidos: el de página grande y el de global. */
export const APARTE: readonly string[] = ['ps', 'g'];

export interface BitDibujado {
  readonly id: IdPieza;
  /** Cuál de los 64 es. */
  readonly bit: number;
  readonly vale: '0' | '1';
  readonly columna: number;
  /** Solo está cuando está encendido, y en vez de lo que vale lleva su nombre. */
  readonly aparte: boolean;
  readonly corto: string;
  /** Estrecha lo que se puede hacer: no se ve solo en el color. */
  readonly cierra: boolean;
  /** Es el que no deja hacer lo que se está intentando. */
  readonly para: boolean;
}

function bitsDibujados(estado: Estado, linea: IdPieza, marcha: Marcha | null): readonly BitDibujado[] {
  const { id } = arquitecturaDe(estado);
  const { motor } = mesaDeTraduccion;
  const columnas = Object.keys(COLUMNAS[id]);
  const lleva = motor.examinar(estado, linea)?.partes ?? [];
  return lleva.map((bit) => {
    const nombre = bit.slice(bit.lastIndexOf('/bit-') + '/bit-'.length);
    const vale = motor.examinar(estado, bit)?.valor === '1' ? '1' : '0';
    const { corto = nombre.toUpperCase(), cierraCon, a = SIEMPRE } = COLUMNAS[id][nombre] ?? {};
    const aparte = APARTE.includes(nombre);
    // En Sv39, una línea con R, W y X apagados lleva a otra tabla, y esos ceros no prohíben nada.
    const deSoloPaso = id === 'sv39' && nombre !== 'v' && !lleva.some((otro) => otro.endsWith('/bit-u'));
    const cierra = Number(vale) === cierraCon && !deSoloPaso;
    return {
      id: bit,
      bit: bitLlamado(id, nombre),
      vale,
      columna: aparte ? columnas.length + APARTE.indexOf(nombre) : columnas.indexOf(nombre),
      aparte,
      corto,
      cierra,
      para: cierra && (marcha?.fallo ?? null) !== null && marcha !== null && a(marcha.acceso),
    };
  });
}

/**
 * `leida`: el núcleo la ha leído. `parada`: también, y ahí se ha acabado el acceso. `toca`: es la siguiente.
 * `ahorrada`: no hace falta leerla. `pendiente`: quizá haga falta. `mirada`: nadie la está usando.
 */
export type Situacion = 'leida' | 'parada' | 'toca' | 'ahorrada' | 'pendiente' | 'mirada';

function situacionDe(nivel: number, marcha: Marcha | null): Situacion {
  if (marcha === null) return 'mirada';
  const { leidas, toca, nivel: siguiente, traduccion, fallo } = marcha;
  if (leidas.some((leida) => leida.nivel === nivel))
    return fallo !== null && leidas.at(-1)?.nivel === nivel ? 'parada' : 'leida';
  if (toca === 'tabla' && siguiente === nivel) return 'toca';
  const primera = leidas[0]?.nivel ?? (toca === 'tabla' ? siguiente : 0);
  return nivel < primera || (traduccion !== null && traduccion.por !== 'tablas') ? 'ahorrada' : 'pendiente';
}

export interface LineaDibujada {
  readonly id: IdPieza;
  readonly linea: number;
  /** El marco al que lleva o, si no lleva a ninguno, qué le pasa. */
  readonly lleva: string;
  readonly aPagina: boolean;
  readonly valida: boolean;
  /** El procesador ha dejado encendido su bit de acceso. */
  readonly usada: boolean;
  /** Sus 64 bits, en hexadecimal, si se ven uno a uno. */
  readonly entera: string | undefined;
  readonly bits: readonly BitDibujado[];
}

export interface NivelDibujado {
  readonly nivel: number;
  readonly nombre: string;
  readonly situacion: Situacion;
  /** La tabla abierta por la línea que elige la dirección. `null` si el camino no llega hasta aquí. */
  readonly abierta: {
    readonly marco: number;
    readonly linea: LineaDibujada;
    /** Las demás líneas escritas, con su número. */
    readonly vecinas: readonly { readonly id: IdPieza; readonly linea: number }[];
  } | null;
  /** Los marcos de las demás tablas de este nivel. */
  readonly cerradas: readonly number[];
}

function lineaDibujada(estado: Estado, leida: LineaLeida, marcha: Marcha | null): LineaDibujada {
  const { marco, linea, nivel } = leida;
  const valor = lineaEn(estado.tablas, marco, linea);
  const lectura = mirarLinea(arquitecturaDe(estado), valor, nivel, reglasDe(estado));
  const lleva = 'marco' in lectura ? cifras(lectura.marco) : null;
  const id = idDeLinea(leida);
  return {
    id,
    linea,
    lleva: lleva ?? (lectura.clase === 'ausente' ? 'vacía' : 'mala'),
    aPagina: lectura.clase === 'pagina',
    valida: lleva !== null,
    usada: arquitecturaDe(estado).id.startsWith('x86') && tieneBit(valor, 5),
    entera: estado.configuracion.tablasPorDentro ? cifras(valor) : undefined,
    bits: bitsDibujados(estado, id, marcha),
  };
}

/** «PML4» o, donde solo tienen número, «N2». */
const nombreCorto = ({ nombre }: Nivel): string => nombre.replace(/^Nivel (\d)$/u, 'N$1');

export function nivelesDibujados(estado: Estado, marcha: Marcha | null): readonly NivelDibujado[] {
  const { leidas } = elCamino(estado);
  const tablas = [...nivelesDeLasTablas(estado)];
  return arquitecturaDe(estado).niveles.map((donde, nivel) => {
    const leida = leidas[nivel];
    const abierta = leida === undefined ? null : abiertaPor(estado, leida.marco);
    return {
      nivel,
      nombre: nombreCorto(donde),
      situacion: situacionDe(nivel, marcha),
      abierta:
        leida === undefined || abierta === null || !tablas.some(([marco]) => marco === leida.marco)
          ? null
          : {
              marco: leida.marco,
              linea: lineaDibujada(estado, leida, marcha),
              vecinas: abierta.vecinas.map((linea) => ({
                id: idDeLinea({ marco: leida.marco, linea }),
                linea,
              })),
            },
      cerradas: tablas.flatMap(([marco, suyo]) => (suyo === nivel && marco !== leida?.marco ? [marco] : [])),
    };
  });
}

/** Los lomos de las demás tablas van detrás del nombre de la abierta. Si no caben, en un renglón suyo. */
export const lomosAparte = ({ abierta, cerradas }: NivelDibujado): boolean =>
  cerradas.length + (abierta === null ? 0 : 1) > 3;

/** Si junto al nombre de la tabla hay algo más que tocar: otras líneas suyas, otras tablas o un bit de los de aparte. */
export const conVecinas = ({ abierta, cerradas }: NivelDibujado): boolean =>
  cerradas.length > 0 ||
  (abierta !== null && (abierta.vecinas.length > 0 || abierta.linea.bits.some(({ aparte }) => aparte)));

// ── Lo que recuerda cada núcleo ──

export interface Tirita {
  readonly id: IdPieza;
  /** El final del número de página, que es lo que cambia entre unas y otras. */
  readonly pagina: string;
  readonly marco: string;
  /** De quién es, si hay más de uno que pueda serlo, y si la página es grande, cuánto mide. */
  readonly de: string | null;
}

const TAMANOS = { 12: '', 21: ' 2M', 30: ' 1G' } as const;
const CIFRAS_DE_PAGINA = 3;

const finalDe = (direccion: bigint): string =>
  cifras(BigInt.asUintN(4 * CIFRAS_DE_PAGINA, direccion >> 12n)).padStart(CIFRAS_DE_PAGINA, '0');

/** La letra del proceso, solo cuando las entradas la llevan y hay varios. */
function letraDe({ configuracion }: Estado, identificador: number, global = false): string | null {
  const { procesos, conIdentificador } = configuracion;
  if (!conIdentificador || procesos.length === 1) return null;
  return global ? 'G' : (procesos.find((uno) => uno.identificador === identificador)?.nombre ?? null);
}

export function tiritasDe(estado: Estado, nucleo: number, cual: 1 | 2): readonly Tirita[] {
  const suyo = estado.nucleos[nucleo];
  const entradas: readonly EntradaDeTlb[] = (cual === 1 ? suyo?.tlb1 : suyo?.tlb2) ?? [];
  const ids = mesaDeTraduccion.motor.examinar(estado, idDeTlb(nucleo, cual))?.partes ?? [];
  return entradas.map(({ pagina, bits, marco, identificador, global }, lugar) => {
    const letra = letraDe(estado, identificador, global);
    const numero = finalDe(pagina << BigInt(bits));
    return {
      id: ids[lugar] ?? '',
      // El tamaño va con la letra, que tiene un renglón para ella. Si no hay letra, detrás del número.
      pagina: letra === null ? `${numero}${TAMANOS[bits]}` : numero,
      marco: cifras(marco),
      de: letra === null ? null : `${letra}${TAMANOS[bits]}`,
    };
  });
}

/** «PCID 1», si las traducciones llevan el número de su proceso y hay varios. */
export function numeroDelProceso(estado: Estado, nombre: string): string | null {
  const { procesos, conIdentificador } = estado.configuracion;
  const suyo = procesos.find((uno) => uno.nombre === nombre);
  if (!conIdentificador || procesos.length === 1 || suyo === undefined) return null;
  return `${arquitecturaDe(estado).identificador} ${suyo.identificador}`;
}

/** Las tablas a las que un núcleo puede saltar sin pasar por las de arriba. */
export function recordadasPor(
  estado: Estado,
  nucleo: number,
): readonly { readonly id: IdPieza; readonly nombre: string; readonly marco: string }[] {
  const ids = mesaDeTraduccion.motor.examinar(estado, idDeNiveles(nucleo))?.partes ?? [];
  const { niveles } = arquitecturaDe(estado);
  return (estado.nucleos[nucleo]?.niveles ?? []).map(({ nivel, marco }, lugar) => {
    const siguiente = niveles[nivel + 1];
    return {
      id: ids[lugar] ?? '',
      nombre: siguiente === undefined ? '' : nombreCorto(siguiente),
      marco: cifras(marco),
    };
  });
}

// ── Los marcos y las cuentas ──

export interface MarcoDibujado {
  readonly marco: number;
  readonly contenido: string;
  readonly de: readonly string[];
}

/** El marco del que se está hablando y los demás. */
export function marcosDibujados(
  estado: Estado,
  marcha: Marcha | null,
): { readonly elSuyo: MarcoDibujado | null; readonly demas: readonly MarcoDibujado[] } {
  const { nucleo } = estado.mirada;
  const tarea = estado.nucleos[nucleo]?.tarea ?? null;
  const { final } = elCamino(estado);
  let marco = marcha?.traduccion?.marco ?? null;
  if (tarea?.tipo === 'quitar') ({ marco } = tarea);
  // Al dar una página, el marco es el que acaba de apuntar el sistema operativo.
  if (estado.mirada.proceso !== null && final.clase === 'pagina') ({ marco } = final);
  const todos = Object.entries(estado.marcos).map(([numero, suyo]) => ({ marco: Number(numero), ...suyo }));
  return {
    elSuyo: todos.find((uno) => uno.marco === marco) ?? null,
    demas: todos.filter((uno) => uno.marco !== marco),
  };
}

/** Por dónde va un acceso, dicho con lo que lleva escrito cada parte del dibujo. */
export function porDondeVa(estado: Estado, { fase, nivel }: Extract<Tarea, { tipo: 'acceder' }>): string {
  const donde = arquitecturaDe(estado).niveles[nivel];
  const sitios = { tlb1: 'TLB', tlb2: 'TLB 2', niveles: 'tablas', dato: 'RAM' };
  return fase === 'tabla' ? (donde === undefined ? '' : nombreCorto(donde)) : sitios[fase];
}

/** Un acceso, contado en lecturas: las que ha hecho, las que se ha ahorrado y si ha llegado al dato. */
export interface AccesoContado {
  readonly leidas: number;
  readonly ahorradas: number;
  readonly final: 'dato' | 'excepcion' | 'a-medias';
}

export function accesosContados(estado: Estado): readonly AccesoContado[] {
  const hechos = estado.hechos.map(({ lecturas, sinAtajos, fallo }): AccesoContado => ({
    leidas: lecturas,
    ahorradas: Math.max(0, sinAtajos - lecturas),
    final: fallo === null ? 'dato' : 'excepcion',
  }));
  const aMedias = estado.nucleos.flatMap(({ tarea }): readonly AccesoContado[] =>
    tarea?.tipo === 'acceder' ? [{ leidas: tarea.leidas.length, ahorradas: 0, final: 'a-medias' }] : [],
  );
  return [...hechos, ...aMedias];
}
