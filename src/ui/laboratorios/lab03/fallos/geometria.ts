/** Qué va en cada sitio del dibujo de los fallos de página. Lo que ha pasado lo sabe el motor; aquí se coloca. */
import {
  comprometidas,
  marcoEn,
  marcosEnUso,
  proporcional,
  reservadas,
  residentes,
} from '#dominio/laboratorios/lab03/fallos/consultas.ts';
import { motorDeFallos } from '#dominio/laboratorios/lab03/fallos/motor.ts';
import { PAGINAS_A_LA_VISTA } from '#dominio/laboratorios/lab03/fallos/piezas.ts';
import type {
  ConfiguracionDeFallos,
  Enchufe,
  EstadoDeFallos,
  Fallo,
  Proceso,
  RegionReservada,
} from '#dominio/laboratorios/lab03/fallos/tipos.ts';

/** Una región de papel: la que hay o, si aún no se ha reservado o ya se ha soltado, el sitio que se le guarda. */
export interface RegionDibujada {
  readonly nombre: string;
  readonly paginas: number;
  readonly suya: RegionReservada | null;
}

export interface HojaDibujada {
  readonly proceso: string;
  /** `null` si todavía no ha nacido. */
  readonly suyo: Proceso | null;
  readonly regiones: readonly RegionDibujada[];
}

type Sitio = Pick<RegionReservada, 'inicio' | 'paginas'>;

/** Lo más que llega a haber de cada cosa si nadie interviene. */
export interface LoQueCabe {
  /** De cada proceso, las páginas de cada una de sus regiones. */
  readonly hojas: Readonly<Record<string, Readonly<Record<string, Sitio>>>>;
  readonly marcosOcupados: number;
  /** Páginas de la más larga de las tres cuentas. */
  readonly tope: number;
}

const PASOS_MAXIMOS = 200;

const sitioDe = ({ inicio, paginas }: RegionReservada): Sitio => ({ inicio, paginas });

const hojasDe = ({ procesos }: EstadoDeFallos): LoQueCabe['hojas'] =>
  Object.fromEntries(
    procesos.map(({ nombre, regiones }) => [
      nombre,
      Object.fromEntries(regiones.map((region) => [region.nombre, sitioDe(region)])),
    ]),
  );

function juntar(unas: LoQueCabe['hojas'], otras: LoQueCabe['hojas']): LoQueCabe['hojas'] {
  const nombres = [...new Set([...Object.keys(unas), ...Object.keys(otras)])];
  return Object.fromEntries(nombres.map((nombre) => [nombre, { ...unas[nombre], ...otras[nombre] }]));
}

const laMasLarga = (estado: EstadoDeFallos): number => Math.max(...Object.values(tresCuentas(estado)));

function seguirElGuion(configuracion: ConfiguracionDeFallos): LoQueCabe {
  let estado = motorDeFallos.iniciar(configuracion);
  let cabe: LoQueCabe = { hojas: hojasDe(estado), marcosOcupados: marcosEnUso(estado), tope: 1 };
  for (let paso = 0; paso < PASOS_MAXIMOS; paso += 1) {
    const accion = motorDeFallos.siguiente(estado);
    if (accion === null) break;
    ({ estado } = motorDeFallos.reducir(estado, accion));
    cabe = {
      hojas: juntar(cabe.hojas, hojasDe(estado)),
      marcosOcupados: Math.max(cabe.marcosOcupados, marcosEnUso(estado)),
      tope: Math.max(cabe.tope, laMasLarga(estado)),
    };
  }
  return cabe;
}

/** Los procesos que puede crear el lector, hijos del primero. */
export const HIJOS_DEL_LECTOR = ['C', 'D'] as const;

/** Donde manda el lector, una hoja para cada hijo que pueda crear y todos los marcos llenos. */
function conLoDelLector(
  { mandaElLector, marcos, procesos }: ConfiguracionDeFallos,
  cabe: LoQueCabe,
): LoQueCabe {
  const delPadre = cabe.hojas[procesos[0] ?? ''];
  if (!mandaElLector || delPadre === undefined) return cabe;
  return {
    ...cabe,
    hojas: juntar(cabe.hojas, Object.fromEntries(HIJOS_DEL_LECTOR.map((hijo) => [hijo, delPadre]))),
    marcosOcupados: marcos,
  };
}

/** Seguir el guion entero cuesta, y se pregunta una vez por dibujo. */
const seguidos = new WeakMap<ConfiguracionDeFallos, LoQueCabe>();

/**
 * El sitio que hay que dejar desde el principio para que nada se mueva después: el de todo lo que llegará a haber, más
 * lo que haya añadido el lector.
 */
export function loQueCabe(estado: EstadoDeFallos): LoQueCabe {
  const { configuracion } = estado;
  const delGuion = seguidos.get(configuracion) ?? conLoDelLector(configuracion, seguirElGuion(configuracion));
  seguidos.set(configuracion, delGuion);
  return {
    hojas: juntar(delGuion.hojas, hojasDe(estado)),
    marcosOcupados: Math.max(delGuion.marcosOcupados, marcosEnUso(estado)),
    tope: Math.max(delGuion.tope, laMasLarga(estado)),
  };
}

