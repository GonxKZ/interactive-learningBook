/**
 * Reparte la mutación en varios trabajos de la CI. Cada archivo va entero a un trabajo, así que el umbral por archivo
 * se comprueba allí y no hay que juntar informes.
 *
 * Dentro de un trabajo se muta por tandas: los archivos de una carpeta, que comparten pruebas. Antes de empezar, Stryker
 * pasa una vez todas las pruebas que tocan lo que va a mutar. Con archivos sueltos de todo el libro son casi todas, y
 * tardan más de lo que dura el trabajo.
 */
import { posix } from 'node:path';

export interface ArchivoConPeso {
  readonly ruta: string;
  readonly peso: number;
}

export interface Limites {
  readonly porParte: number;
  readonly maximo: number;
}

export function cuantasPartes(archivos: readonly ArchivoConPeso[], { porParte, maximo }: Limites): number {
  if (archivos.length === 0) return 0;
  const total = archivos.reduce((suma, { peso }) => suma + peso, 0);
  return Math.min(Math.max(1, Math.ceil(total / porParte)), maximo, archivos.length);
}

/**
 * Del más pesado al más ligero, cada archivo va a la parte que menos lleva. Un archivo sin peso cuenta
 * como uno: si no, todos irían a la misma parte y otras se quedarían vacías.
 */
export function repartir(
  archivos: readonly ArchivoConPeso[],
  partes: number,
): readonly (readonly string[])[] {
  const cubos = Array.from({ length: partes }, () => ({ rutas: new Array<string>(), carga: 0 }));
  const porPeso = [...archivos].sort((a, b) => b.peso - a.peso || (a.ruta < b.ruta ? -1 : 1));
  for (const { ruta, peso } of porPeso) {
    const [primero, ...demas] = cubos;
    if (primero === undefined) break;
    const menor = demas.reduce((mejor, cubo) => (cubo.carga < mejor.carga ? cubo : mejor), primero);
    menor.rutas.push(ruta);
    menor.carga += Math.max(1, peso);
  }
  return cubos.map(({ rutas }) => rutas);
}

/** Los archivos que se mutan juntos. */
export interface Tanda {
  readonly rutas: readonly string[];
  readonly peso: number;
}

const suma = (archivos: readonly ArchivoConPeso[]): number =>
  archivos.reduce((total, { peso }) => total + peso, 0);

/** Una tanda por carpeta, y varias si la carpeta pesa más de lo que cabe en una. */
export function enTandas(archivos: readonly ArchivoConPeso[], porTanda: number): readonly Tanda[] {
  const carpetas = Map.groupBy(archivos, ({ ruta }) => posix.dirname(ruta));
  return [...carpetas.values()].flatMap((suyos) => {
    const pesos = new Map(suyos.map(({ ruta, peso }) => [ruta, peso]));
    const cuantas = cuantasPartes(suyos, { porParte: porTanda, maximo: suyos.length });
    return repartir(suyos, cuantas).map((rutas) => ({
      rutas,
      peso: rutas.reduce((total, ruta) => total + (pesos.get(ruta) ?? 0), 0),
    }));
  });
}

/** Las tandas de cada trabajo. Quien cuenta los trabajos y quien hace el suyo llaman a esta misma función. */
export function repartirEnTrabajos(
  archivos: readonly ArchivoConPeso[],
  { porParte, maximo }: Limites,
): readonly (readonly Tanda[])[] {
  const tandas = enTandas(archivos, Math.max(porParte, Math.ceil(suma(archivos) / maximo)));
  // Un archivo está en una sola tanda: con el primero basta para nombrarla.
  const porNombre = new Map(tandas.map((tanda) => [tanda.rutas[0] ?? '', tanda]));
  const conPeso = [...porNombre].map(([ruta, { peso }]) => ({ ruta, peso }));
  return repartir(conPeso, cuantasPartes(conPeso, { porParte, maximo })).map((nombres) =>
    nombres.flatMap((nombre) => porNombre.get(nombre) ?? []),
  );
}

export interface Parte {
  readonly parte: number;
  readonly de: number;
}

/** «2/5»: la segunda parte de cinco. */
export function leerParte(texto: string): Parte {
  const [, parte = '', de = ''] = /^([1-9]\d*)\/([1-9]\d*)$/u.exec(texto) ?? [];
  if (parte === '' || Number(parte) > Number(de)) {
    throw new Error(`«${texto}» no es una parte: se escribe 2/5, la segunda de cinco`);
  }
  return { parte: Number(parte), de: Number(de) };
}
