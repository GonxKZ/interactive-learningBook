/**
 * Dónde va cada hoja de papel en cada instante. Geometría pura: ni colores, ni trazos, ni navegador.
 *
 * Las medidas van en dos unidades que no se mezclan: lo ancho, en bytes; lo alto, en cuartos de rem. Así la
 * misma escena sirve para construir la página, donde no se sabe cuánto medirá la pantalla, y para moverla
 * en el navegador, y al subir el tamaño de letra crecen las filas sin que los bytes pierdan la escala.
 *
 * Las direcciones crecen hacia abajo en todas partes. La pila va hacia direcciones más bajas, así que cada
 * llamada nueva cae encima de la que la hizo: es un montón de hojas de verdad.
 */
import type { DatoEnMemoria, InstanteDeEjecucion, MarcoDeLlamada } from '#dominio/evidencia/evidencia.ts';
import { seCuentanJuntas } from './cambios.ts';
import type { Historia } from './cambios.ts';
import { filasDe, PALABRA } from './filas.ts';
import type { Fila, LugarDelResto } from './filas.ts';
import { destinoDe, esRaizDeBloque, hojas, sinLasQueEsperanSuSitio } from './memoria.ts';
import type { Ficha, Memoria } from './memoria.ts';

export interface Caja {
  readonly x: number;
  readonly y: number;
  readonly ancho: number;
  readonly alto: number;
}

/** Lo que hay impreso en una hoja. Su caja se cuenta desde la esquina de la hoja. */
export type Impreso = { readonly id: string; readonly caja: Caja } & (
  | {
      readonly clase: 'casilla';
      readonly dato: DatoEnMemoria;
      readonly nombre: string;
      /** El primer byte del dato que hay en esta casilla. */
      readonly byte: number;
    }
  | {
      readonly clase: 'rotulo';
      readonly dato: DatoEnMemoria;
      /** Lo que nombra es tan estrecho que el nombre se escribe hacia la izquierda. */
      readonly alReves: boolean;
    }
  | { readonly clase: 'relleno'; readonly bytes: number }
  | { readonly clase: 'hueco'; readonly bytes: number }
  | { readonly clase: 'guardados'; readonly vuelveA: MarcoDeLlamada | null; readonly bytes: number }
  | {
      readonly clase: 'resto';
      /** El compuesto al que le faltan. */
      readonly de: DatoEnMemoria;
      readonly cuantos: number;
      readonly lugar: LugarDelResto;
    }
  /** Por aquí va doblada la hoja: lo que guarda no se toca en este paso. */
  | { readonly clase: 'doblez'; readonly de: readonly DatoEnMemoria[] }
);

/** Cuánto se enseña de una hoja. Lo que no cabe se cierra; no se encoge la letra. */
export type Detalle = 'entera' | 'apretada' | 'doblada' | 'cerrada' | 'canto';

export interface Hoja {
  readonly id: string;
  readonly caja: Caja;
  /** Cuántas hojas hay debajo. */
  readonly nivel: number;
  readonly detalle: Detalle;
  readonly impresos: readonly Impreso[];
  readonly que:
    | {
        readonly clase: 'marco';
        readonly marco: MarcoDeLlamada;
        readonly activo: boolean;
      }
    | {
        readonly clase: 'bloque';
        readonly numero: number;
        /** `null` si el lenguaje no lo dice, como en Python y en Java. */
        readonly bytes: number | null;
        readonly tipo: string;
        readonly libre: boolean;
      }
    | { readonly clase: 'region'; readonly nombre: string; readonly queGuarda: string }
    | {
        readonly clase: 'devuelto';
        readonly funcion: string;
        readonly valor: string;
        readonly apuntaA: string | null;
      };
}

/** Un letrero suelto sobre la mesa: el nombre de una zona o cuántas hojas hay de canto. */
export interface Letrero {
  readonly id: string;
  readonly caja: Caja;
  readonly clase: 'zona' | 'cantos';
  readonly texto: string;
}

export interface Punto {
  readonly x: number;
  readonly y: number;
}

export type Lado = 'derecha' | 'izquierda';

/** Un hilo atado a un puntero y a lo que señala. */
export interface Hilo {
  /** El identificador del puntero. */
  readonly id: string;
  readonly desde: Punto;
  readonly hasta: Punto;
  /** Por qué lado sale y por cuál entra. */
  readonly sale: Lado;
  readonly entra: Lado;
  /** Cuánto se separa del borde al dar la vuelta, si sale y entra por el mismo lado. */
  readonly holgura: number;
  /** Por debajo de la casilla señalada, si no toca el borde de su hoja: de dónde a dónde. */
  readonly riel: number;
  /** Cuánto corre por dentro de su casilla antes de salir: nace donde iría el valor. */
  readonly arranque: number;
  /** Lo que señala ya no existe. */
  readonly suelto: boolean;
  readonly deHoja: string;
  readonly aHoja: string;
  /** Sale de la función en curso o de algo a lo que ella llega. */
  readonly cerca: boolean;
}

export interface Escena {
  readonly hojas: ReadonlyMap<string, Hoja>;
  readonly letreros: readonly Letrero[];
  readonly hilos: ReadonlyMap<string, Hilo>;
}

/** Con qué mesa se cuenta. */
export interface Mesa {
  /** Las zonas, una al lado de otra; si no, una encima de otra, como en el mapa de memoria de un proceso. */
  readonly enFila: boolean;
  /** Se ven los bytes de cada casilla, además de su valor. */
  readonly conBytes: boolean;
  /** El alto que no se puede pasar, en cuartos de rem. */
  readonly alto: number;
}

const MARGEN = 1.5;
const CANAL = 3;
const ALTO = {
  zona: 6,
  pestana: 7,
  rotulo: 4.5,
  hueco: 4.5,
  guardados: 6,
  resto: 5,
  cerrada: 7,
  canto: 1.5,
  devuelto: 11,
  separacion: 2,
} as const;
/** Los bytes de ancho en los que cabe el nombre de casi cualquier variable. */
const NOMBRE_MINIMO = 4;
/** Lo mínimo para que se lea cuántas hojas hay de canto. */
const CANTOS_CON_LETRERO = 6;
/** Cuántas filas de un mismo array se enseñan, si hay sitio. */
const FILAS_SEGUIDAS = [32, 16, 8, 4, 3] as const;
/** Las de un bloque del que solo hay sitio para lo que se acaba de escribir. */
const POCAS_FILAS = 3;

interface Zona {
  readonly id: string;
  readonly nombre: string;
}

const esMenos = (uno: Detalle, otro: Detalle): boolean =>
  DE_MENOS_A_MAS.indexOf(uno) < DE_MENOS_A_MAS.indexOf(otro);

/** Lo que mide una casilla en cada detalle. */
function altoDeFila(mesa: Mesa, detalle: Detalle): number {
  if (detalle === 'apretada' || detalle === 'doblada') return 6.5;
  return mesa.conBytes ? 13 : 10;
}