export const hojasDibujadas = (estado: EstadoDeFallos): readonly HojaDibujada[] =>
  Object.entries(loQueCabe(estado).hojas).map(([proceso, sitios]) => {
    const suyo = estado.procesos.find(({ nombre }) => nombre === proceso) ?? null;
    return {
      proceso,
      suyo,
      regiones: Object.entries(sitios)
        .toSorted(([, uno], [, otro]) => uno.inicio - otro.inicio)
        .map(([nombre, { paginas }]) => ({
          nombre,
          paginas,
          suya: suyo?.regiones.find((region) => region.nombre === nombre) ?? null,
        })),
    };
  });

/** Cómo se ve una página por su ventana. */
export type Ventana = 'nada' | 'ceros' | 'lee' | 'escribe';

export const comoSeVe = (enchufe: Enchufe | undefined): Ventana => {
  if (enchufe === undefined) return 'nada';
  if (enchufe.marco === null) return 'ceros';
  return enchufe.escribible ? 'escribe' : 'lee';
};

export interface PaginaDibujada {
  readonly indice: number;
  readonly como: Ventana;
  readonly marco: number | null;
  /** La que quiere usar el programa mientras se atiende su fallo. */
  readonly laQuiere: boolean;
}

/** Las páginas de una región que se dibujan: todas o, si son muchísimas, solo las que se usan. */
export function paginasDibujadas(
  { nombre, tabla }: Proceso,
  { inicio, paginas }: RegionReservada,
  enCurso: Fallo | null,
): readonly PaginaDibujada[] {
  return Array.from({ length: paginas }, (_, indice) => {
    const enchufe = tabla[inicio + indice];
    return {
      indice,
      como: comoSeVe(enchufe),
      marco: enchufe?.marco ?? null,
      laQuiere: enCurso?.orden.proceso === nombre && enCurso.orden.pagina === inicio + indice,
    };
  }).filter(({ como }) => paginas <= PAGINAS_A_LA_VISTA || como !== 'nada');
}

/** La dirección que un proceso quiere usar y no es de ninguna de sus regiones. */
export function laDeNadie(estado: EstadoDeFallos, proceso: string): number | null {
  const suyo = estado.procesos.find(({ nombre }) => nombre === proceso);
  const deNadie = (pagina: number): boolean =>
    suyo?.regiones.every(({ inicio, paginas }) => pagina < inicio || pagina >= inicio + paginas) ?? false;
  const { enCurso, hechos } = estado;
  if (enCurso?.orden.proceso === proceso) return deNadie(enCurso.orden.pagina) ? enCurso.orden.pagina : null;
  const ultimo = hechos.at(-1);
  return ultimo?.proceso === proceso && ultimo.senal === 'SIGSEGV' ? ultimo.pagina : null;
}

export interface MarcoDibujado {
  readonly marco: number;
  readonly contenido: string | null;
  /** Los procesos que lo usan. */
  readonly de: readonly string[];
  readonly deArchivo: boolean;
  /** Es de un archivo y tiene algo que el disco no sabe. */
  readonly sucio: boolean;
  /** Es el que se ha conseguido para el fallo que se está atendiendo. */
  readonly espera: boolean;
}

export const marcosDibujados = (estado: EstadoDeFallos): readonly MarcoDibujado[] =>
  estado.marcos.map((_, marco) => {
    const suyo = marcoEn(estado, marco);
    const deArchivo = suyo !== null && suyo.cache !== null && suyo.cache.objeto in estado.disco;
    return {
      marco,
      contenido: suyo?.contenido ?? null,
      de: estado.procesos
        .filter(({ tabla }) => Object.values(tabla).some((enchufe) => enchufe.marco === marco))
        .map(({ nombre }) => nombre),
      deArchivo,
      sucio: deArchivo && suyo.sucio,
      espera: estado.enCurso?.marco === marco,
    };
  });

/** Un marco ocupado mide lo que dos libres. */
export const celdasDeRam = (estado: EstadoDeFallos): number =>
  estado.marcos.length + loQueCabe(estado).marcosOcupados;

/** Las tres cuentas que se confunden: lo pedido, lo prometido y lo que está de verdad en la memoria. */
export function tresCuentas(estado: EstadoDeFallos): {
  readonly reservado: number;
  readonly comprometido: number;
  readonly residente: number;
} {
  const sumar = (deUno: (estado: EstadoDeFallos, nombre: string) => number): number =>
    estado.procesos.reduce((suma, { nombre }) => suma + deUno(estado, nombre), 0);
  return {
    reservado: sumar(reservadas),
    comprometido: comprometidas(estado),
    residente: sumar(residentes),
  };
}

/** Lo que ha pedido un proceso, lo que tiene en la memoria y lo que le toca pagar, si no lo paga todo él. */
export function loQueOcupa(
  estado: EstadoDeFallos,
  nombre: string,
): { readonly pedidas: number; readonly tiene: number; readonly paga: number | null } {
  const tiene = residentes(estado, nombre);
  const paga = proporcional(estado, nombre);
  return { pedidas: reservadas(estado, nombre), tiene, paga: Math.abs(paga - tiene) < 0.005 ? null : paga };
}
