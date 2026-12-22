/**
 * El modelo de memoria externa con una tabla de números: dos memorias, bloques que van de una a otra y una
 * sola cosa que se cuenta, los viajes.
 *
 * La memoria de cerca olvida el bloque que lleva más tiempo sin usarse. El modelo deja elegir quién se va;
 * esta regla es la más corriente y la que hace ver que quitar un solo bloque puede estropearlo todo.
 */
import { barajar, crearAzar } from '#dominio/azar/azar.ts';
import type { Invariante, Motor, Transicion } from '#dominio/laboratorios/nucleo/motor.ts';
import { examinar, piezas } from './piezas.ts';
import { describir, narrar } from './relato.ts';

export type Recorrido = 'por-filas' | 'por-columnas' | 'barajado';

export interface Configuracion {
  readonly filas: number;
  readonly columnas: number;
  /** `B`: cuántos datos trae un viaje. */
  readonly porBloque: number;
  /** Cuántos bloques caben cerca. `M` es este número por `B`. */
  readonly caben: number;
  readonly recorrido: Recorrido;
  /** Con qué se baraja. Solo cuenta en el recorrido barajado. */
  readonly semilla: number;
  /** Cuánto avanza la simulación sola: un dato, o una fila o columna entera. */
  readonly ritmo: 'dato' | 'linea';
}

/** Un bloque que está cerca, con el número de la última lectura que lo usó. */
export interface Copia {
  readonly bloque: number;
  readonly usado: number;
}

export interface Estado {
  readonly configuracion: Configuracion;
  /** Los datos, en el orden en que se piden. */
  readonly orden: readonly number[];
  readonly hechas: number;
  readonly viajes: number;
  readonly gratis: number;
  /** En el orden en que llegaron, que es el lugar que ocupan. */
  readonly cerca: readonly Copia[];
}

export interface Accion {
  readonly tipo: 'leer' | 'hasta-el-viaje' | 'linea';
}

export interface Bloque {
  readonly numero: number;
  readonly desde: number;
  readonly hasta: number;
}

export type Suceso =
  | {
      readonly tipo: 'viaje';
      readonly dato: number;
      readonly bloque: Bloque;
      readonly olvidado: number | null;
      /** Las lecturas gratis que ha habido antes, si se ha avanzado de golpe. */
      readonly antes: number | null;
    }
  | { readonly tipo: 'gratis'; readonly dato: number; readonly bloque: number }
  | { readonly tipo: 'resto-gratis'; readonly lecturas: number }
  | {
      readonly tipo: 'linea';
      readonly recorrido: Recorrido;
      readonly numero: number;
      readonly entera: boolean;
      readonly viajes: number;
      readonly gratis: number;
    }
  | { readonly tipo: 'nada-que-leer'; readonly datos: number };

const alMenosUno = (n: number): number => Math.max(1, Math.floor(n));

export const bloqueDe = (dato: number, { porBloque }: Configuracion): number => Math.floor(dato / porBloque);

export const datosDe = (numero: number, { filas, columnas, porBloque }: Configuracion): Bloque => ({
  numero,
  desde: numero * porBloque,
  hasta: Math.min(filas * columnas, (numero + 1) * porBloque) - 1,
});

/** Cuántas lecturas tiene cada fila, cada columna o cada tanda de datos barajados. */
export const largoDeLinea = ({ filas, columnas, recorrido }: Configuracion): number =>
  recorrido === 'por-columnas' ? filas : columnas;

function ordenDe({ filas, columnas, recorrido, semilla }: Configuracion): readonly number[] {
  const datos = Array.from({ length: filas * columnas }, (_, i) => i);
  if (recorrido === 'por-filas') return datos;
  if (recorrido === 'barajado') return barajar(crearAzar(semilla), datos).valor;
  return datos.map((i) => (i % filas) * columnas + Math.floor(i / filas));
}

function iniciar(pedida: Configuracion): Estado {
  const configuracion: Configuracion = {
    ...pedida,
    filas: alMenosUno(pedida.filas),
    columnas: alMenosUno(pedida.columnas),
    porBloque: alMenosUno(pedida.porBloque),
    caben: alMenosUno(pedida.caben),
  };
  return { configuracion, orden: ordenDe(configuracion), hechas: 0, viajes: 0, gratis: 0, cerca: [] };
}

