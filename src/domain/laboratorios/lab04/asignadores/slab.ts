/**
 * El slab de Bonwick (SunOS 5.4, 1994): una caché por cada clase de objeto. Cada slab es una página
 * cortada en objetos iguales, con 32 bytes de datos propios al final. Un objeto liberado sigue
 * construido y a mano, y su página no vuelve al terreno hasta que hace falta en otro sitio.
 *
 * Lo que se pide sin decir de qué objeto se trata va a una caché general por tamaños, como `kmalloc`. Ahí no
 * hay nada que construir.
 */
import { redondear } from './terreno.ts';
import type { Asignador, IdDeBloque, Movimiento, Peticion, Trozo } from './terreno.ts';

/** Lo que ocupan los datos de un slab dentro de su página (Bonwick 1994, §4.3). */
export const DATOS_DEL_SLAB = 32;
const ALINEACION = 8;
/** Los tamaños de las cachés `kmalloc` de Linux 7.0 que caben en una página, leídos en `/sys/kernel/slab`. */
const TAMANOS_GENERALES = [8, 16, 32, 64, 96, 128, 192, 256, 512, 1024, 2048] as const;

interface Cache {
  /** «de 64 bytes», o «`inodo` de 320 bytes». */
  readonly nombre: string;
  /** Si guarda objetos de una clase, que se construyen al traer la página. */
  readonly construye: boolean;
  readonly objeto: number;
  /** Bytes que se dejará sin usar delante el próximo slab, para que no caigan todos en las mismas líneas de caché. */
  readonly color: number;
}

interface Slab {
  readonly cache: string;
  readonly construye: boolean;
  readonly objeto: number;
  readonly color: number;
  readonly cuantos: number;
  /** Objetos libres, por su número: el primero es el próximo que se entrega. */
  readonly libres: readonly number[];
  readonly bloques: readonly {
    readonly id: IdDeBloque;
    readonly indice: number;
    readonly pedidos: number;
  }[];
}

export interface EstadoDeSlab {
  readonly clase: 'slab';
  readonly terreno: number;
  readonly pagina: number;
  readonly caches: readonly Cache[];
  /** Cada página del terreno, con el slab que la ocupa o `null` si no es de nadie. */
  readonly paginas: readonly (Slab | null)[];
  /** Cuántos objetos se han construido desde el principio. */
  readonly construidos: number;
}

export const crearSlab = (terreno: number, pagina: number): EstadoDeSlab => ({
  clase: 'slab',
  terreno,
  pagina,
  caches: [],
  paginas: Array.from({ length: Math.floor(terreno / pagina) }, () => null),
  construidos: 0,
});

const mayorObjeto = ({ pagina }: EstadoDeSlab): number => pagina - DATOS_DEL_SLAB;