function suma(numeros: readonly number[]): number {
  return numeros.reduce((a, b) => a + b, 0);
}

interface Contenido {
  readonly impresos: readonly Impreso[];
  readonly alto: number;
}

/** Imprime unas filas en una hoja, a partir de `y`. */
function imprimir(id: string, filas: readonly Fila[], y: number, altoDeUna: number): Contenido {
  const impresos: Impreso[] = [];
  let cursor = y;
  const poner = (impreso: Impreso): void => {
    impresos.push(impreso);
  };
  for (const fila of filas) {
    if (fila.clase === 'hueco') {
      const caja = { x: 0, y: cursor, ancho: PALABRA, alto: ALTO.hueco };
      poner({ id: `${id}~${fila.desplazamiento}`, clase: 'hueco', bytes: fila.bytes, caja });
      cursor += ALTO.hueco;
      continue;
    }
    if (fila.clase === 'resto') {
      const caja = { x: 0, y: cursor, ancho: PALABRA, alto: ALTO.resto };
      const { de, cuantos, lugar } = fila;
      const cual = lugar === 'entre' ? `${lugar}-${fila.fila}` : lugar;
      poner({ id: `${de.id}~${cual}`, clase: 'resto', de, cuantos, lugar, caja });
      cursor += ALTO.resto;
      continue;
    }
    if (fila.clase === 'doblez') {
      const caja = { x: 0, y: cursor, ancho: PALABRA, alto: ALTO.resto };
      poner({ id: `${fila.de[0]?.id ?? id}~doblez`, clase: 'doblez', de: fila.de, caja });
      cursor += ALTO.resto;
      continue;
    }
    if (fila.rotulos.length > 0) {
      fila.rotulos.forEach(({ dato, x }, i) => {
        const hasta = fila.rotulos[i + 1]?.x ?? PALABRA;
        const alReves = i === 0 && hasta - x < NOMBRE_MINIMO;
        const desde = alReves ? Math.max(0, hasta - NOMBRE_MINIMO) : x;
        poner({
          id: `${dato.id}~rotulo`,
          clase: 'rotulo',
          dato,
          alReves,
          caja: { x: desde, y: cursor, ancho: hasta - desde, alto: ALTO.rotulo },
        });
      });
      cursor += ALTO.rotulo;
    }
    for (const { x, ancho } of fila.rellenos) {
      const caja = { x, y: cursor, ancho, alto: altoDeUna };
      poner({ id: `${id}~${fila.desplazamiento + x}`, clase: 'relleno', bytes: ancho, caja });
    }
    for (const { dato, nombre, byte, x, ancho } of fila.piezas) {
      const caja = { x, y: cursor, ancho, alto: altoDeUna };
      poner({ id: byte === 0 ? dato.id : `${dato.id}~${byte}`, clase: 'casilla', dato, nombre, byte, caja });
    }
    cursor += altoDeUna;
  }
  return { impresos, alto: cursor };
}

/** Qué hay que tener a la vista en un instante. */
interface Enfoque {
  /** Lo último que se ha escrito: de un array largo se enseña esa parte. */
  readonly interes: string | null;
  /** Lo que se acaba de escribir, lo que se va a escribir y de dónde sale. */
  readonly aLaVista: ReadonlySet<string>;
  /** Las hojas en las que se acaba de escribir: es lo que cuenta la frase, y nunca se cierran. */
  readonly escritas: ReadonlySet<string>;
  /** Lo que se acaba de escribir, y nada más. */
  readonly recien: ReadonlySet<string>;
  /** La frase no nombra lo escrito casilla a casilla: dice cuántas son y de qué. */
  readonly juntas: boolean;
  /** Cuántas filas de cada compuesto se dejan ver en una hoja doblada. Por omisión, las de siempre. */
  readonly filas?: number;
}
const SIN_ENFOQUE: Enfoque = {
  interes: null,
  aLaVista: new Set(),
  escritas: new Set(),
  recien: new Set(),
  juntas: false,
};

/**
 * Lo que se va dejando de ver en una hoja doblada si aún así no cabe. Primero, lo que se va a escribir y de dónde sale.
 * Después, filas de cada compuesto, hasta quedarse en una y cuántas faltan.
 */
const conMenosALaVista = (enfoque: Enfoque): readonly Enfoque[] => {
  const soloLoEscrito = { ...enfoque, aLaVista: enfoque.recien };
  return [soloLoEscrito, { ...soloLoEscrito, filas: 2 }, { ...soloLoEscrito, filas: 1 }];
};

/** Lo recién escrito que la frase nombra casilla a casilla, y que por eso tiene que verse. */
const sueltas = ({ recien, juntas }: Enfoque): ReadonlySet<string> | undefined =>
  juntas ? undefined : recien;

/**
 * Cuántas filas de cada compuesto hacen falta para que se vea todo lo que nombra la frase. Una basta si solo se ha
 * escrito en un campo, o si la frase dice cuántas casillas han cambiado. Al enlazar una lista se escriben dos.
 */
function filasParaVerLoEscrito(datos: readonly DatoEnMemoria[], { recien, juntas }: Enfoque): number {
  if (juntas) return 1;
  return Math.max(
    1,
    ...datos.map((dato) => {
      const suyas = hojas(dato);
      const primera = suyas.findIndex(({ id }) => recien.has(id));
      const ultima = suyas.findLastIndex(({ id }) => recien.has(id));
      // Detrás de lo que interesa se deja ver otra fila, y no le puede quitar el sitio a la primera.
      return primera === ultima ? 1 : Math.min(suyas.length, ultima - primera + 2);
    }),
  );
}

/** De enseñar menos a enseñar más. */
const DE_MENOS_A_MAS = ['canto', 'cerrada', 'doblada', 'apretada', 'entera'] as const;

/**
 * Cómo se reparte el sitio de una pila: `holgada`, abriendo todo lo que quepa; `sin-doblar`, igual, pero sin tocar la
 * función en curso aunque no quepa; `justa`, lo menos que puede ocupar.
 */
type Holgura = 'holgada' | 'sin-doblar' | 'justa';

/** Lo que se enseña de una llamada, y con qué a la vista si va doblada. */
interface MarcoRepartido {
  readonly marco: MarcoDeLlamada;
  readonly detalle: Detalle;
  readonly alto: number;
  readonly enfoque: Enfoque;
}

/** Cuánto se enseña de lo que no es pila, y cuánto queda para las pilas. */
interface Reparto {
  readonly detalles: ReadonlyMap<string, Detalle>;
  readonly derecha: number;
}

