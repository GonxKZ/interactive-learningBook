/** Lo que se dibuja de cada asignador: su tira a escala, las cuentas y los recortes, en orden de dirección. */
import { mayorPeticion, trozosDe } from '#dominio/laboratorios/lab04/asignadores/asignadores.ts';
import type { EstadoDeAsignador } from '#dominio/laboratorios/lab04/asignadores/asignadores.ts';
import { bytesResidentes, finDelMonton } from '#dominio/laboratorios/lab04/asignadores/glibc.ts';
import { listasDe } from '#dominio/laboratorios/lab04/asignadores/lista.ts';
import { medidasDe, vivos } from '#dominio/laboratorios/lab04/asignadores/motor.ts';
import type {
  ConfiguracionDeAsignadores,
  EstadoDeAsignadores,
  Orden,
  Puesto,
} from '#dominio/laboratorios/lab04/asignadores/motor.ts';
import type { Hecho, Trozo } from '#dominio/laboratorios/lab04/asignadores/terreno.ts';
import { numero, tamano } from '#dominio/laboratorios/lab04/comun/textos.ts';

const KIB = 1024;

// — La tira ————————————————————————————————————————————————————————————————————————

/** Con peticiones así de pequeñas, del montón de glibc se enseña solo el principio. */
const CASI_NADA = 4 * KIB;

/** Cuántos bytes caben a lo largo de la tira. Es lo mismo en toda la historia, para que la escala no salte. */
export function largoDeLaTira({
  terreno,
  ordenes,
  asignadores: [{ clase }],
}: ConfiguracionDeAsignadores): number {
  if (clase !== 'glibc') return terreno;
  const pedidos = ordenes.reduce(
    (suma, orden) => suma + (orden.tipo === 'pedir' || orden.tipo === 'cambiar' ? orden.bytes : 0),
    0,
  );
  // El montón crece con 128 KiB de sobra, y siempre de página en página.
  return pedidos < CASI_NADA ? KIB : Math.ceil((pedidos + 132 * KIB) / (64 * KIB)) * 64 * KIB;
}

/** De qué está hecha la tira. Cada material tiene su alto, así que se distinguen también sin color. */
export type Material = 'datos' | 'cabecera' | 'sobra' | 'muerto' | 'gestion' | 'cortes';

/** Lo que mide la tira de alto, en las unidades de su dibujo. */
export const ALTO_DE_TIRA = 24;
const DESDE_ARRIBA: Readonly<Record<Exclude<Material, 'cortes'>, number>> = {
  datos: 0,
  cabecera: 0,
  sobra: 12,
  muerto: 8,
  gestion: 18,
};
/** Un bloque de medio kibibyte en un montón de 800 tiene que verse. */
const LO_QUE_SE_VE = 0.006;

/** El contorno de cada material en la tira, en un solo trazo: hay asignadores con más de cien trozos. */
export function materiales(trozos: readonly Trozo[], largo: number): Readonly<Record<Material, string>> {
  const trazos: Record<Material, string> = {
    datos: '',
    cabecera: '',
    sobra: '',
    muerto: '',
    gestion: '',
    cortes: '',
  };
  const pintar = (material: Exclude<Material, 'cortes'>, desde: number, bytes: number, minimo = 0): void => {
    const hasta = Math.min(largo, desde + Math.max(bytes, minimo));
    if (bytes <= 0 || desde >= largo) return;
    trazos[material] += `M${desde} ${DESDE_ARRIBA[material]}H${hasta}V${ALTO_DE_TIRA}H${desde}Z`;
  };
  for (const trozo of trozos) {
    const { clase, desde, bytes } = trozo;
    if (desde > 0 && desde < largo) trazos.cortes += `M${desde} 0V${ALTO_DE_TIRA}`;
    if (clase === 'bloque') {
      const { cabecera, pedidos } = trozo;
      pintar('cabecera', desde, cabecera);
      pintar('datos', desde + cabecera, pedidos, largo * LO_QUE_SE_VE);
      pintar('sobra', desde + cabecera + pedidos, bytes - cabecera - pedidos);
    } else if (clase !== 'hueco') pintar(clase, desde, bytes);
  }
  return trazos;
}

