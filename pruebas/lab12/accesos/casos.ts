/**
 * Las lecturas que mide el contraste de los accesos, siempre las mismas: recorridos de un vector con
 * todos los pasos de 1 a 64, con datos de 8 y 16 bytes, con el vector corrido de 0 a 124 bytes, las
 * partículas en structs y en vectores, y miles de lecturas al azar con semilla fija.
 *
 * Los usan el programa que mide y la prueba que compara, así que `medido.json` guarda solo los resultados.
 */
import { createHash } from 'node:crypto';
import { crearAzar, tirarEntero } from '#dominio/azar/azar.ts';
import type { Azar } from '#dominio/azar/azar.ts';
import { peticionesDe } from '#dominio/laboratorios/lab12/accesos/lecturas.ts';
import type { Ancho, Lectura } from '#dominio/laboratorios/lab12/accesos/lecturas.ts';
import { sectorDe } from '#dominio/laboratorios/lab12/comun/sectores.ts';

export const SEMILLA = 2026;

/** Lecturas al azar que se miden si no se pide otra cosa. */
export const AL_AZAR = 2000;

/** Bytes que separan como mucho, de media, a un sector del siguiente. Más desperdigadas, tardan de más. */
export const SEPARACION_MAXIMA = 256;

export interface Caso {
  readonly grupo:
    'testigo' | 'paso' | 'ancho' | 'corrido' | 'particulas' | 'azar' | 'un-sector' | 'desperdigado';
  readonly nombre: string;
  readonly bytes: Ancho;
  /** Bytes que hay entre lo que lee un warp y lo que lee el siguiente. */
  readonly avance: number;
  /** Dónde empieza el dato de cada carril dentro de lo que lee su warp. */
  readonly desplazamientos: readonly number[];
}

/** Un recorrido del modelo visto como lo mide la GPU: lo que lee el warp 0 y lo que avanza el warp 1. */
function recorrido(grupo: Caso['grupo'], nombre: string, lectura: Lectura): Caso {
  const [primera, segunda] = peticionesDe(lectura, 2, crearAzar(0)).peticiones;
  if (primera === undefined || segunda === undefined) throw new Error(`«${nombre}» no tiene dos warps`);
  return {
    grupo,
    nombre,
    bytes: primera.bytes,
    avance: (segunda.direcciones[0] ?? 0) - (primera.direcciones[0] ?? 0),
    desplazamientos: primera.direcciones,
  };
}

const conPaso = (paso: number, bytes: Ancho = 4, desplazamiento = 0): Lectura => ({
  tipo: 'paso',
  paso,
  bytes,
  desplazamiento,
});

const enteros = (desde: number, hasta: number): number[] =>
  Array.from({ length: hasta - desde + 1 }, (_, k) => desde + k);

/** La menor potencia de dos, desde 128, en la que caben todas las lecturas de un warp. */
function trozo(desplazamientos: readonly number[], bytes: Ancho): number {
  let mide = 128;
  while (mide < Math.max(...desplazamientos) + bytes) mide *= 2;
  return mide;
}

function casosAlAzar(cuantos: number): Caso[] {
  let azar: Azar = crearAzar(SEMILLA);
  const tirar = (minimo: number, maximo: number): number => {
    const tirada = tirarEntero(azar, minimo, maximo);
    azar = tirada.azar;
    return tirada.valor;
  };
  const elegir = <T>(primera: T, ...resto: T[]): T => [primera, ...resto][tirar(0, resto.length)] ?? primera;
  const carriles = enteros(0, 31);
  const familias: readonly ((bytes: Ancho) => number[])[] = [
    // Cada carril, un dato cualquiera de un trozo.
    (bytes) => {
      const datos = elegir(128, 256, 512, 1024, 2048) / bytes;
      return carriles.map(() => tirar(0, datos - 1) * bytes);
    },
    // Pocos datos distintos repartidos entre los carriles.
    (bytes) => {
      const datos = enteros(1, tirar(2, 6)).map(() => tirar(0, 256 / bytes - 1) * bytes);
      return carriles.map(() => datos[tirar(0, datos.length - 1)] ?? 0);
    },
    // Un paso y un principio cualesquiera.
    (bytes) => {
      const paso = tirar(1, 128 / bytes);
      const desde = tirar(0, 31);
      return carriles.map((carril) => (desde + paso * carril) * bytes);
    },
    // Carriles seguidos, salvo unos cuantos que se van a otro sitio.
    (bytes) => carriles.map((carril) => (tirar(0, 3) === 0 ? tirar(0, 1024 / bytes - 1) : carril) * bytes),
  ];
  const lista: Caso[] = [];
  while (lista.length < cuantos) {
    const bytes = elegir<Ancho>(4, 4, 8, 16);
    const desplazamientos = (familias[tirar(0, familias.length - 1)] ?? (() => carriles))(bytes);
    const avance = trozo(desplazamientos, bytes);
    const sectores = new Set(desplazamientos.map(sectorDe)).size;
    if (sectores < 2 || avance / sectores > SEPARACION_MAXIMA) continue;
    lista.push({ grupo: 'azar', nombre: `al azar ${lista.length}`, bytes, avance, desplazamientos });
  }
  return lista;
}

/** Lo que la ficha declara que el modelo no acierta: un solo sector, o sectores muy desperdigados. */
const fueraDelModelo = (): Caso[] => [
  {
    grupo: 'un-sector',
    nombre: 'todos el mismo dato',
    bytes: 4,
    avance: 128,
    desplazamientos: enteros(0, 31).map(() => 0),
  },
  ...[512, 1024].map((separacion): Caso => ({
    grupo: 'desperdigado',
    nombre: `un sector cada ${separacion} bytes`,
    bytes: 4,
    avance: 32 * separacion,
    desplazamientos: enteros(0, 31).map((carril) => carril * separacion),
  })),
];

export function casos(alAzar: number = AL_AZAR): Caso[] {
  return [
    ...enteros(1, 64).map((paso) => recorrido('paso', `paso ${paso}`, conPaso(paso))),
    ...enteros(1, 32).map((paso) => recorrido('ancho', `8 bytes, paso ${paso}`, conPaso(paso, 8))),
    ...enteros(1, 16).map((paso) => recorrido('ancho', `16 bytes, paso ${paso}`, conPaso(paso, 16))),
    ...enteros(0, 31).map((palabras) =>
      recorrido('corrido', `corrido ${4 * palabras} bytes`, conPaso(1, 4, 4 * palabras)),
    ),
    ...(['structs', 'vectores'] as const).map((disposicion) =>
      recorrido('particulas', `partículas en ${disposicion}`, { tipo: 'particulas', disposicion, campos: 1 }),
    ),
    ...casosAlAzar(alAzar),
    ...fueraDelModelo(),
  ];
}

/** Lo que recibe el programa que mide, una línea por lectura. */
export const entradaDe = (lista: readonly Caso[]): string =>
  lista
    .map(({ bytes, avance, desplazamientos }) => `${bytes} ${avance} ${desplazamientos.join(' ')}\n`)
    .join('');

/** Huella de la lista de lecturas: si cambia el generador, las medidas guardadas ya no le corresponden. */
export const huellaDeLosCasos = (lista: readonly Caso[]): string =>
  createHash('sha256').update(entradaDe(lista)).digest('hex');