/** Lo que no cambia de un instante a otro: qué zonas hay y en qué orden están los bloques. */
interface Plano {
  readonly hilos: readonly Zona[];
  readonly hayRegiones: boolean;
  /** Encima de lo que no es pila se lee qué es. Es lo primero que se quita si falta sitio: cada hoja lleva su nombre. */
  readonly conLetreroDeFijas: boolean;
  readonly conLetreroDelMonton: boolean;
  readonly hayMonton: boolean;
  /** Un sitio por cada dirección en la que ha empezado un bloque, en orden. */
  readonly sitios: readonly { readonly bloques: readonly string[]; readonly desde: number | null }[];
  readonly altoDeSitio: readonly number[];
  readonly detalleDelMonton: Detalle;
  readonly detalleDeRegiones: Detalle;
  readonly alto: number;
  /** No cabe todo abierto a la vez: en cada instante se abre lo que importa en él y lo demás se cierra. */
  readonly porInstantes: boolean;
}

/** Todas las escenas de una ejecución para una mesa. Cada una se calcula cuando se pide. */
export class Disposicion {
  readonly mesa: Mesa;
  /** Lo que mide la escena más grande. No cambia mientras se avanza: la página no se mueve. */
  readonly ancho: number;
  readonly alto: number;
  readonly #historia: Historia;
  readonly #plano: Plano;
  readonly #enfoques: readonly Enfoque[];
  readonly #escenas = new Map<number, Escena>();
  readonly #repartos = new Map<number, Reparto>();
  #seguidas: number = FILAS_SEGUIDAS[0];

  constructor(historia: Historia, mesa: Mesa) {
    this.mesa = mesa;
    this.#historia = historia;
    this.#enfoques = enfoquesDe(historia);
    this.#seguidas = this.#cuantasSeguidas();
    this.#plano = this.#planear();
    this.alto = this.#plano.alto;
    const { hilos, hayMonton, hayRegiones } = this.#plano;
    const columnas = mesa.enFila ? hilos.length + (hayMonton || hayRegiones ? 1 : 0) : 1;
    this.ancho = MARGEN * 2 + columnas * PALABRA + (columnas - 1) * CANAL;
  }

  /** Ha habido que cerrar algo para que quepa: con más sitio se vería más. */
  get ajustada(): boolean {
    const { porInstantes, detalleDelMonton, detalleDeRegiones } = this.#plano;
    return porInstantes || detalleDelMonton !== 'entera' || detalleDeRegiones !== 'entera';
  }

  escena(indice: number): Escena {
    let escena = this.#escenas.get(indice);
    if (escena === undefined) {
      escena = this.#componer(indice);
      this.#escenas.set(indice, escena);
    }
    return escena;
  }

  // — Lo que vale para toda la ejecución ——————————————————————————————————————————————