/** Los bloques en los que cabe su nombre, con la parte de la tira que les toca. */
export const nombresEnLaTira = (
  trozos: readonly Trozo[],
  largo: number,
): readonly {
  readonly id: string;
  readonly desde: number;
  readonly ancho: number;
  readonly vivo: boolean;
}[] =>
  trozos.flatMap((trozo) => {
    if (trozo.clase !== 'bloque' && trozo.clase !== 'muerto') return [];
    const ancho = (Math.min(largo, trozo.desde + trozo.bytes) - trozo.desde) / largo;
    return ancho < 0.05
      ? []
      : [{ id: trozo.id, desde: trozo.desde / largo, ancho, vivo: trozo.clase === 'bloque' }];
  });

/** El hueco que se está mirando y lo que hace falta, puesto encima desde su principio. */
export function loQueMira({
  ultimo,
}: Puesto): { readonly desde: number; readonly bytes: number; readonly necesita: number } | null {
  return ultimo?.tipo === 'mira' ? ultimo : null;
}

/** El hueco en el que entraría la petición más grande: el mayor de los que se pueden usar. */
export function mayorHueco({ asignador }: Puesto): { readonly desde: number; readonly bytes: number } | null {
  if (mayorPeticion(asignador) === 0) return null;
  const huecos = trozosDe(asignador).filter(
    (trozo) => trozo.clase === 'hueco' && trozo.guardado !== 'cache' && trozo.guardado !== 'cima',
  );
  return huecos.toSorted((uno, otro) => otro.bytes - uno.bytes)[0] ?? null;
}

/** Hasta dónde llega el terreno. El montón de glibc crece y encoge. */
export const finDe = (asignador: EstadoDeAsignador): number =>
  asignador.clase === 'glibc' ? finDelMonton(asignador) : asignador.terreno;

// — Las cuentas ——————————————————————————————————————————————————————————————————————

export interface Cuenta {
  readonly que: string;
  readonly cuanto: string;
  /** Con qué está dibujado en la tira. */
  readonly material?: Material | 'libre';
}

/** Un tamaño en poco sitio: «120» si son bytes, y con su unidad si es mucho más. */
export const enCorto = (bytes: number): string => (bytes < 10 * KIB ? numero(bytes) : tamano(bytes));

/** Adónde se va la memoria de un asignador. Las cuatro primeras suman el terreno. */
export function cuentasDe(puesto: Puesto): readonly Cuenta[] {
  const { asignador, miradas } = puesto;
  const { datos, dentro, perdidos, libres, mayor } = medidasDe(puesto);
  const comunes: readonly Cuenta[] = [
    { que: 'pedidos', cuanto: enCorto(datos), material: 'datos' },
    { que: 'de más dentro', cuanto: enCorto(dentro), material: 'sobra' },
    { que: 'perdidos fuera', cuanto: enCorto(perdidos), material: 'gestion' },
    { que: 'libres', cuanto: enCorto(libres), material: 'libre' },
  ];
  const buscados: Cuenta = {
    que: 'huecos mirados',
    cuanto: `${numero(miradas.estaVez)} de ${numero(miradas.total)}`,
  };
  switch (asignador.clase) {
    case 'glibc': {
      const { brk, mmap, munmap, mremap, madvise } = asignador.llamadas;
      return [
        ...comunes,
        { que: 'memoria física', cuanto: enCorto(bytesResidentes(asignador)) },
        { que: 'llamadas', cuanto: numero(brk + mmap + munmap + mremap + madvise) },
        buscados,
      ];
    }
    case 'lista':
      return [...comunes, { que: 'cabe hasta', cuanto: enCorto(mayor) }, buscados];
    case 'slab':
      return [
        ...comunes,
        { que: 'cabe hasta', cuanto: enCorto(mayor) },
        { que: 'construidos', cuanto: numero(asignador.construidos) },
      ];
    case 'arena':
    case 'pool':
    case 'buddy':
      return [
        ...comunes,
        { que: 'cabe hasta', cuanto: enCorto(mayor) },
        { que: 'ha llegado a', cuanto: enCorto(puesto.cumbre) },
      ];
  }
}

// — Los recortes —————————————————————————————————————————————————————————————————————

