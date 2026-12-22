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
import type { Historia } from './cambios.ts';
import { filasDe, PALABRA } from './filas.ts';
import type { Fila } from './filas.ts';
import { destinoDe, esPuntero, esRaizDeBloque, hojas } from './memoria.ts';
import type { Memoria } from './memoria.ts';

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
  | { readonly clase: 'rotulo'; readonly dato: DatoEnMemoria }
  | { readonly clase: 'relleno'; readonly bytes: number }
  | { readonly clase: 'hueco'; readonly bytes: number }
  | { readonly clase: 'guardados'; readonly vuelveA: MarcoDeLlamada | null; readonly bytes: number }
  | { readonly clase: 'resto'; readonly cuantos: number; readonly lugar: 'antes' | 'despues' }
);

/** Cuánto se enseña de una hoja. Lo que no cabe se cierra; no se encoge la letra. */
export type Detalle = 'entera' | 'apretada' | 'cerrada' | 'canto';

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
        /** Con la hoja cerrada, sus valores en una línea. */
        readonly resumen: string;
      }
    | {
        readonly clase: 'bloque';
        readonly numero: number;
        readonly bytes: number;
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
  /** Cuántas letras caben en una línea de ocho bytes de ancho. */
  readonly letras: number;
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
/** Lo mínimo para que se lea cuántas hojas hay de canto. */
const CANTOS_CON_LETRERO = 6;
/** Cuántas filas de un mismo array se enseñan, si hay sitio. */
const FILAS_SEGUIDAS = [32, 16, 8, 4, 3] as const;

interface Zona {
  readonly id: string;
  readonly nombre: string;
}

/** Lo que mide una casilla en cada detalle. */
function altoDeFila(mesa: Mesa, detalle: Detalle): number {
  if (detalle === 'apretada') return 6.5;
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
      const { cuantos, lugar } = fila;
      poner({ id: `${fila.de.id}~${lugar}`, clase: 'resto', cuantos, lugar, caja });
      cursor += ALTO.resto;
      continue;
    }
    if (fila.rotulos.length > 0) {
      fila.rotulos.forEach(({ dato, x }, i) => {
        const ancho = (fila.rotulos[i + 1]?.x ?? PALABRA) - x;
        poner({
          id: `${dato.id}~rotulo`,
          clase: 'rotulo',
          dato,
          caja: { x, y: cursor, ancho, alto: ALTO.rotulo },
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

/** Los valores de una función en una línea: «n = 29, total = 4», hasta donde quepan. */
function resumir(marco: MarcoDeLlamada, letras: number): string {
  let resumen = '';
  for (const dato of marco.datos.flatMap(hojas)) {
    if (dato.valor === '' || esPuntero(dato) || dato.nombre.startsWith('[')) continue;
    const siguiente = `${resumen === '' ? '' : ', '}${dato.nombre} = ${dato.valor}`;
    if (resumen.length + siguiente.length > letras) break;
    resumen += siguiente;
  }
  return resumen;
}

/** Lo que no cambia de un instante a otro: qué zonas hay y en qué orden están los bloques. */
interface Plano {
  readonly hilos: readonly Zona[];
  readonly hayRegiones: boolean;
  readonly hayMonton: boolean;
  /** Un sitio por cada dirección en la que ha empezado un bloque, en orden. */
  readonly sitios: readonly { readonly bloques: readonly string[]; readonly desde: number | null }[];
  readonly altoDeSitio: readonly number[];
  readonly detalleDelMonton: Detalle;
  readonly detalleDeRegiones: Detalle;
  readonly alto: number;
}

/** Todas las escenas de una ejecución para una mesa. Cada una se calcula cuando se pide. */
export class Disposicion {
  readonly mesa: Mesa;
  /** Lo que mide la escena más grande. No cambia mientras se avanza: la página no se mueve. */
  readonly ancho: number;
  readonly alto: number;
  readonly #historia: Historia;
  readonly #plano: Plano;
  readonly #intereses: readonly (string | null)[];
  readonly #escenas = new Map<number, Escena>();
  #seguidas: number = FILAS_SEGUIDAS[0];

  constructor(historia: Historia, mesa: Mesa) {
    this.mesa = mesa;
    this.#historia = historia;
    this.#intereses = interesesDe(historia);
    this.#seguidas = this.#cuantasSeguidas();
    this.#plano = this.#planear();
    this.alto = this.#plano.alto;
    const { hilos, hayMonton, hayRegiones } = this.#plano;
    const columnas = mesa.enFila ? hilos.length + (hayMonton || hayRegiones ? 1 : 0) : 1;
    this.ancho = MARGEN * 2 + columnas * PALABRA + (columnas - 1) * CANAL;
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
          return marco === undefined || this.#imprimirMarco(marco, 'entera', null, null).alto <= hueco;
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
      hayMonton: enOrden.length > 0,
      sitios: enOrden,
    };

    // De más a menos detalle, el primero con el que cabe todo. Con el último se queda, quepa o no.
    const detalles: readonly (readonly [Detalle, Detalle])[] = [
      ['entera', 'entera'],
      ['entera', 'apretada'],
      ['apretada', 'apretada'],
      ['apretada', 'cerrada'],
    ];
    const bandeja = this.mesa.enFila ? this.mesa.alto : this.mesa.alto * 0.6;
    let elegido: Plano | null = null;
    for (const [detalleDeRegiones, detalleDelMonton] of detalles) {
      const altoDeSitio = comun.sitios.map(({ bloques }) =>
        Math.max(...bloques.map((id) => this.#altoDeBloque(id, detalleDelMonton))),
      );
      const parcial = { ...comun, detalleDeRegiones, detalleDelMonton, altoDeSitio, alto: 0 };
      const alto = this.#altoDeLaDerecha(parcial);
      elegido = { ...parcial, alto };
      if (alto <= bandeja) break;
    }
    if (elegido === null) throw new Error('Una ejecución siempre tiene algún detalle con el que verse');
    const derecha = elegido.alto;
    const paraPila = this.mesa.enFila ? this.mesa.alto : Math.max(this.mesa.alto - derecha, 40);
    const pila = Math.max(
      ...instantes.map((instante) =>
        Math.max(...instante.hilos.map(({ pila }) => this.#altoDePila(instante, pila, paraPila))),
      ),
    );
    const alto = this.mesa.enFila
      ? Math.max(derecha, pila)
      : derecha + (derecha > 0 ? ALTO.separacion * 2 : 0) + pila * comun.hilos.length;
    return { ...elegido, alto };
  }

  #altoDeBloque(id: string, detalle: Detalle): number {
    const { instantes } = this.#historia;
    let alto = 0;
    let visto: unknown = null;
    for (const { dinamica } of instantes) {
      const bloque = dinamica.find((uno) => uno.id === id);
      if (bloque === undefined || bloque.contenido === visto) continue;
      visto = bloque.contenido;
      alto = Math.max(alto, this.#imprimirBloque(bloque, detalle, null).alto);
    }
    return alto;
  }

  #altoDeLaDerecha(plano: Omit<Plano, 'alto'>): number {
    const { instantes } = this.#historia;
    const regiones = Math.max(
      0,
      ...instantes.map(({ regiones: deAhora }) =>
        suma(
          deAhora.map(
            (region) =>
              this.#imprimirRegion(region.id, region.datos, plano.detalleDeRegiones, null).alto +
              ALTO.separacion,
          ),
        ),
      ),
    );
    const monton = plano.hayMonton
      ? ALTO.zona + suma(plano.altoDeSitio) + ALTO.separacion * plano.altoDeSitio.length
      : 0;
    return (plano.hayRegiones ? ALTO.zona : 0) + regiones + monton;
  }

  #altoDePila(instante: InstanteDeEjecucion, pila: readonly MarcoDeLlamada[], hueco: number): number {
    const alto = suma(this.#repartirPila(pila, hueco - ALTO.zona).map((hoja) => hoja.alto));
    return ALTO.zona + alto + (instante.devuelto === undefined ? 0 : ALTO.devuelto + ALTO.separacion);
  }

  // — Las hojas ————————————————————————————————————————————————————————————————————

  #imprimirMarco(
    marco: MarcoDeLlamada,
    detalle: Detalle,
    interes: string | null,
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
    const filas = filasDe(marco.datos, { tramo, maximo: this.#seguidas, interes });
    const contenido = imprimir(marco.id, filas, ALTO.pestana, altoDeFila(this.mesa, detalle));
    if (guardados.length === 0) return contenido;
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
    interes: string | null,
  ): Contenido {
    if (detalle === 'cerrada') return { impresos: [], alto: ALTO.cerrada };
    const [raiz] = bloque.contenido;
    const filas =
      raiz === undefined
        ? filasDe([], { tramo: { desde: 0, hasta: bloque.bytes }, maximo: this.#seguidas })
        : filasDe(bloque.contenido, { maximo: this.#seguidas, interes, sinRotulo: raiz.id });
    return imprimir(bloque.id, filas, ALTO.pestana, altoDeFila(this.mesa, detalle));
  }

  #imprimirRegion(
    id: string,
    datos: readonly DatoEnMemoria[],
    detalle: Detalle,
    interes: string | null,
  ): Contenido {
    // Entre dos variables del ejemplo puede haber cientos de bytes de la biblioteca: no se cuentan.
    const filas = filasDe(datos, { maximo: 2, interes }).filter(({ clase }) => clase !== 'hueco');
    return imprimir(id, filas, ALTO.pestana, altoDeFila(this.mesa, detalle));
  }

  /**
   * Cuánto se enseña de cada llamada, de la más reciente a la más antigua. La que se ejecuta, entera. Las
   * demás se cierran cuando no caben, y las que ni cerradas caben se quedan de canto.
   */
  #repartirPila(
    pila: readonly MarcoDeLlamada[],
    hueco: number,
  ): readonly { readonly marco: MarcoDeLlamada; readonly detalle: Detalle; readonly alto: number }[] {
    const recientes = pila.toReversed();
    const altoCon = (marco: MarcoDeLlamada, detalle: Detalle): number =>
      this.#imprimirMarco(marco, detalle, null, null).alto + (detalle === 'canto' ? 0 : 1);
    const detalles: Detalle[] = recientes.map((_, lugar) =>
      lugar === 0 ? 'entera' : lugar === recientes.length - 1 ? 'cerrada' : 'canto',
    );
    const total = (): number =>
      suma(recientes.map((marco, lugar) => altoCon(marco, detalles[lugar] ?? 'canto')));
    if (total() > hueco) detalles[0] = 'apretada';
    const mejorar = (a: Detalle): void => {
      for (const [lugar] of recientes.entries()) {
        const antes = detalles[lugar];
        if (lugar === 0 || antes === undefined || antes === a) continue;
        detalles[lugar] = a;
        if (total() <= hueco) continue;
        detalles[lugar] = antes;
        return;
      }
    };
    mejorar('cerrada');
    if (!detalles.includes('canto')) {
      mejorar('apretada');
      if (!detalles.includes('cerrada')) mejorar('entera');
    }
    return recientes.map((marco, lugar) => {
      const detalle = detalles[lugar] ?? 'canto';
      return { marco, detalle, alto: altoCon(marco, detalle) };
    });
  }

  // — Una escena ———————————————————————————————————————————————————————————————————

  #componer(indice: number): Escena {
    const memoria = this.#historia.memoria(indice);
    const { instante } = memoria;
    const interes = this.#intereses[indice] ?? null;
    const hojasPuestas = new Map<string, Hoja>();
    const letreros: Letrero[] = [];
    const { hilos, hayMonton, hayRegiones, sitios, altoDeSitio, detalleDelMonton, detalleDeRegiones, alto } =
      this.#plano;
    const hayDerecha = hayMonton || hayRegiones;
    const letrero = (id: string, texto: string, x: number, y: number): void => {
      letreros.push({ id, clase: 'zona', texto, caja: { x, y, ancho: PALABRA, alto: ALTO.zona } });
    };

    // Lo que no es pila: arriba del todo, porque son las direcciones más bajas.
    const xDerecha = this.mesa.enFila && hayDerecha ? MARGEN + hilos.length * (PALABRA + CANAL) : MARGEN;
    let y = 0;
    if (hayRegiones) {
      letrero('~fijas', 'Memoria fija', xDerecha, y);
      y += ALTO.zona;
      for (const region of instante.regiones) {
        const { impresos, alto: suyo } = this.#imprimirRegion(
          region.id,
          region.datos,
          detalleDeRegiones,
          interes,
        );
        hojasPuestas.set(region.id, {
          id: region.id,
          caja: { x: xDerecha, y, ancho: PALABRA, alto: suyo },
          nivel: 0,
          detalle: detalleDeRegiones,
          impresos,
          que: { clase: 'region', nombre: region.nombre, queGuarda: region.queGuarda },
        });
        y += suyo + ALTO.separacion;
      }
    }
    if (hayMonton) {
      // El montón empieza donde cabría la mayor de las regiones: que aparezca una no lo empuja.
      const monton = ALTO.zona + suma(altoDeSitio) + ALTO.separacion * altoDeSitio.length;
      y = Math.max(y, this.#altoDeLaDerecha(this.#plano) - monton);
      letrero('~monton', 'Montón', xDerecha, y);
      y += ALTO.zona;
      for (const [lugar, { bloques }] of sitios.entries()) {
        const id = bloques.findLast((uno) => memoria.contenedores.has(uno));
        const contenedor = id === undefined ? undefined : memoria.contenedores.get(id);
        if (contenedor?.clase === 'bloque') {
          const { bloque, numero } = contenedor;
          const { impresos, alto: suyo } = this.#imprimirBloque(bloque, detalleDelMonton, interes);
          const libre = bloque.estado === 'liberado';
          hojasPuestas.set(bloque.id, {
            id: bloque.id,
            caja: {
              x: xDerecha,
              y,
              ancho: PALABRA,
              alto: libre ? this.#altoDeBloque(bloque.id, detalleDelMonton) : suyo,
            },
            nivel: libre ? 0 : 1,
            detalle: detalleDelMonton,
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
        y += (altoDeSitio[lugar] ?? 0) + ALTO.separacion;
      }
    }

    // Cada pila, apoyada en el fondo.
    const altoDerecha = hayDerecha ? this.#altoDeLaDerecha(this.#plano) : 0;
    const libreParaPilas = this.mesa.enFila
      ? alto
      : alto - altoDerecha - (hayDerecha ? ALTO.separacion * 2 : 0);
    const altoDeCada = this.mesa.enFila ? alto : libreParaPilas / hilos.length;
    for (const [columna, zona] of hilos.entries()) {
      const x = this.mesa.enFila ? MARGEN + columna * (PALABRA + CANAL) : MARGEN;
      const fondo = this.mesa.enFila ? alto : alto - (hilos.length - 1 - columna) * altoDeCada;
      letrero(`~${zona.id}`, hilos.length === 1 ? 'Pila' : `Pila de ${zona.nombre}`, x, fondo - altoDeCada);
      const hilo = instante.hilos.find(({ id }) => id === zona.id);
      if (hilo === undefined) continue;
      const activo = instante.hilos[0] === hilo;
      const devuelto = activo ? instante.devuelto : undefined;
      const reservado = devuelto === undefined ? 0 : ALTO.devuelto + ALTO.separacion;
      const reparto = this.#repartirPila(hilo.pila, altoDeCada - ALTO.zona - reservado);
      let borde = fondo - suma(reparto.map((hoja) => hoja.alto));
      if (devuelto !== undefined) {
        const ido = this.#historia.memoria(indice - 1).contenedores.get(devuelto.marco);
        const funcion = ido?.clase === 'marco' ? ido.marco.funcion : '';
        hojasPuestas.set(`${devuelto.marco}~devuelto`, {
          id: `${devuelto.marco}~devuelto`,
          caja: { x, y: borde - ALTO.devuelto - ALTO.separacion, ancho: PALABRA, alto: ALTO.devuelto },
          nivel: reparto.length + 1,
          detalle: 'entera',
          impresos: [],
          que: { clase: 'devuelto', funcion, valor: devuelto.valor, apuntaA: devuelto.apuntaA },
        });
      }
      const cantos = reparto.filter(({ detalle }) => detalle === 'canto');
      let primerCanto: number | null = null;
      for (const [lugar, { marco, detalle, alto: suyo }] of reparto.entries()) {
        const llamante = reparto[lugar + 1]?.marco ?? null;
        const { impresos, alto: impreso } = this.#imprimirMarco(marco, detalle, interes, llamante);
        if (detalle === 'canto') primerCanto ??= borde;
        hojasPuestas.set(marco.id, {
          id: marco.id,
          caja: { x, y: borde, ancho: PALABRA, alto: impreso },
          nivel: reparto.length - 1 - lugar,
          detalle,
          impresos,
          que: {
            clase: 'marco',
            marco,
            activo: activo && lugar === 0,
            resumen: resumir(marco, this.mesa.letras),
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
    const hoja = puestas.get(ficha?.contenedor.id ?? id);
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
      // En un array recortado, lo que no se ve está en la tira que dice cuántos faltan.
      const tira = hoja.impresos.find(({ clase }) => clase === 'resto');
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

  #tender(memoria: Memoria, puestas: ReadonlyMap<string, Hoja>): ReadonlyMap<string, Hilo> {
    const alcanzados = alcanzadosPor(memoria);
    const tendidos: Hilo[] = [];
    const atar = (id: string, origen: Lugar, apuntaA: string, cerca: boolean): void => {
      const destino = destinoDe(memoria, apuntaA);
      const meta = destino === null ? null : this.#lugarDe(memoria, puestas, destino.id, destino.byte);
      if (meta === null || origen.oculto || origen.hoja.detalle === 'canto') return;
      const centro = (caja: Caja): number => caja.y + caja.alto / 2;
      const mismaColumna = origen.hoja.caja.x === meta.hoja.caja.x;
      const { hoja, caja } = meta;
      const izquierda = caja.x - hoja.caja.x < 0.01;
      const derecha = hoja.caja.x + hoja.caja.ancho - (caja.x + caja.ancho) < 0.01;
      const aLaDerecha = hoja.caja.x > origen.hoja.caja.x;
      // Entre columnas se va derecho. Dentro de una, se da la vuelta por el lado que toca la casilla.
      const sale: Lado = mismaColumna
        ? derecha || !izquierda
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
        riel: toca ? 0 : caja.x + caja.ancho / 2 - borde,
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

/** La función en curso y todo aquello a lo que se llega desde ella siguiendo punteros. */
function alcanzadosPor(memoria: Memoria): ReadonlySet<string> {
  const vistos = new Set<string>();
  const pendientes = memoria.activo === null ? [] : [memoria.activo.id];
  for (let id = pendientes.pop(); id !== undefined; id = pendientes.pop()) {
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

/** En un compuesto largo solo se ve una parte: la que rodea lo último que se escribió en él. */
function interesesDe(historia: Historia): readonly (string | null)[] {
  let ultimo: string | null = null;
  return historia.instantes.map((_, indice) => {
    if (indice > 0) ultimo = historia.cambios(indice - 1).escrituras.at(0)?.id ?? ultimo;
    return ultimo;
  });
}
