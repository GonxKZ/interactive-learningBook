/**
 * El progreso del lector, guardado en IndexedDB en su propio navegador.
 *
 * Si el navegador no deja guardar (modo privado de algunos navegadores, almacenamiento lleno o
 * bloqueado), el almacén sigue funcionando en memoria mientras la página esté abierta: el lector
 * no ve ningún error, solo que al volver no se acuerda. `persistente()` dice en qué caso se está.
 */
import { openDB } from 'idb';
import type { DBSchema, IDBPDatabase } from 'idb';
import type { AlmacenQueDura, Diario } from '#aplicacion/progreso/diario.ts';
import { esMarca } from '#aplicacion/progreso/marca.ts';
import { crearAlmacenEnMemoria } from '#aplicacion/progreso/memoria.ts';
import type { ClaseDeMarca, Marca } from '#aplicacion/progreso/progreso.ts';
import { recuperar } from '#aplicacion/progreso/recuperar.ts';
import type { Elemento } from '#dominio/conexiones/conexiones.ts';

/** Lo poco que el almacén necesita de la base del navegador. */
export interface BaseDeMarcas {
  /** Todo lo guardado, sin comprobar: puede venir de otra versión. */
  readonly leer: () => Promise<readonly unknown[]>;
  readonly poner: (marca: Marca) => Promise<void>;
  readonly borrar: (clase: ClaseDeMarca, elemento: Elemento) => Promise<void>;
  readonly vaciar: () => Promise<void>;
}

/**
 * Las operaciones pasan de una en una, en el orden en que se piden. Si la base falla con varias en
 * marcha, la que falla rescata a memoria lo que había y las siguientes ya trabajan allí. Sin esa cola,
 * una lectura tardía de la base devolvía a la memoria lo que el lector acababa de borrar o de cambiar.
 */
export function crearAlmacenDelNavegador(abrir: () => Promise<BaseDeMarcas>): AlmacenQueDura {
  const memoria = crearAlmacenEnMemoria();
  /** La base, o null cuando se trabaja en memoria. Se abre con la primera operación. */
  let base: Promise<BaseDeMarcas | null> | null = null;
  let seAbrio = false;
  let ultima: Promise<unknown> = Promise.resolve();
  const obtener = (): Promise<BaseDeMarcas | null> =>
    (base ??= abrir().then(
      (abierta) => {
        seAbrio = true;
        return abierta;
      },
      () => null,
    ));

  /** Copia a memoria lo que se pueda leer todavía de la base. */
  async function rescatar(perdida: BaseDeMarcas): Promise<void> {
    const filas: readonly unknown[] = await perdida.leer().catch(() => []);
    for (const marca of filas.filter(esMarca)) await memoria.guardar(marca);
  }

  /** Espera su turno, haya ido bien o mal lo anterior. */
  function enCola<T>(operacion: () => Promise<T>): Promise<T> {
    const turno = ultima.then(operacion, operacion);
    ultima = turno;
    return turno;
  }

  const usar = <T>(enBase: (abierta: BaseDeMarcas) => Promise<T>, enMemoria: () => Promise<T>): Promise<T> =>
    enCola(async () => {
      const abierta = await obtener();
      if (abierta === null) return enMemoria();
      try {
        return await enBase(abierta);
      } catch {
        await rescatar(abierta);
        base = Promise.resolve(null);
        return enMemoria();
      }
    });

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
    persistente: () => enCola(async () => (await obtener()) !== null),
    completo: () =>
      enCola(async () => {
        await obtener();
        return seAbrio;
      }),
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
        if (!base.objectStoreNames.contains('marcas')) {
          base.createObjectStore('marcas', { keyPath: ['clase', 'elemento'] });
        }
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
export const almacenDeProgreso: AlmacenQueDura = crearAlmacenDelNavegador(abrirIndexedDB);

/** Lo abre y pasa a él lo que quedó apuntado la última vez, salvo que ya no lo espere nadie. */
export async function abrirProgreso(diario: Diario, sigue: () => boolean): Promise<AlmacenQueDura> {
  await recuperar(almacenDeProgreso, diario, sigue);
  return almacenDeProgreso;
}
