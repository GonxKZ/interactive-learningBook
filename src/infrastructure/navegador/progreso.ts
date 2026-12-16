/**
 * El progreso del lector, guardado en IndexedDB en su propio navegador.
 *
 * Si el navegador no deja guardar (modo privado de algunos navegadores, almacenamiento lleno o
 * bloqueado), el almacén sigue funcionando en memoria mientras la página esté abierta: el lector
 * no ve ningún error, solo que al volver no se acuerda. `persistente()` dice en qué caso se está.
 */
import { openDB } from 'idb';
import type { DBSchema, IDBPDatabase } from 'idb';
import { esMarca } from '#aplicacion/progreso/marca.ts';
import { crearAlmacenEnMemoria } from '#aplicacion/progreso/memoria.ts';
import type { AlmacenDeProgreso, ClaseDeMarca, Marca } from '#aplicacion/progreso/progreso.ts';
import type { Elemento } from '#dominio/conexiones/conexiones.ts';

/** Lo poco que el almacén necesita de la base del navegador. */
export interface BaseDeMarcas {
  /** Todo lo guardado, sin comprobar: puede venir de otra versión. */
  readonly leer: () => Promise<readonly unknown[]>;
  readonly poner: (marca: Marca) => Promise<void>;
  readonly borrar: (clase: ClaseDeMarca, elemento: Elemento) => Promise<void>;
  readonly vaciar: () => Promise<void>;
}

export interface AlmacenDelNavegador extends AlmacenDeProgreso {
  /** Si lo guardado seguirá ahí en la próxima visita. */
  readonly persistente: () => Promise<boolean>;
}

export function crearAlmacenDelNavegador(abrir: () => Promise<BaseDeMarcas>): AlmacenDelNavegador {
  const memoria = crearAlmacenEnMemoria();
  /** La base, o null cuando se trabaja en memoria. Se abre con la primera operación. */
  let base: Promise<BaseDeMarcas | null> | null = null;
  const obtener = (): Promise<BaseDeMarcas | null> =>
    (base ??= abrir().then(
      (abierta) => abierta,
      () => null,
    ));

  /** Pasa a memoria con lo que se pueda rescatar de la base. Las operaciones siguientes esperan al rescate. */
  const degradar = (perdida: BaseDeMarcas): Promise<null> => {
    const rescate = perdida
      .leer()
      .then(async (filas) => {
        for (const marca of filas.filter(esMarca)) await memoria.guardar(marca);
      })
      .catch(() => undefined)
      .then(() => null);
    base = rescate;
    return rescate;
  };

  async function usar<T>(
    enBase: (abierta: BaseDeMarcas) => Promise<T>,
    enMemoria: () => Promise<T>,
  ): Promise<T> {
    const abierta = await obtener();
    if (abierta === null) return enMemoria();
    try {
      return await enBase(abierta);
    } catch {
      await degradar(abierta);
      return enMemoria();
    }
  }

  return {
    todas: () =>
      usar(
        async (abierta) => (await abierta.leer()).filter(esMarca),
        () => memoria.todas(),
      ),
    guardar: (marca) =>
      usar(
        (abierta) => abierta.poner(marca),
        () => memoria.guardar(marca),
      ),
    quitar: (clase, elemento) =>
      usar(
        (abierta) => abierta.borrar(clase, elemento),
        () => memoria.quitar(clase, elemento),
      ),
    vaciar: () =>
      usar(
        (abierta) => abierta.vaciar(),
        () => memoria.vaciar(),
      ),
    persistente: async () => (await obtener()) !== null,
  };
}

interface Esquema extends DBSchema {
  marcas: { key: [ClaseDeMarca, Elemento]; value: Marca };
}

const NOMBRE_DE_LA_BASE = 'estratos';
const VERSION_DE_LA_BASE = 1;

/**
 * Abre la base y comprueba que se puede usar. Si otra pestaña con una versión nueva del libro necesita
 * actualizarla, esta cierra su conexión y la vuelve a abrir en la siguiente operación.
 */
export async function abrirIndexedDB(): Promise<BaseDeMarcas> {
  if (typeof indexedDB === 'undefined') throw new Error('Este navegador no tiene IndexedDB');
  let conexion: Promise<IDBPDatabase<Esquema>> | null = null;
  const abrir = (): Promise<IDBPDatabase<Esquema>> =>
    (conexion ??= openDB<Esquema>(NOMBRE_DE_LA_BASE, VERSION_DE_LA_BASE, {
      upgrade(base) {
        base.createObjectStore('marcas', { keyPath: ['clase', 'elemento'] });
      },
      blocking() {
        void conexion?.then((abierta) => {
          abierta.close();
        });
        conexion = null;
      },
      terminated() {
        conexion = null;
      },
    }));
  await abrir();
  return {
    leer: async () => (await abrir()).getAll('marcas'),
    poner: async (marca) => {
      await (await abrir()).put('marcas', marca);
    },
    borrar: async (clase, elemento) => {
      await (await abrir()).delete('marcas', [clase, elemento]);
    },
    vaciar: async () => {
      await (await abrir()).clear('marcas');
    },
  };
}

/** El almacén de la página. No toca el navegador hasta que alguien lo usa. */
export const almacenDeProgreso: AlmacenDelNavegador = crearAlmacenDelNavegador(abrirIndexedDB);
