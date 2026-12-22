/**
 * Compara el motor con lo que escriben `mmu.c` (la MMU de un procesador de verdad) y `traductor.c` (un
 * segundo traductor escrito desde los manuales). Los dos usan el mismo formato: unas tablas al azar,
 * unos accesos con lo que pasó en cada uno y cómo quedaron las tablas.
 */
import {
  configurar,
  motorDeTraduccion as motor,
  type AccesoHecho,
  type ConfiguracionDeTraduccion,
  type EstadoDeTraduccion,
  type OrdenDeAcceso,
  type Tablas,
} from '#dominio/laboratorios/lab03/traduccion/motor.ts';
import {
  queRecibeElSistema,
  type IdDeArquitectura,
  type Reglas,
} from '#dominio/laboratorios/lab03/traduccion/arquitecturas.ts';

/** Un conjunto de tablas: la línea «T», sus líneas «A» y la línea «D». */
export interface Conjunto {
  readonly antes: string;
  readonly accesos: readonly string[];
  readonly despues: string;
}

export interface Comparado {
  readonly accesos: number;
  readonly llegan: number;
  readonly lineas: number;
  readonly diferencias: readonly string[];
}

const hexadecimal = (texto: string): bigint => BigInt(`0x${texto}`);

function leerTablas(texto: string): Tablas {
  const tablas: Record<string, Record<string, bigint>> = {};
  for (const trozo of texto.split(' ')) {
    const [marco = '', linea = '', valor = ''] = trozo.split(':');
    const clave = String(Number.parseInt(marco, 16));
    tablas[clave] = { ...tablas[clave], [Number.parseInt(linea, 16)]: hexadecimal(valor) };
  }
  return tablas;
}

const reglasDe = (numero: number): Reglas => ({
  wp: (numero & 1) !== 0,
  nx: (numero & 2) !== 0,
  smep: (numero & 4) !== 0,
  smap: (numero & 8) !== 0,
});

const CLASES = { lectura: 'leer', escritura: 'escribir', ejecucion: 'ejecutar' } as const;
const esClase = (texto: string): texto is keyof typeof CLASES => texto in CLASES;

function leerAcceso(linea: string): { readonly orden: OrdenDeAcceso; readonly resultado: string } {
  const [, que = '', modo = '', direccion = '', ...resultado] = linea.split(' ');
  if (!esClase(que)) throw new Error(`No entiendo el acceso «${linea}»`);
  return {
    orden: {
      tipo: 'acceder',
      nucleo: 0,
      direccion: hexadecimal(direccion),
      clase: CLASES[que],
      modo: modo === 'u' ? 'usuario' : 'supervisor',
    },
    resultado: resultado.join(' '),
  };
}

const CLASES_DE_FALLO_EN_AARCH64 = {
  'no-canonica': 0,
  ausente: 0,
  reservada: 0,
  'sin-usar': 1,
  permiso: 2,
} as const;

/** Lo que hizo el motor, escrito como lo escribiría el programa en C. */
function comoEnC(id: IdDeArquitectura, reglas: Reglas, hecho: AccesoHecho): string {
  const { fallo, fisica, direccion } = hecho;
  if (fallo === null) return `M ${((fisica ?? 0n) >> 12n).toString(16)}`;
  const donde = direccion.toString(16);
  if (id === 'aarch64') return `F ${CLASES_DE_FALLO_EN_AARCH64[fallo.motivo]} ${fallo.nivel ?? 0} ${donde}`;
  const recibe = queRecibeElSistema(id, hecho, fallo, reglas);
  if (id === 'sv39') return `F ${recibe.replace('scause ', '')} 0 ${donde}`;
  return recibe === '#GP' ? 'F 13 0 0' : `F 14 ${recibe.replace('#PF con el código 0x', '')} ${donde}`;
}

export type Atajos = Pick<ConfiguracionDeTraduccion, 'tlb1' | 'tlb2' | 'cacheDeNiveles'>;

export function comparar(
  id: IdDeArquitectura,
  { antes, accesos, despues }: Conjunto,
  atajos: Atajos,
): Comparado {
  const corte = antes.lastIndexOf(' ');
  const reglas = reglasDe(Number.parseInt(antes.slice(corte + 1), 16));
  const leidos = accesos.map(leerAcceso);
  const raizAlta = id === 'aarch64' ? { raizAlta: 0x101 } : {};
  let estado: EstadoDeTraduccion = motor.iniciar(
    configurar({
      arquitectura: id,
      reglas,
      procesos: [{ nombre: 'A', raiz: 0x100, identificador: 1, ...raizAlta }],
      tablas: leerTablas(antes.slice(2, corte)),
      marcos: {},
      nucleos: ['A'],
      guion: leidos.map(({ orden }) => orden),
      ...atajos,
    }),
  );
  const diferencias: string[] = [];
  let llegan = 0;
  for (const [i, { resultado }] of leidos.entries()) {
    estado = motor.reducir(estado, { tipo: 'orden-entera', nucleo: 0 }).estado;
    const hecho = estado.hechos.at(-1);
    const suyo = hecho === undefined ? 'nada' : comoEnC(id, reglas, hecho);
    if (hecho?.fallo === null) llegan += 1;
    if (suyo !== resultado) diferencias.push(`${accesos[i] ?? ''} · el motor dice ${suyo}`);
  }
  const finales = leerTablas(despues.slice(2).trim());
  let lineas = 0;
  for (const [marco, tabla] of Object.entries(finales)) {
    for (const [linea, valor] of Object.entries(tabla)) {
      lineas += 1;
      const suyo = estado.tablas[marco]?.[linea] ?? 0n;
      if (suyo !== valor) {
        diferencias.push(
          `línea ${linea} del marco ${marco}: ${valor.toString(16)} · el motor dice ${suyo.toString(16)}`,
        );
      }
    }
  }
  return { accesos: accesos.length, llegan, lineas, diferencias };
}

/** Junta las líneas de un conjunto a medida que llegan. */
export function crearLector(alTerminar: (conjunto: Conjunto) => void): (linea: string) => void {
  let antes = '';
  let accesos: string[] = [];
  return (linea) => {
    if (linea.startsWith('T ')) [antes, accesos] = [linea, []];
    else if (linea.startsWith('A ')) accesos.push(linea);
    else if (linea.startsWith('D ')) alTerminar({ antes, accesos, despues: linea });
  };
}