/** Qué hueco va detrás de cada uno en su lista, contado como lo cuenta el asignador. */
export function siguientesDe(asignador: EstadoDeAsignador): ReadonlyMap<number, number> {
  const listas = ((): readonly (readonly number[])[] => {
    switch (asignador.clase) {
      case 'pool':
        return [asignador.libres.map((casilla) => casilla * asignador.casilla)];
      case 'lista':
        return listasDe(asignador);
      case 'glibc':
        // Las listas de glibc apuntan a la cabecera, y el trozo empieza a contar en los datos.
        return [
          asignador.sinOrdenar,
          ...asignador.listas.map(({ huecos }) => huecos),
          ...asignador.cache.map(({ guardados }) => guardados),
        ].map((lista) => lista.map((desde) => desde + 8));
      case 'slab':
        return asignador.paginas.flatMap((slab, pagina) =>
          slab === null
            ? []
            : [slab.libres.map((cual) => pagina * asignador.pagina + slab.color + cual * slab.objeto)],
        );
      case 'arena':
      case 'buddy':
        return [];
    }
  })();
  return new Map(
    listas.flatMap((lista) =>
      lista.slice(1).map((siguiente, lugar): readonly [number, number] => [lista[lugar] ?? -1, siguiente]),
    ),
  );
}

/** Lo que se escribe en un hueco además de lo que mide: adónde lleva el enlace que tiene dentro, o quién es su pareja. */
export function notaDeHueco(
  asignador: EstadoDeAsignador,
  { desde, bytes }: Pick<Trozo, 'desde' | 'bytes'>,
  siguientes: ReadonlyMap<number, number>,
): string | null {
  if (asignador.clase === 'buddy') {
    return bytes < asignador.terreno ? `pareja en ${numero(desde ^ bytes)}` : null;
  }
  const siguiente = siguientes.get(desde);
  return siguiente === undefined ? null : `→ ${numero(siguiente)}`;
}

/** Los trozos de cada página de un slab; en los demás, todos juntos. */
export function porPaginas(asignador: EstadoDeAsignador): readonly (readonly Trozo[])[] {
  const trozos = trozosDe(asignador);
  if (asignador.clase !== 'slab') return [trozos];
  const { pagina } = asignador;
  return asignador.paginas.map((_, cual) =>
    trozos.filter(({ desde }) => Math.floor(desde / pagina) === cual),
  );
}

// — El programa ——————————————————————————————————————————————————————————————————————

/** Una orden, como se escribe en C. */
export function escribirOrden(orden: Orden): string {
  switch (orden.tipo) {
    case 'pedir':
      return `${orden.id} = malloc(${orden.bytes})`;
    case 'liberar':
      return `free(${orden.id})`;
    case 'liberar-todo':
      return 'libera todo';
    case 'cambiar':
      return `${orden.id} = realloc(${orden.id}, ${orden.bytes})`;
    case 'devolver-paginas':
      return 'malloc_trim(0)';
  }
}

export type MarchaDeOrden = 'pendiente' | 'en-marcha' | 'ultima' | 'hecha';

/** Cómo va una orden: la última que se ha empezado es la que explica lo que se ve. */
export function marchaDe({ empezadas, puestos }: EstadoDeAsignadores, lugar: number): MarchaDeOrden {
  if (lugar >= empezadas) return 'pendiente';
  if (lugar < empezadas - 1) return 'hecha';
  return puestos.some(({ pendientes }) => pendientes.length > 0) ? 'en-marcha' : 'ultima';
}

/** En cuántos asignadores no ha cabido lo que pide una orden. */
export const fallosDe = ({ puestos }: EstadoDeAsignadores, orden: Orden): number =>
  orden.tipo === 'pedir' ? puestos.filter(({ sinAtender }) => sinAtender.includes(orden.id)).length : 0;

/** El bloque que se liberará si se pide: el que se está mirando o, si no, el más antiguo. */
export function porLiberar(estado: EstadoDeAsignadores, mirado: string | null): string | null {
  const suyos = vivos(estado);
  return mirado !== null && suyos.includes(mirado) ? mirado : (suyos[0] ?? null);
}

/** De la pieza de un bloque, el nombre que le da el programa: «arena/bloque/a/datos» es de `a`. */
export const nombreEnPieza = (id: string): string | null => /\/bloque\/([^/]+)/u.exec(id)?.[1] ?? null;

/** Lo que se acaba de contestar a un asignador, si no ha podido. */
export const noCupo = ({ ultimo }: Puesto): Extract<Hecho, { tipo: 'no-cabe' }> | null =>
  ultimo?.tipo === 'no-cabe' ? ultimo : null;
