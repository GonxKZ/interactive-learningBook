/**
 * Pasa por el motor una secuencia de operaciones inventada por `linux.c` y compara, después de cada una, lo
 * que ha hecho Linux con lo que hace la mesa: fallos menores y mayores, lo leído o la señal, cuánto dicen Rss
 * y Pss de cada proceso y qué páginas del archivo están en la memoria.
 */
import { contiene, residentes, usosDeMarcos } from '#dominio/laboratorios/lab03/fallos/consultas.ts';
import {
  configurar,
  motorDeFallos as motor,
  type EstadoDeFallos,
  type Orden,
} from '#dominio/laboratorios/lab03/fallos/motor.ts';

const PAGINAS_DEL_ARCHIVO = 24;
const BASE = 0x2000_0000_0000 / 4096;
const SEPARACION = 1024;
const ARCHIVO = 'archivo';
const PROCESOS = ['A', 'B'] as const;
const KIB_POR_PAGINA = 4;

const inicio = (): EstadoDeFallos =>
  motor.iniciar(
    configurar({
      procesos: ['A'],
      marcos: 256,
      archivos: [
        { nombre: ARCHIVO, paginas: Array.from({ length: PAGINAS_DEL_ARCHIVO }, (_, i) => String(100 + i)) },
      ],
      guion: [],
      compromiso: 'siempre',
      detalle: 'ordenes',
    }),
  );

const quien = (cual: string | undefined): string => PROCESOS[Number(cual)] ?? '';
const donde = (region: string | undefined, pagina: string | undefined): number =>
  BASE + Number(region) * SEPARACION + Number(pagina);

function leerOrden(linea: string): Orden {
  const [que, ...campos] = linea.split(' ');
  const [proceso, region, tercero, cuarto] = campos;
  switch (que) {
    case 'R': {
      const [, , origen, visibilidad, permiso, paginas, desde, enArchivo] = campos;
      return {
        tipo: 'reservar',
        proceso: quien(proceso),
        region: {
          nombre: `r${region ?? ''}`,
          inicio: donde(region, desde),
          paginas: Number(paginas),
          archivo: origen === 'f' ? { nombre: ARCHIVO, desde: Number(enArchivo) } : null,
          compartida: visibilidad === 'c',
          escribir: permiso === 'rw',
        },
      };
    }
    case 'L':
      return { tipo: 'leer', proceso: quien(proceso), pagina: donde(region, tercero) };
    case 'E':
      return {
        tipo: 'escribir',
        proceso: quien(proceso),
        pagina: donde(region, tercero),
        contenido: cuarto ?? '',
      };
    case 'O':
      return {
        tipo: 'olvidar',
        proceso: quien(proceso),
        pagina: donde(region, tercero),
        cuantas: Number(cuarto),
      };
    case 'M':
      return { tipo: 'soltar', proceso: quien(proceso), region: `r${region ?? ''}` };
    case 'F':
      return { tipo: 'fork', proceso: 'A', hijo: 'B' };
    case 'X':
      return { tipo: 'terminar', proceso: 'B' };
    case 'C':
      return { tipo: 'leer-de-fuera', archivo: ARCHIVO, pagina: Number(proceso) };
    case undefined:
    default:
      throw new Error(`No sé leer «${linea}»`);
  }
}

/** Linux reparte cada página con doce bits de decimales y luego quita los decimales de cada región. */
function pss(estado: EstadoDeFallos, nombre: string): number {
  const usos = usosDeMarcos(estado);
  const { regiones = [], tabla = {} } = estado.procesos.find((uno) => uno.nombre === nombre) ?? {};
  return regiones.reduce((total, { inicio: primera, paginas }) => {
    const suma = Object.entries(tabla).reduce((parcial, [pagina, { marco }]) => {
      const esSuya = Number(pagina) >= primera && Number(pagina) < primera + paginas;
      return marco === null || !esSuya
        ? parcial
        : parcial + Math.floor((4096 * 4096) / (usos.get(marco) ?? 1));
    }, 0);
    return total + Math.floor(suma / (1024 * 4096));
  }, 0);
}

const enLaCache = ({ cache }: EstadoDeFallos): string =>
  Object.keys(cache[ARCHIVO] ?? {})
    .reduce((bits, pagina) => bits + 2 ** Number(pagina), 0)
    .toString(16);

const SENALES = { SIGSEGV: 'SEGV', SIGBUS: 'BUS', SIGKILL: 'KILL' } as const;