  /** Las más que se puedan sin que la función en curso ocupe sola casi toda la mesa. */
  #cuantasSeguidas(): number {
    const { instantes } = this.#historia;
    const hueco = this.mesa.alto * (this.mesa.enFila ? 0.66 : 0.4);
    const cabe = (): boolean =>
      instantes.every(({ hilos }) =>
        hilos.every(({ pila }) => {
          const marco = pila.at(-1);
          return marco === undefined || this.#imprimirMarco(marco, 'entera', SIN_ENFOQUE, null).alto <= hueco;
        }),
      );
    for (const seguidas of FILAS_SEGUIDAS) {
      this.#seguidas = seguidas;
      if (cabe()) break;
    }
    return this.#seguidas;
  }

  #planear(): Plano {
    const { instantes } = this.#historia;
    const hilos = new Map<string, Zona>();
    const sitios = new Map<string, { bloques: string[]; desde: number | null }>();
    for (const { hilos: deAhora, dinamica } of instantes) {
      for (const { id, nombre } of deAhora) hilos.set(id, { id, nombre });
      for (const { id, desplazamiento } of dinamica) {
        const clave = desplazamiento === undefined ? id : String(desplazamiento);
        const sitio = sitios.get(clave) ?? { bloques: [], desde: desplazamiento ?? null };
        sitios.set(clave, sitio);
        if (!sitio.bloques.includes(id)) sitio.bloques.push(id);
      }
    }
    const enOrden = [...sitios.values()].toSorted((a, b) => (a.desde ?? Infinity) - (b.desde ?? Infinity));
    const comun = {
      hilos: [...hilos.values()].toSorted((a, b) => a.id.localeCompare(b.id, 'es', { numeric: true })),
      hayRegiones: instantes.some(({ regiones }) => regiones.length > 0),
      conLetreroDeFijas: instantes.some(({ regiones }) => regiones.length > 0),
      hayMonton: enOrden.length > 0,
      conLetreroDelMonton: enOrden.length > 0,
      sitios: enOrden,
    };

    // De más a menos detalle, el primero con el que cabe todo.
    const detalles: readonly (readonly [Detalle, Detalle])[] = [
      ['entera', 'entera'],
      ['entera', 'apretada'],
      ['apretada', 'apretada'],
    ];
    const { enFila, alto: tope } = this.mesa;
    for (const [detalleDeRegiones, detalleDelMonton] of detalles) {
      const altoDeSitio = comun.sitios.map(({ bloques }) =>
        Math.max(...bloques.map((id) => this.#altoDeBloque(id, detalleDelMonton))),
      );
      const parcial = { ...comun, detalleDeRegiones, detalleDelMonton, altoDeSitio, porInstantes: false };
      const derecha = this.#altoDeLaDerecha(parcial);
      const paraPilas = enFila ? tope : (tope - derecha - this.#entre(parcial)) / comun.hilos.length;
      const pila = this.#altoDeLasPilas(paraPilas);
      const alto = enFila
        ? Math.max(derecha, pila)
        : derecha + this.#entre(parcial) + pila * comun.hilos.length;
      if (alto <= tope) return { ...parcial, alto };
    }
    // Ni así: cada instante abre lo suyo, y la mesa mide siempre lo mismo.
    const porInstantes: Plano = {
      ...comun,
      detalleDeRegiones: 'cerrada',
      detalleDelMonton: 'cerrada',
      altoDeSitio: comun.sitios.map(() => ALTO.cerrada),
      alto: tope,
      porInstantes: true,
    };
    const intentos = [
      porInstantes,
      { ...porInstantes, conLetreroDeFijas: false },
      { ...porInstantes, conLetreroDeFijas: false, conLetreroDelMonton: false },
    ];
    let mejor = porInstantes;
    for (const intento of intentos) {
      this.#repartos.clear();
      mejor = { ...intento, alto: this.#altoPorInstantes(intento) };
      if (mejor.alto <= tope || enFila) break;
    }
    return mejor;
  }

  /** Lo que mide la mesa si en cada instante se abre solo lo que importa en él. */
  #altoPorInstantes(plano: Plano): number {
    const { enFila, alto: tope } = this.mesa;
    const cuantas = plano.hilos.length;
    return Math.max(
      tope,
      ...this.#historia.instantes.map((instante, indice) => {
        const { derecha } = this.#repartirLaDerecha(plano, indice);
        const libre = enFila ? tope : (tope - derecha - this.#entre(plano)) / cuantas;
        const pila = Math.max(...instante.hilos.map((hilo) => this.#altoDePila(indice, hilo.pila, libre)));
        return enFila ? Math.max(derecha, pila) : derecha + this.#entre(plano) + pila * cuantas;
      }),
    );
  }

  /** Lo que separa las pilas de lo que hay encima, si van una zona debajo de otra. */
  #entre({ hayMonton, hayRegiones }: Pick<Plano, 'hayMonton' | 'hayRegiones'>): number {
    return hayMonton || hayRegiones ? ALTO.separacion * 2 : 0;
  }

  /** Lo que mide la pila más alta si no se dobla ninguna función. */
  #altoDeLasPilas(hueco: number): number {
    return Math.max(
      ...this.#historia.instantes.map(({ hilos }, indice) =>
        Math.max(...hilos.map(({ pila }) => this.#altoDePila(indice, pila, hueco, 'sin-doblar'))),
      ),
    );
  }

  /**
   * Qué hojas se abren en un instante cuando no caben todas. En las que se acaba de escribir se ve siempre lo escrito.
   * Las demás empiezan de canto y se van abriendo mientras quede sitio: antes las que señala la función en curso.
   */
  #repartirLaDerecha(plano: Omit<Plano, 'alto'>, indice: number): Reparto {
    const hecho = this.#repartos.get(indice);
    if (hecho !== undefined) return hecho;
    const { enFila, alto: tope } = this.mesa;
    const { instante } = this.#historia.memoria(indice);
    const { interes, escritas } = this.#enfoques[indice] ?? SIN_ENFOQUE;
    const hojasDeAhora = [...instante.regiones, ...instante.dinamica].map(({ id }) => id);
    const orden = porImportancia(this.#historia, indice, interes);
    const importa = (id: string): number => orden.get(id) ?? Infinity;
    const enOrden = hojasDeAhora.toSorted((a, b) => importa(a) - importa(b));
    const detalles = new Map<string, Detalle>(
      hojasDeAhora.map((id) => [id, escritas.has(id) ? 'doblada' : 'canto']),
    );
    const alto = (): number => this.#altoDeLaDerechaEn(plano, indice, detalles);
    // Con lo demás cerrado, lo menos que necesitan las pilas: la función en curso se dobla solo si no cabe de otra forma.
    const paraPilas = (tope - this.#entre(plano) - alto()) / plano.hilos.length;
    const pila = Math.max(
      ...instante.hilos.map((hilo) => this.#altoDePila(indice, hilo.pila, paraPilas, 'justa')),
    );
    const libre = enFila ? tope : tope - this.#entre(plano) - pila * plano.hilos.length;
    for (const [lugar, detalle] of DE_MENOS_A_MAS.entries()) {
      for (const id of enOrden) {
        const antes = detalles.get(id);
        // De una en una: la que no ha podido cerrarse tampoco va a abrirse.
        if (antes === undefined || antes !== DE_MENOS_A_MAS[lugar - 1]) continue;
        detalles.set(id, detalle);
        if (alto() > libre) detalles.set(id, antes);
      }
    }
    const reparto = { detalles, derecha: alto() };
    this.#repartos.set(indice, reparto);
    return reparto;
  }

  #altoDeLaDerechaEn(
    { conLetreroDelMonton, conLetreroDeFijas, sitios }: Omit<Plano, 'alto'>,
    indice: number,
    detalles: ReadonlyMap<string, Detalle>,
  ): number {
    const { regiones } = this.#historia.instantes[indice] ?? { regiones: [] };
    const enfoque = this.#enfoques[indice] ?? SIN_ENFOQUE;
    const deRegiones = regiones.map(
      ({ id, datos }) => this.#imprimirRegion(id, datos, detalles.get(id) ?? 'cerrada', enfoque).alto,
    );
    const deBloques = sitios.flatMap(({ bloques }) => {
      const bloque = this.#bloqueEn(bloques, indice);
      return bloque === null ? [] : [this.#altoDeBloque(bloque.id, detalles.get(bloque.id) ?? 'cerrada')];
    });
    const altos = [...deRegiones, ...deBloques];
    return (
      (conLetreroDeFijas ? ALTO.zona : 0) +
      (conLetreroDelMonton ? ALTO.zona : 0) +
      suma(altos) +
      ALTO.separacion * altos.length
    );
  }

  /** El bloque que hay en un sitio: el último que ha empezado ahí. */
  #bloqueEn(bloques: readonly string[], indice: number): InstanteDeEjecucion['dinamica'][number] | null {
    const { contenedores } = this.#historia.memoria(indice);
    const id = bloques.findLast((uno) => contenedores.has(uno));
    const contenedor = id === undefined ? undefined : contenedores.get(id);
    return contenedor?.clase === 'bloque' ? contenedor.bloque : null;
  }

  readonly #altosDeBloque = new Map<string, number>();
  /** Lo que llega a medir un bloque en toda la ejecución: con lo de cada instante a la vista, que no siempre es igual. */
  #altoDeBloque(id: string, detalle: Detalle): number {
    const clave = `${detalle} ${id}`;
    const hecho = this.#altosDeBloque.get(clave);
    if (hecho !== undefined) return hecho;
    let alto = 0;
    let visto = '';
    for (const [indice, { dinamica }] of this.#historia.instantes.entries()) {
      const bloque = dinamica.find((uno) => uno.id === id);
      if (bloque === undefined) continue;
      const enfoque = this.#enfoques[indice] ?? SIN_ENFOQUE;
      const suyo = enfoque.interes?.startsWith(id) === true ? enfoque.interes : '';
      const ahora = `${suyo} ${bloque.contenido.length}`;
      if (ahora === visto) continue;
      visto = ahora;
      alto = Math.max(alto, this.#imprimirBloque(bloque, detalle, enfoque).alto);
    }
    this.#altosDeBloque.set(clave, alto);
    return alto;
  }

  #altoDeLaDerecha(plano: Omit<Plano, 'alto'>): number {
    const regiones = Math.max(
      0,
      ...this.#historia.instantes.map(({ regiones: deAhora }, indice) =>
        suma(
          deAhora.map(
            (region) =>
              this.#imprimirRegion(
                region.id,
                region.datos,
                plano.detalleDeRegiones,
                this.#enfoques[indice] ?? SIN_ENFOQUE,
              ).alto + ALTO.separacion,
          ),
        ),
      ),
    );
    const monton = plano.hayMonton
      ? ALTO.zona + suma(plano.altoDeSitio) + ALTO.separacion * plano.altoDeSitio.length
      : 0;
    return (plano.conLetreroDeFijas ? ALTO.zona : 0) + regiones + monton;
  }

  #altoDePila(
    indice: number,
    pila: readonly MarcoDeLlamada[],
    hueco: number,
    holgura: Holgura = 'holgada',
  ): number {
    const reservado =
      this.#historia.instantes[indice]?.devuelto === undefined ? 0 : ALTO.devuelto + ALTO.separacion;
    const enfoque = this.#enfoques[indice] ?? SIN_ENFOQUE;
    const reparto = this.#repartirPila(pila, hueco - ALTO.zona - reservado, enfoque, holgura);
    return ALTO.zona + suma(reparto.map((hoja) => hoja.alto)) + reservado;
  }

  // — Las hojas ————————————————————————————————————————————————————————————————————

  #imprimirMarco(
    marco: MarcoDeLlamada,
    detalle: Detalle,
    enfoque: Enfoque,
    llamante: MarcoDeLlamada | null,
  ): Contenido {
    if (detalle === 'cerrada') return { impresos: [], alto: ALTO.cerrada };
    if (detalle === 'canto') return { impresos: [], alto: ALTO.canto };
    const guardados = marco.guardados ?? [];
    const cima = Math.min(
      marco.tramo?.hasta ?? Infinity,
      ...guardados.map(({ desplazamiento }) => desplazamiento),
    );
    const tramo = marco.tramo === undefined ? undefined : { desde: marco.tramo.desde, hasta: cima };
    const doblada = detalle === 'doblada';
    const todas = filasDe(sinLasQueEsperanSuSitio(marco.datos), {
      tramo,
      maximo: doblada ? (enfoque.filas ?? this.#seguidas) : this.#seguidas,
      interes: enfoque.interes,
      recien: sueltas(enfoque),
      aLaVista: doblada ? enfoque.aLaVista : undefined,
    });
    // Con una fila de cada compuesto ya no va a escala, y los bytes que no son de nadie se callan.
    const filas =
      doblada && enfoque.filas !== undefined ? todas.filter(({ clase }) => clase !== 'hueco') : todas;
    const contenido = imprimir(marco.id, filas, ALTO.pestana, altoDeFila(this.mesa, detalle));
    // Doblada, no repite a dónde vuelve: lo dice la hoja que espera debajo.
    if (guardados.length === 0 || doblada) return contenido;
    const caja = { x: 0, y: contenido.alto, ancho: PALABRA, alto: ALTO.guardados };
    const bytes = suma(guardados.map((registro) => registro.bytes));
    return {
      impresos: [
        ...contenido.impresos,
        { id: `${marco.id}~vuelta`, clase: 'guardados', vuelveA: llamante, bytes, caja },
      ],
      alto: contenido.alto + ALTO.guardados,
    };
  }

  #imprimirBloque(
    bloque: InstanteDeEjecucion['dinamica'][number],
    detalle: Detalle,
    enfoque: Enfoque,
  ): Contenido {
    if (detalle === 'cerrada') return { impresos: [], alto: ALTO.cerrada };
    if (detalle === 'canto') return { impresos: [], alto: ALTO.canto };
    const [raiz] = bloque.contenido;
    const filas =
      raiz === undefined
        ? filasDe([], {
            tramo: bloque.bytes === null ? undefined : { desde: 0, hasta: bloque.bytes },
            maximo: this.#seguidas,
          })
        : filasDe(bloque.contenido, {
            maximo: detalle === 'doblada' ? POCAS_FILAS : this.#seguidas,
            interes: enfoque.interes,
            recien: sueltas(enfoque),
            sinRotulo: raiz.id,
          });
    return imprimir(bloque.id, filas, ALTO.pestana, altoDeFila(this.mesa, detalle));
  }

  #imprimirRegion(
    id: string,
    datos: readonly DatoEnMemoria[],
    detalle: Detalle,
    enfoque: Enfoque,
  ): Contenido {
    if (detalle === 'cerrada') return { impresos: [], alto: ALTO.cerrada };
    if (detalle === 'canto') return { impresos: [], alto: ALTO.canto };
    // Entre dos variables del ejemplo puede haber cientos de bytes de la biblioteca: no se cuentan.
    const doblada = detalle === 'doblada';
    const filas = filasDe(datos, {
      maximo: doblada ? filasParaVerLoEscrito(datos, enfoque) : 2,
      interes: enfoque.interes,
      recien: sueltas(enfoque),
      aLaVista: doblada ? enfoque.aLaVista : undefined,
    }).filter(({ clase }) => clase !== 'hueco');
    return imprimir(id, filas, ALTO.pestana, altoDeFila(this.mesa, detalle));
  }

  /** Cuánto se enseña de cada llamada. Si con todo doblado no cabe, se dobla más: menos cosas a la vista. */
  #repartirPila(
    pila: readonly MarcoDeLlamada[],
    hueco: number,
    enfoque: Enfoque,
    holgura: Holgura = 'holgada',
  ): readonly MarcoRepartido[] {
    let reparto = this.#repartirCon(pila, hueco, enfoque, holgura);
    if (holgura === 'sin-doblar') return reparto;
    for (const menos of conMenosALaVista(enfoque)) {
      if (suma(reparto.map(({ alto }) => alto)) <= hueco) break;
      const otro = this.#repartirCon(pila, hueco, menos, holgura);
      if (this.#seVeLoEscrito(otro)) reparto = otro;
    }
    return reparto;
  }

  /** Lo que nombra la frase no se esconde nunca. Si solo dice cuántas casillas han cambiado, basta con ver alguna. */
  #seVeLoEscrito(reparto: readonly MarcoRepartido[]): boolean {
    return reparto.every(({ marco, detalle, enfoque }) => {
      const escritas = marco.datos.flatMap(hojas).filter(({ id }) => enfoque.recien.has(id));
      if (enfoque.juntas || escritas.length === 0) return true;
      const { impresos } = this.#imprimirMarco(marco, detalle, enfoque, null);
      const vistas = new Set(impresos.flatMap((uno) => (uno.clase === 'casilla' ? [uno.dato.id] : [])));
      return escritas.every(({ id }) => vistas.has(id));
    });
  }

  /**
   * De la más reciente a la más antigua. La que se ejecuta, entera. Las demás se cierran cuando no caben, y las que ni
   * cerradas caben se quedan de canto.
   */
  #repartirCon(
    pila: readonly MarcoDeLlamada[],
    hueco: number,
    enfoque: Enfoque,
    holgura: Holgura,
  ): readonly MarcoRepartido[] {
    const recientes = pila.toReversed();
    const altoCon = (marco: MarcoDeLlamada, detalle: Detalle): number =>
      this.#imprimirMarco(marco, detalle, enfoque, null).alto + (detalle === 'canto' ? 0 : 1);
    const detalles: Detalle[] = recientes.map(({ id }, lugar) => {
      if (lugar === 0) return 'entera';
      if (enfoque.escritas.has(id)) return 'doblada';
      return lugar === recientes.length - 1 ? 'cerrada' : 'canto';
    });
    const total = (): number =>
      suma(recientes.map((marco, lugar) => altoCon(marco, detalles[lugar] ?? 'canto')));
    if (holgura === 'justa' || total() > hueco) detalles[0] = 'apretada';
    // Si ni así cabe, de lo suyo se ve solo lo que se toca en este paso.
    if (holgura !== 'sin-doblar' && total() > hueco) detalles[0] = 'doblada';
    const mejorar = (a: Detalle): void => {
      for (const [lugar] of recientes.entries()) {
        const antes = detalles[lugar];
        if (lugar === 0 || antes === undefined || !esMenos(antes, a)) continue;
        detalles[lugar] = a;
        if (total() <= hueco) continue;
        detalles[lugar] = antes;
        return;
      }
    };
    if (holgura !== 'justa') mejorar('cerrada');
    if (holgura !== 'justa' && !detalles.includes('canto')) {
      mejorar('apretada');
      if (!detalles.includes('cerrada')) mejorar('entera');
    }
    return recientes.map((marco, lugar) => {
      const detalle = detalles[lugar] ?? 'canto';
      return { marco, detalle, alto: altoCon(marco, detalle), enfoque };
    });
  }

  // — Una escena ———————————————————————————————————————————————————————————————————

  #componer(indice: number): Escena {
    const memoria = this.#historia.memoria(indice);
    const { instante } = memoria;
    const enfoque = this.#enfoques[indice] ?? SIN_ENFOQUE;
    const hojasPuestas = new Map<string, Hoja>();
    const letreros: Letrero[] = [];
    const {
      hilos,
      hayMonton,
      hayRegiones,
      conLetreroDeFijas,
      conLetreroDelMonton,
      sitios,
      altoDeSitio,
      alto,
      porInstantes,
    } = this.#plano;
    const reparto = porInstantes ? this.#repartirLaDerecha(this.#plano, indice) : null;
    const altoDerecha = reparto?.derecha ?? this.#altoDeLaDerecha(this.#plano);
    const detalleDe = (id: string, deTodos: Detalle): Detalle => reparto?.detalles.get(id) ?? deTodos;
    const hayDerecha = hayMonton || hayRegiones;
    const letrero = (id: string, texto: string, x: number, y: number): void => {
      letreros.push({ id, clase: 'zona', texto, caja: { x, y, ancho: PALABRA, alto: ALTO.zona } });
    };

    // Lo que no es pila: arriba del todo, porque son las direcciones más bajas.
    const xDerecha = this.mesa.enFila && hayDerecha ? MARGEN + hilos.length * (PALABRA + CANAL) : MARGEN;
    let y = 0;
    if (hayRegiones) {
      if (conLetreroDeFijas) {
        letrero('~fijas', 'Memoria fija', xDerecha, y);
        y += ALTO.zona;
      }
      for (const region of instante.regiones) {
        const detalle = detalleDe(region.id, this.#plano.detalleDeRegiones);
        const { impresos, alto: suyo } = this.#imprimirRegion(region.id, region.datos, detalle, enfoque);
        hojasPuestas.set(region.id, {
          id: region.id,
          caja: { x: xDerecha, y, ancho: PALABRA, alto: suyo },
          nivel: 0,
          detalle,
          impresos,
          que: { clase: 'region', nombre: region.nombre, queGuarda: region.queGuarda },
        });
        y += suyo + ALTO.separacion;
      }
    }
    if (hayMonton) {
      // El montón empieza donde cabría la mayor de las regiones: que aparezca una no lo empuja.
      const monton = ALTO.zona + suma(altoDeSitio) + ALTO.separacion * altoDeSitio.length;
      if (reparto === null) y = Math.max(y, altoDerecha - monton);
      if (conLetreroDelMonton) {
        letrero('~monton', 'Montón', xDerecha, y);
        y += ALTO.zona;
      }
      for (const [lugar, { bloques }] of sitios.entries()) {
        const bloque = this.#bloqueEn(bloques, indice);
        const contenedor = bloque === null ? undefined : memoria.contenedores.get(bloque.id);
        const reservado = altoDeSitio[lugar] ?? 0;
        let ocupa = reparto === null ? reservado : 0;
        if (bloque !== null && contenedor?.clase === 'bloque') {
          const { numero } = contenedor;
          const detalle = detalleDe(bloque.id, this.#plano.detalleDelMonton);
          const { impresos, alto: suyo } = this.#imprimirBloque(bloque, detalle, enfoque);
          const libre = bloque.estado === 'liberado';
          const mayor = this.#altoDeBloque(bloque.id, detalle);
          if (reparto !== null) ocupa = mayor + ALTO.separacion;
          hojasPuestas.set(bloque.id, {
            id: bloque.id,
            caja: {
              x: xDerecha,
              y,
              ancho: PALABRA,
              alto: libre ? mayor : suyo,
            },
            nivel: libre ? 0 : 1,
            detalle,
            impresos: libre ? [] : impresos,
            que: {
              clase: 'bloque',
              numero,
              bytes: bloque.bytes,
              tipo: bloque.contenido[0]?.tipo ?? '',
              libre,
            },
          });
        }
        y += reparto === null ? ocupa + ALTO.separacion : ocupa;
      }
    }

    // Cada pila, apoyada en el fondo.
    const altoDeCada = this.mesa.enFila
      ? alto
      : (alto - altoDerecha - this.#entre(this.#plano)) / hilos.length;
    for (const [columna, zona] of hilos.entries()) {
      const x = this.mesa.enFila ? MARGEN + columna * (PALABRA + CANAL) : MARGEN;
      const fondo = this.mesa.enFila ? alto : alto - (hilos.length - 1 - columna) * altoDeCada;
      letrero(`~${zona.id}`, hilos.length === 1 ? 'Pila' : `Pila de ${zona.nombre}`, x, fondo - altoDeCada);
      const hilo = instante.hilos.find(({ id }) => id === zona.id);
      if (hilo === undefined) continue;
      const activo = instante.hilos[0] === hilo;
      const devuelto = activo ? instante.devuelto : undefined;
      const reservado = devuelto === undefined ? 0 : ALTO.devuelto + ALTO.separacion;
      const pila = this.#repartirPila(hilo.pila, altoDeCada - ALTO.zona - reservado, enfoque);
      let borde = fondo - suma(pila.map((hoja) => hoja.alto));
      if (devuelto !== undefined) {
        const ido = this.#historia.memoria(indice - 1).contenedores.get(devuelto.marco);
        const funcion = ido?.clase === 'marco' ? ido.marco.funcion : '';
        hojasPuestas.set(`${devuelto.marco}~devuelto`, {
          id: `${devuelto.marco}~devuelto`,
          caja: { x, y: borde - ALTO.devuelto - ALTO.separacion, ancho: PALABRA, alto: ALTO.devuelto },
          nivel: pila.length + 1,
          detalle: 'entera',
          impresos: [],
          que: { clase: 'devuelto', funcion, valor: devuelto.valor, apuntaA: devuelto.apuntaA },
        });
      }
      const cantos = pila.filter(({ detalle }) => detalle === 'canto');
      let primerCanto: number | null = null;
      for (const [lugar, { marco, detalle, alto: suyo, enfoque: conEste }] of pila.entries()) {
        const llamante = pila[lugar + 1]?.marco ?? null;
        const { impresos, alto: impreso } = this.#imprimirMarco(marco, detalle, conEste, llamante);
        if (detalle === 'canto') primerCanto ??= borde;
        hojasPuestas.set(marco.id, {
          id: marco.id,
          caja: { x, y: borde, ancho: PALABRA, alto: impreso },
          nivel: pila.length - 1 - lugar,
          detalle,
          impresos,
          que: {
            clase: 'marco',
            marco,
            activo: activo && lugar === 0,
          },
        });
        borde += suyo;
      }
      if (primerCanto !== null && cantos.length * ALTO.canto >= CANTOS_CON_LETRERO) {
        letreros.push({
          id: `~${zona.id}~cantos`,
          clase: 'cantos',
          texto: `${cantos.length} llamadas más`,
          caja: { x, y: primerCanto, ancho: PALABRA, alto: cantos.length * ALTO.canto },
        });
      }
    }
    return { hojas: hojasPuestas, letreros, hilos: this.#tender(memoria, hojasPuestas) };
  }

  // — Los hilos ————————————————————————————————————————————————————————————————————

  /** Dónde se ve un dato: su casilla o, si su hoja está cerrada, la hoja. */
  #lugarDe(memoria: Memoria, puestas: ReadonlyMap<string, Hoja>, id: string, byte: number): Lugar | null {
    const ficha = memoria.fichas.get(id);
    const contenedor = ficha?.contenedor.id ?? id;
    const hoja = puestas.get(contenedor) ?? this.#laDeSuSitio(puestas, contenedor);
    if (hoja === undefined) return null;
    const entera: Lugar = {
      hoja,
      caja: { ...hoja.caja, alto: Math.min(hoja.caja.alto, ALTO.pestana) },
      oculto: false,
    };
    if (ficha === undefined || esRaizDeBloque(ficha)) return entera;
    const suyas = new Set(hojas(ficha.dato).map((dato) => dato.id));
    const casillas = hoja.impresos.filter(
      (impreso) =>
        impreso.clase === 'casilla' &&
        suyas.has(impreso.dato.id) &&
        (byte === 0 || (byte >= impreso.byte && byte < impreso.byte + impreso.caja.ancho)),
    );
    const [primera] = casillas;
    if (primera?.clase !== 'casilla') {
      // En un compuesto recortado o doblado, lo que no se ve está en la tira que dice cuántos faltan.
      const tira = tiraDe(hoja, memoria, ficha);
      if (tira === undefined) return entera;
      const caja = { ...tira.caja, x: hoja.caja.x + tira.caja.x, y: hoja.caja.y + tira.caja.y };
      return { hoja, caja, oculto: true };
    }
    const { x, y, ancho, alto } = primera.caja;
    const dentro = byte === 0 ? { x, ancho } : { x: x + byte - primera.byte, ancho: 1 };
    return {
      hoja,
      caja: { x: hoja.caja.x + dentro.x, y: hoja.caja.y + y, ancho: dentro.ancho, alto },
      oculto: false,
    };
  }

  /** La dirección de un bloque libre la puede tener ya otro bloque, y en ese sitio solo se ve una hoja. */
  #laDeSuSitio(puestas: ReadonlyMap<string, Hoja>, bloque: string): Hoja | undefined {
    const sitio = this.#plano.sitios.find(({ bloques }) => bloques.includes(bloque));
    return sitio?.bloques.map((id) => puestas.get(id)).findLast((hoja) => hoja !== undefined);
  }

  #tender(memoria: Memoria, puestas: ReadonlyMap<string, Hoja>): ReadonlyMap<string, Hilo> {
    const alcanzados = alcanzadosPor(memoria);
    const tendidos: Hilo[] = [];
    const atar = (id: string, origen: Lugar, apuntaA: string, cerca: boolean): void => {
      const destino = destinoDe(memoria, apuntaA);
      const meta = destino === null ? null : this.#lugarDe(memoria, puestas, destino.id, destino.byte);
      if (meta === null || origen.oculto || origen.hoja.detalle === 'canto') return;
      // Con la hoja cerrada, los dos cabos caen en el mismo sitio y no hay nada que atar.
      if (origen.hoja === meta.hoja && origen.hoja.detalle === 'cerrada') return;
      const centro = (caja: Caja): number => caja.y + caja.alto / 2;
      const mismaColumna = origen.hoja.caja.x === meta.hoja.caja.x;
      const { hoja, caja } = meta;
      const izquierda = caja.x - hoja.caja.x < 0.01;
      const derecha = hoja.caja.x + hoja.caja.ancho - (caja.x + caja.ancho) < 0.01;
      const aLaDerecha = hoja.caja.x > origen.hoja.caja.x;
      // Entre columnas se va derecho. Dentro de una, se da la vuelta por el lado que toca la casilla, salvo que por la
      // izquierda esté el nombre del puntero: el hilo lo tacharía.
      const sale: Lado = mismaColumna
        ? derecha || !izquierda || origen.hoja.detalle === 'apretada'
          ? 'derecha'
          : 'izquierda'
        : aLaDerecha
          ? 'derecha'
          : 'izquierda';
      const entra: Lado = mismaColumna ? sale : aLaDerecha ? 'izquierda' : 'derecha';
      const toca = entra === 'derecha' ? derecha : izquierda;
      const borde = entra === 'derecha' ? hoja.caja.x + hoja.caja.ancho : hoja.caja.x;
      const bordeDeSalida = sale === 'derecha' ? origen.caja.x + origen.caja.ancho : origen.caja.x;
      // Si no, está atado a la pestaña o a la hoja entera.
      const enCasilla = origen.caja.y > origen.hoja.caja.y;
      // Con el nombre encima, el valor va en la mitad de abajo de la casilla, y de ahí sale el hilo.
      const baja = enCasilla && origen.hoja.detalle !== 'apretada' && origen.caja.ancho >= 3 ? 0.18 : 0;
      tendidos.push({
        id,
        desde: { x: bordeDeSalida, y: centro(origen.caja) + origen.caja.alto * baja },
        hasta: { x: borde, y: toca ? centro(caja) : caja.y + caja.alto },
        sale,
        entra,
        holgura: 0,
        riel: toca ? 0 : Math.abs(caja.x + caja.ancho / 2 - borde),
        arranque: enCasilla ? origen.caja.ancho / 2 : 0,
        suelto: hoja.que.clase === 'bloque' && hoja.que.libre,
        deHoja: origen.hoja.id,
        aHoja: hoja.id,
        cerca,
      });
    };
    for (const { dato, contenedor } of memoria.fichas.values()) {
      if (dato.apuntaA === null || dato.partes.length > 0) continue;
      const origen = this.#lugarDe(memoria, puestas, dato.id, 0);
      if (origen !== null) atar(dato.id, origen, dato.apuntaA, alcanzados.has(contenedor.id));
    }
    for (const hoja of puestas.values()) {
      if (hoja.que.clase !== 'devuelto' || hoja.que.apuntaA === null) continue;
      atar(hoja.id, { hoja, caja: hoja.caja, oculto: false }, hoja.que.apuntaA, true);
    }
    return new Map(repartirHolguras(tendidos, MARGEN).map((hilo) => [hilo.id, hilo]));
  }
}

