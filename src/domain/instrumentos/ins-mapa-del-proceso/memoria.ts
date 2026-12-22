/**
 * Las regiones de un proceso y lo que les hacen `mmap`, `munmap` y `mprotect`. Trabaja siempre por
 * páginas enteras: quien llama ya ha redondeado.
 */
export const PAGINA = 4096;

export type Permisos = 'r--' | 'r-x' | 'rw-' | '--x';

/** De qué archivo salen los bytes de una región. */
export type Archivo = 'programa' | 'enlazador' | 'biblioteca' | 'cache';

export interface Region {
  /** Se conserva aunque la región cambie de tamaño o de permisos. */
  readonly id: string;
  readonly desde: number;
  /** El primer byte que ya no es suyo. */
  readonly hasta: number;
  readonly permisos: Permisos;
  /** `null` si es memoria anónima, que empieza a cero. */
  readonly archivo: Archivo | null;
  /** A qué posición del archivo corresponde su primer byte. En la memoria anónima, 0. */
  readonly desplazamiento: number;
}

/** Sin `0x` y con ocho cifras como mínimo, igual que en `/proc/self/maps`. */
export const hexadecimal = (direccion: number): string => direccion.toString(16).padStart(8, '0');

export const paginaDe = (direccion: number): number => direccion - (direccion % PAGINA);

/** El principio de la primera página que ya no hace falta para guardar lo que acaba en `direccion`. */
export const finEnPaginas = (direccion: number): number => paginaDe(direccion + PAGINA - 1);

const recortar = (region: Region, desde: number, hasta: number): Region => ({
  ...region,
  desde,
  hasta,
  desplazamiento: region.archivo === null ? 0 : region.desplazamiento + desde - region.desde,
});

/** Lo que queda de una región a cada lado de un tramo. El primer trozo que sobrevive conserva el nombre. */
function loDeFuera(region: Region, desde: number, hasta: number): readonly Region[] {
  if (region.hasta <= desde || region.desde >= hasta) return [region];
  const antes = region.desde < desde ? [recortar(region, region.desde, desde)] : [];
  if (region.hasta <= hasta) return antes;
  const id = antes.length === 0 ? region.id : `${region.id}-resto`;
  return [...antes, { ...recortar(region, hasta, region.hasta), id }];
}

/** `munmap`: ese tramo deja de existir. */
export const quitar = (regiones: readonly Region[], desde: number, hasta: number): readonly Region[] =>
  regiones.flatMap((region) => loDeFuera(region, desde, hasta));

/** `mmap` con `MAP_FIXED`: ocupa su tramo y se lleva por delante lo que hubiera. */
export const proyectar = (regiones: readonly Region[], nueva: Region): readonly Region[] =>
  [...quitar(regiones, nueva.desde, nueva.hasta), nueva].toSorted((a, b) => a.desde - b.desde);

/** `mprotect`. Una región solo puede tener unos permisos, así que cambiar una parte obliga a partirla. */
export function cambiarPermisos(
  regiones: readonly Region[],
  desde: number,
  hasta: number,
  permisos: Permisos,
): readonly Region[] {
  return regiones.flatMap((region) => {
    const principio = Math.max(region.desde, desde);
    const final = Math.min(region.hasta, hasta);
    if (principio >= final) return [region];
    const fuera = loDeFuera(region, desde, hasta);
    const id = fuera.length === 0 ? region.id : `${region.id}-cerrada`;
    return [...fuera, { ...recortar(region, principio, final), id, permisos }].toSorted(
      (a, b) => a.desde - b.desde,
    );
  });
}

/** La dirección más alta en la que caben `tamano` bytes por debajo de `tope`, en un múltiplo de `multiplo`. */
export function buscarHueco(
  regiones: readonly Region[],
  tope: number,
  tamano: number,
  multiplo: number = PAGINA,
): number | null {
  let final = tope;
  for (const { desde, hasta } of regiones.toReversed()) {
    if (desde >= final) continue;
    const candidata = final - tamano;
    const alineada = candidata - (candidata % multiplo);
    if (alineada >= hasta) return alineada;
    final = desde;
  }
  const ultima = final - tamano;
  return ultima < 0 ? null : ultima - (ultima % multiplo);
}