/** La misma línea que escribe `linux.c`, con lo que dice el motor. */
function loQueDice(antes: EstadoDeFallos, despues: EstadoDeFallos, orden: Orden): string {
  const hecho = despues.hechos.length > antes.hechos.length ? despues.hechos.at(-1) : undefined;
  const leido = orden.tipo === 'leer' ? (hecho?.contenido ?? '-').replace('ceros', '0') : '-';
  // El programa de prueba sobrevive a la señal, y el de la mesa no: lo que ocupa cada uno se mira en `antes`.
  const senal = hecho?.senal ?? null;
  const estado = senal === null ? despues : antes;
  return [
    '=',
    despues.cuentas.menores - antes.cuentas.menores,
    despues.cuentas.mayores - antes.cuentas.mayores,
    senal === null ? leido : SENALES[senal],
    ...PROCESOS.flatMap((nombre) => [residentes(estado, nombre) * KIB_POR_PAGINA, pss(estado, nombre)]),
    enLaCache(estado),
  ].join(' ');
}

/**
 * Escribir en una región privada más allá del final del archivo acaba en SIGBUS, pero antes Linux ya ha
 * preparado la región para tener páginas propias, y el `fork` siguiente copia sus líneas. En la mesa no se ve,
 * porque el proceso termina. Al seguir después de la señal hay que apuntarlo.
 */
const conLaRegionPreparada = (estado: EstadoDeFallos, proceso: string, pagina: number): EstadoDeFallos => ({
  ...estado,
  procesos: estado.procesos.map((uno) =>
    uno.nombre === proceso
      ? {
          ...uno,
          regiones: uno.regiones.map((region) =>
            contiene(region, pagina) && !region.compartida ? { ...region, conPropias: true } : region,
          ),
        }
      : uno,
  ),
});

/** La primera operación en la que Linux y la mesa no dicen lo mismo. */
export interface Distinta {
  /** Qué número hace dentro de su secuencia, desde 0. */
  readonly operacion: number;
  readonly orden: string;
  readonly linux: string;
  readonly mesa: string;
}

export interface Comparada {
  readonly operaciones: number;
  readonly menores: number;
  readonly mayores: number;
  readonly senales: number;
  readonly copias: number;
  /**
   * Leer más allá del final de un archivo acaba en SIGBUS, pero antes Linux ya ha apuntado las vecinas. En la
   * mesa no se ve, porque el proceso termina, así que la secuencia se deja ahí.
   */
  readonly cortada: boolean;
  readonly distinta: Distinta | null;
}

/** `secuencia` son las líneas de una secuencia: una operación y, debajo, lo que contestó Linux. */
export function comparar(secuencia: readonly string[]): Comparada {
  let estado = inicio();
  let operaciones = 0;
  let senales = 0;
  const cuentas = (distinta: Distinta | null, cortada: boolean): Comparada => ({
    operaciones,
    menores: estado.cuentas.menores,
    mayores: estado.cuentas.mayores,
    copias: estado.cuentas.copias,
    senales,
    cortada,
    distinta,
  });
  for (let i = 0; i + 1 < secuencia.length; i += 2) {
    const [pedida = '', contestada = ''] = secuencia.slice(i, i + 2);
    const orden = leerOrden(pedida);
    const { estado: aMedias, sucesos } = motor.reducir(estado, { tipo: 'mandar', orden });
    const separada = (mesa: string): Distinta => ({
      operacion: i / 2,
      orden: pedida,
      linux: contestada,
      mesa,
    });
    const [pega] = sucesos;
    if (pega?.tipo === 'no-procede') return cuentas(separada(`no procede, ${pega.motivo}`), false);
    const despues =
      aMedias.enCurso === null ? aMedias : motor.reducir(aMedias, { tipo: 'orden-entera' }).estado;
    const dicho = loQueDice(estado, despues, orden);
    const senal =
      despues.hechos.length > estado.hechos.length ? (despues.hechos.at(-1)?.senal ?? null) : null;
    operaciones += 1;
    if (senal !== null) senales += 1;
    if (dicho !== contestada) {
      const soloLasVecinas =
        senal === 'SIGBUS' &&
        orden.tipo === 'leer' &&
        dicho.split(' ').slice(0, 4).join(' ') === contestada.split(' ').slice(0, 4).join(' ');
      return soloLasVecinas ? cuentas(null, true) : cuentas(separada(dicho), false);
    }
    if (senal === null) estado = despues;
    else if (senal === 'SIGBUS' && orden.tipo === 'escribir') {
      estado = conLaRegionPreparada(estado, orden.proceso, orden.pagina);
    }
  }
  return cuentas(null, false);
}

/** Junta las líneas de `linux.c` en secuencias. Al terminar hay que llamar una vez más, con «S». */
export function crearLector(alAcabar: (secuencia: readonly string[]) => void): (linea: string) => void {
  let secuencia: string[] = [];
  return (linea) => {
    if (linea !== 'S') {
      secuencia.push(linea);
      return;
    }
    if (secuencia.length > 0) alAcabar(secuencia);
    secuencia = [];
  };
}