interface Lugar {
  readonly hoja: Hoja;
  /** En la mesa, no en la hoja. */
  readonly caja: Caja;
  /** No tiene casilla: el array es largo y esta parte no se enseña. */
  readonly oculto: boolean;
}

/** La tira en la que está un dato que no se enseña: el doblez de la hoja, o lo que le falta a un array por un lado. */
function tiraDe(hoja: Hoja, memoria: Memoria, ficha: Ficha): Impreso | undefined {
  const linaje = new Set<string>();
  for (let una: Ficha | undefined = ficha; una !== undefined;) {
    linaje.add(una.dato.id);
    una = una.padre === null ? undefined : memoria.fichas.get(una.padre.id);
  }
  const tiras = hoja.impresos.filter(
    (impreso) =>
      (impreso.clase === 'resto' && linaje.has(impreso.de.id)) ||
      (impreso.clase === 'doblez' && impreso.de.some(({ id }) => linaje.has(id))),
  );
  const [arriba, abajo] = tiras;
  if (arriba === undefined || abajo === undefined) return arriba;
  const primera = hoja.impresos.find(({ clase, caja }) => clase === 'casilla' && caja.y > arriba.caja.y);
  const orden = [...memoria.fichas.keys()];
  const cae = primera?.clase === 'casilla' && orden.indexOf(ficha.dato.id) < orden.indexOf(primera.dato.id);
  return cae ? arriba : abajo;
}