/** La caché que atiende una petición; `null` si pide más de lo que cabe en un slab. */
function cacheDe(estado: EstadoDeSlab, { bytes, objeto }: Peticion): Cache | null {
  const tamano =
    objeto === undefined ? TAMANOS_GENERALES.find((uno) => uno >= bytes) : redondear(bytes, ALINEACION);
  if (tamano === undefined || tamano > mayorObjeto(estado)) return null;
  const nombre = `${objeto === undefined ? '' : `\`${objeto}\` `}de ${tamano} bytes`;
  const conocida = estado.caches.find((cache) => cache.nombre === nombre);
  return conocida ?? { nombre, construye: objeto !== undefined, objeto: tamano, color: 0 };
}

const enteroLibre = (slab: Slab | null): boolean => slab?.bloques.length === 0;

/** Pone un slab nuevo en una página libre. El color avanza de 8 en 8 y vuelve a 0 cuando no queda sitio. */
function traerSlab(estado: EstadoDeSlab, cache: Cache, indice: number): EstadoDeSlab {
  const cuantos = Math.floor(mayorObjeto(estado) / cache.objeto);
  const sobra = mayorObjeto(estado) - cuantos * cache.objeto;
  const siguiente = cache.color + ALINEACION > sobra ? 0 : cache.color + ALINEACION;
  const otras = estado.caches.filter(({ nombre }) => nombre !== cache.nombre);
  return {
    ...estado,
    caches: [...otras, { ...cache, color: siguiente }],
    paginas: estado.paginas.with(indice, {
      cache: cache.nombre,
      construye: cache.construye,
      objeto: cache.objeto,
      color: cache.color,
      cuantos,
      libres: Array.from({ length: cuantos }, (_, uno) => uno),
      bloques: [],
    }),
    construidos: estado.construidos + (cache.construye ? cuantos : 0),
  };
}

const sitioDe = ({ pagina }: EstadoDeSlab, indice: number, slab: Slab, objeto: number): number =>
  indice * pagina + slab.color + objeto * slab.objeto;

function mayorPeticion(estado: EstadoDeSlab): number {
  const hayPagina = estado.paginas.some((slab) => slab === null || enteroLibre(slab));
  if (hayPagina) {
    return TAMANOS_GENERALES.findLast((tamano) => tamano <= mayorObjeto(estado)) ?? 0;
  }
  const conSitio = estado.paginas.flatMap((slab) =>
    slab !== null && slab.libres.length > 0 && !slab.construye ? [slab.objeto] : [],
  );
  return Math.max(0, ...conSitio);
}

const bytesLibres = (estado: EstadoDeSlab): number =>
  estado.paginas.reduce(
    (suma, slab) => suma + (slab === null ? estado.pagina : slab.libres.length * slab.objeto),
    0,
  );

function pedir(inicial: EstadoDeSlab, peticion: Peticion): readonly Movimiento<EstadoDeSlab>[] {
  const { id, bytes: pedidos } = peticion;
  const cache = cacheDe(inicial, peticion);
  const noCabe = (necesita: number, porque: 'talla' | 'sin-sitio'): Movimiento<EstadoDeSlab> => ({
    estado: inicial,
    hecho: {
      tipo: 'no-cabe',
      id,
      pedidos,
      necesita,
      libres: bytesLibres(inicial),
      mayor: mayorPeticion(inicial),
      porque,
    },
  });
  if (cache === null) return [noCabe(pedidos, 'talla')];

  const movimientos: Movimiento<EstadoDeSlab>[] = [
    {
      estado: inicial,
      hecho: {
        tipo: 'elige-cache',
        id,
        pedidos,
        cache: cache.nombre,
        bytes: cache.objeto,
      },
    },
  ];
  let estado = inicial;
  const conSitio = (aMedias: boolean): number =>
    estado.paginas.findIndex(
      (slab) => slab?.cache === cache.nombre && slab.libres.length > 0 && slab.bloques.length > 0 === aMedias,
    );
  // Primero los slabs a medias, para que los enteros libres se puedan aprovechar en otra cosa.
  let indice = conSitio(true);
  if (indice < 0) indice = conSitio(false);
  if (indice < 0) {
    indice = estado.paginas.indexOf(null);
    if (indice < 0) {
      indice = estado.paginas.findIndex(enteroLibre);
      const viejo = estado.paginas[indice];
      if (viejo === undefined || viejo === null) return [...movimientos, noCabe(cache.objeto, 'sin-sitio')];
      estado = { ...estado, paginas: estado.paginas.with(indice, null) };
      movimientos.push({
        estado,
        hecho: {
          tipo: 'cosecha',
          cache: viejo.cache,
          desde: indice * estado.pagina,
          bytes: estado.pagina,
        },
      });
    }
    estado = traerSlab(estado, cache, indice);
    const nuevo = estado.paginas[indice];
    movimientos.push({
      estado,
      hecho: {
        tipo: 'trae-slab',
        cache: cache.nombre,
        desde: indice * estado.pagina,
        bytes: cache.objeto,
        objetos: nuevo?.cuantos ?? 0,
        color: nuevo?.color ?? 0,
        construye: cache.construye,
      },
    });
  }
  const slab = estado.paginas[indice];
  const [objeto, ...libres] = slab?.libres ?? [];
  if (slab === undefined || slab === null || objeto === undefined) return movimientos;
  movimientos.push({
    estado: {
      ...estado,
      paginas: estado.paginas.with(indice, {
        ...slab,
        libres,
        bloques: [...slab.bloques, { id, indice: objeto, pedidos }],
      }),
    },
    hecho: {
      tipo: 'entrega',
      id,
      desde: sitioDe(estado, indice, slab, objeto),
      bytes: slab.objeto,
      cabecera: 0,
      pedidos,
      ...(peticion.objeto === undefined ? {} : { yaConstruido: true }),
    },
  });
  return movimientos;
}

function liberar(estado: EstadoDeSlab, id: IdDeBloque): readonly Movimiento<EstadoDeSlab>[] {
  for (const [indice, slab] of estado.paginas.entries()) {
    const bloque = slab?.bloques.find((uno) => uno.id === id);
    if (slab === null || bloque === undefined) continue;
    return [
      {
        estado: {
          ...estado,
          paginas: estado.paginas.with(indice, {
            ...slab,
            libres: [bloque.indice, ...slab.libres],
            bloques: slab.bloques.filter((uno) => uno !== bloque),
          }),
        },
        hecho: {
          tipo: 'suelta',
          id,
          desde: sitioDe(estado, indice, slab, bloque.indice),
          bytes: slab.objeto,
        },
      },
    ];
  }
  return [{ estado, hecho: { tipo: 'no-lo-tiene', id, porque: 'no-existe' } }];
}

function trozosDePagina(estado: EstadoDeSlab, slab: Slab | null, indice: number): readonly Trozo[] {
  const principio = indice * estado.pagina;
  if (slab === null) return [{ clase: 'hueco', desde: principio, bytes: estado.pagina }];
  const { color, cuantos, objeto, bloques } = slab;
  const finDeObjetos = principio + color + cuantos * objeto;
  const datos = principio + mayorObjeto(estado);
  return [
    ...(color > 0 ? [{ clase: 'gestion', uso: 'color', desde: principio, bytes: color } as const] : []),
    ...Array.from({ length: cuantos }, (_, uno): Trozo => {
      const sitio = { desde: sitioDe(estado, indice, slab, uno), bytes: objeto };
      const suyo = bloques.find((bloque) => bloque.indice === uno);
      return suyo === undefined
        ? { clase: 'hueco', ...sitio }
        : { clase: 'bloque', id: suyo.id, ...sitio, cabecera: 0, pedidos: suyo.pedidos };
    }),
    ...(datos > finDeObjetos
      ? [{ clase: 'gestion', uso: 'sobra', desde: finDeObjetos, bytes: datos - finDeObjetos } as const]
      : []),
    { clase: 'gestion', uso: 'datos-del-slab', desde: datos, bytes: DATOS_DEL_SLAB },
  ];
}

export const slab: Asignador<EstadoDeSlab> = {
  pedir,
  liberar,
  trozos: (estado) => estado.paginas.flatMap((uno, indice) => trozosDePagina(estado, uno, indice)),
  mayorPeticion,
  alineacion: () => ALINEACION,
};