/** El bloque que lleva más tiempo sin usarse, si no queda sitio. */
function queSeOlvida({ cerca, configuracion }: Estado): number | null {
  if (cerca.length < configuracion.caben) return null;
  return cerca.reduce((viejo, copia) => (copia.usado < viejo.usado ? copia : viejo)).bloque;
}

function leer(estado: Estado, dato: number): Transicion<Estado, Suceso> {
  const { configuracion, cerca } = estado;
  const bloque = bloqueDe(dato, configuracion);
  const hechas = estado.hechas + 1;
  if (cerca.some((copia) => copia.bloque === bloque)) {
    return {
      estado: {
        ...estado,
        hechas,
        gratis: estado.gratis + 1,
        cerca: cerca.map((copia) => (copia.bloque === bloque ? { bloque, usado: hechas } : copia)),
      },
      sucesos: [{ tipo: 'gratis', dato, bloque }],
    };
  }
  const olvidado = queSeOlvida(estado);
  return {
    estado: {
      ...estado,
      hechas,
      viajes: estado.viajes + 1,
      cerca: [...cerca.filter((copia) => copia.bloque !== olvidado), { bloque, usado: hechas }],
    },
    sucesos: [{ tipo: 'viaje', dato, bloque: datosDe(bloque, configuracion), olvidado, antes: null }],
  };
}

function hastaElViaje(partida: Estado): Transicion<Estado, Suceso> {
  let estado = partida;
  for (const dato of partida.orden.slice(partida.hechas)) {
    const { estado: siguiente, sucesos } = leer(estado, dato);
    const antes = estado.gratis - partida.gratis;
    estado = siguiente;
    if (siguiente.viajes > partida.viajes) {
      return {
        estado,
        sucesos: sucesos.map((suceso) => (suceso.tipo === 'viaje' ? { ...suceso, antes } : suceso)),
      };
    }
  }
  return { estado, sucesos: [{ tipo: 'resto-gratis', lecturas: estado.hechas - partida.hechas }] };
}

function linea(partida: Estado): Transicion<Estado, Suceso> {
  const { configuracion, orden, hechas } = partida;
  const largo = largoDeLinea(configuracion);
  const numero = Math.floor(hechas / largo);
  const estado = orden
    .slice(hechas, (numero + 1) * largo)
    .reduce((actual, dato) => leer(actual, dato).estado, partida);
  return {
    estado,
    sucesos: [
      {
        tipo: 'linea',
        recorrido: configuracion.recorrido,
        numero,
        entera: hechas % largo === 0,
        viajes: estado.viajes - partida.viajes,
        gratis: estado.gratis - partida.gratis,
      },
    ],
  };
}

function reducir(estado: Estado, { tipo }: Accion): Transicion<Estado, Suceso> {
  const dato = estado.orden[estado.hechas];
  if (dato === undefined) {
    return { estado, sucesos: [{ tipo: 'nada-que-leer', datos: estado.orden.length }] };
  }
  if (tipo === 'leer') return leer(estado, dato);
  return tipo === 'linea' ? linea(estado) : hastaElViaje(estado);
}

const invariantes: readonly Invariante<Estado>[] = [
  {
    nombre: 'Cerca nunca hay más bloques de los que caben, ni dos copias del mismo',
    seCumple: ({ cerca, configuracion }) =>
      cerca.length <= configuracion.caben && new Set(cerca.map(({ bloque }) => bloque)).size === cerca.length,
  },
  {
    nombre: 'Cada lectura es un viaje o sale gratis',
    seCumple: ({ viajes, gratis, hechas }) => viajes + gratis === hechas,
  },
  {
    nombre: 'Un viaje no puede servir para más de `B` lecturas',
    seCumple: ({ viajes, hechas, configuracion }) => hechas <= viajes * configuracion.porBloque,
  },
  {
    nombre: 'En orden se hacen los viajes justos, las lecturas entre `B` redondeando hacia arriba',
    seCumple: ({ viajes, hechas, configuracion }) => viajes === Math.ceil(hechas / configuracion.porBloque),
    exigible: ({ configuracion }) => configuracion.recorrido === 'por-filas',
  },
];

export const motor: Motor<Configuracion, Estado, Accion, Suceso> = {
  id: 'ins-memoria-externa',
  iniciar,
  reducir,
  siguiente: ({ hechas, orden, configuracion }) =>
    hechas < orden.length ? { tipo: configuracion.ritmo === 'dato' ? 'leer' : 'linea' } : null,
  describir,
  narrar,
  piezas,
  examinar,
  invariantes,
};