/** La función en curso y todo aquello a lo que se llega desde ella siguiendo punteros. */
function alcanzadosPor(memoria: Memoria): ReadonlySet<string> {
  const vistos = new Set<string>();
  const pendientes = memoria.activo === null ? [] : [memoria.activo.id];
  // Lo que se añade mientras se recorre va al final: primero sale lo que está más cerca.
  for (const id of pendientes) {
    if (vistos.has(id)) continue;
    vistos.add(id);
    const contenedor = memoria.contenedores.get(id);
    const datos =
      contenedor?.clase === 'marco'
        ? contenedor.marco.datos
        : contenedor?.clase === 'bloque'
          ? contenedor.bloque.contenido
          : (contenedor?.region.datos ?? []);
    for (const { apuntaA } of datos.flatMap(hojas)) {
      const destino = apuntaA === null ? null : destinoDe(memoria, apuntaA);
      if (destino !== null) pendientes.push(memoria.fichas.get(destino.id)?.contenedor.id ?? destino.id);
    }
  }
  return vistos;
}

/**
 * Los hilos que dan la vuelta por el mismo lado se reparten el margen: los cortos por dentro y los largos
 * por fuera, y dos que se solapan nunca por el mismo carril. Así no se tapan.
 */
export function repartirHolguras(hilos: readonly Hilo[], margen: number): readonly Hilo[] {
  const vueltas = hilos.filter(({ sale, entra }) => sale === entra);
  const largo = ({ desde, hasta }: Hilo): number => Math.abs(hasta.y - desde.y);
  const grupos = Map.groupBy(vueltas, ({ sale, desde }) => `${sale} ${desde.x}`);
  const holguras = new Map<string, number>();
  for (const grupo of grupos.values()) {
    const carriles: Hilo[][] = [];
    for (const hilo of grupo.toSorted((a, b) => largo(a) - largo(b))) {
      const [arriba, abajo] = [Math.min(hilo.desde.y, hilo.hasta.y), Math.max(hilo.desde.y, hilo.hasta.y)];
      const libre = carriles.find((carril) =>
        // Los que van al mismo sitio comparten carril: el final es común.
        carril.every(
          ({ desde, hasta }) => Math.max(desde.y, hasta.y) <= arriba || Math.min(desde.y, hasta.y) >= abajo,
        ),
      );
      if (libre === undefined) carriles.push([hilo]);
      else libre.push(hilo);
    }
    carriles.forEach((carril, lugar) => {
      const holgura = (margen * 0.92 * (lugar + 1)) / Math.max(3, carriles.length);
      for (const { id } of carril) holguras.set(id, holgura);
    });
  }
  return hilos.map((hilo) => ({ ...hilo, holgura: holguras.get(hilo.id) ?? 0 }));
}

/**
 * Qué importa en un instante, de lo que más a lo que menos: donde se acaba de escribir o se va a escribir, y luego lo
 * que se alcanza desde la función en curso, por lo cerca que está. Lo que no aparece no importa.
 */
function porImportancia(
  historia: Historia,
  indice: number,
  interes: string | null,
): ReadonlyMap<string, number> {
  const memoria = historia.memoria(indice);
  const orden = new Map<string, number>();
  const anotar = (id: string | undefined): void => {
    if (id !== undefined && !orden.has(id)) orden.set(id, orden.size);
  };
  const anotarDato = (id: string): void => {
    anotar(memoria.fichas.get(id)?.contenedor.id);
  };
  if (indice > 0) for (const { id } of historia.cambios(indice - 1).escrituras) anotarDato(id);
  if (indice < historia.instantes.length - 1) {
    for (const { id } of historia.cambios(indice).escrituras) anotarDato(id);
    for (const id of historia.cambios(indice).bloquesLiberados) anotar(id);
  }
  for (const id of alcanzadosPor(memoria)) anotar(id);
  if (interes !== null) anotarDato(interes);
  return orden;
}

/** En un compuesto largo solo se ve una parte: la que rodea lo último que se escribió en él. */
function enfoquesDe(historia: Historia): readonly Enfoque[] {
  let interes: string | null = null;
  const tocados = (indice: number): readonly string[] =>
    indice < 0 || indice >= historia.instantes.length - 1
      ? []
      : historia
          .cambios(indice)
          .escrituras.flatMap(({ id, origen }) => [
            id,
            ...(origen.clase === 'fuentes'
              ? origen.fuentes.flatMap((fuente) => (fuente.clase === 'dato' ? [fuente.id] : []))
              : []),
          ]);
  return historia.instantes.map((_, indice) => {
    const escrituras = indice > 0 ? historia.cambios(indice - 1).escrituras : [];
    interes = escrituras.at(0)?.id ?? interes;
    const { fichas } = historia.memoria(indice);
    return {
      interes,
      aLaVista: new Set([...tocados(indice - 1), ...tocados(indice)]),
      escritas: new Set(escrituras.flatMap(({ id }) => fichas.get(id)?.contenedor.id ?? [])),
      recien: new Set(escrituras.map(({ id }) => id)),
      juntas: seCuentanJuntas(escrituras),
    };
  });
}
