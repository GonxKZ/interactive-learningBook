/**
 * Dónde va cada cosa en la mesa. El motor dice en qué casilla está cada pieza y qué se une con qué; aquí se le da
 * sitio a todo y se tienden los cables. Las medidas son pistas de la cuadrícula, y una pista son `PISTA` unidades
 * del dibujo.
 */
import {
  esInterruptor,
  GND,
  RESISTENCIA,
  VDD,
  type Cajon,
  type PiezaPuesta,
  type Tablero,
} from '#dominio/circuitos/red.ts';
import { apreturas, cruces, tender } from './rutas.ts';
import type { Bloque, Grupo, Punto, Ramal } from './rutas.ts';

export const PISTA = 8;

export type Lado = 'izquierda' | 'derecha' | 'arriba' | 'abajo';

/** Donde se enchufa un cable, y el lado de la pieza por el que sale. */
export interface Toma {
  readonly terminal: string;
  readonly en: Punto;
  readonly lado: Lado;
}

/** Por dónde sale el cable de lo que está en cada borde. */
const HACIA_DENTRO: Readonly<Record<Lado, Punto>> = {
  izquierda: [1, 0],
  derecha: [-1, 0],
  arriba: [0, 1],
  abajo: [0, -1],
};

/** El recorte de cartulina de cada caja. Las que no tienen símbolo propio son rectangulares. */
export type Silueta = 'nand' | 'y' | 'nor' | 'o' | 'xor' | 'no' | 'caja';

export interface PiezaColocada {
  readonly puesta: PiezaPuesta;
  readonly centro: Punto;
  /** Media anchura y media altura de lo que ocupa. */
  readonly medio: Punto;
  readonly tomas: readonly Toma[];
  readonly silueta: Silueta | null;
}

/** Una entrada o una salida del circuito, en el borde de la mesa. */
export interface Puerto {
  readonly nombre: string;
  readonly en: Punto;
  readonly lado: Lado;
}

export interface Plano {
  readonly ancho: number;
  readonly alto: number;
  readonly piezas: readonly PiezaColocada[];
  readonly entradas: readonly Puerto[];
  readonly salidas: readonly Puerto[];
  /** Los dos carriles de la pila, de lado a lado: el de 3,3 V arriba y el de 0 V abajo. */
  readonly carriles: {
    readonly x0: number;
    readonly x1: number;
    readonly arriba: number;
    readonly abajo: number;
  };
  readonly ramales: readonly Ramal[];
}

/** Lo que ocupa en el borde una palanca o un letrero de salida, y lo que ocupa el nombre de un puerto. */
export const BORDE = {
  mandos: { entrada: 7, salida: 7, paso: 7 },
  puertos: { entrada: 5, salida: 5, paso: 4 },
};
export type Bordes = keyof typeof BORDE;

const SILUETAS: Readonly<Record<string, Silueta>> = {
  nand: 'nand',
  nor: 'nor',
  y: 'y',
  o: 'o',
  xor: 'xor',
  no: 'no',
};

/** Un sumador recibe las cifras por arriba y pasa el acarreo a su izquierda, como al sumar en una cuenta. */
const LADOS: Readonly<Record<string, Readonly<Record<string, Lado>>>> = {
  'sumador-completo': { a: 'arriba', b: 'arriba', c: 'derecha', s: 'abajo', acarreo: 'izquierda' },
  'alu-1': { a: 'arriba', b: 'arriba', c: 'derecha', s: 'abajo', acarreo: 'izquierda' },
  'mux-2': { a: 'arriba', b: 'arriba', elige: 'izquierda', s: 'abajo' },
};

/** Las cajas que cambian de lado las tomas en este tablero. Un multiplexor, solo si van varios en fila, por capas. */
function deCuenta(piezas: readonly PiezaPuesta[]): ReadonlySet<string> {
  const filas = Map.groupBy(
    piezas.filter(({ clase }) => clase === 'mux-2'),
    ({ en }) => en[1],
  );
  const porCapas = [...filas.values()].some((fila) => fila.length > 2);
  return new Set(Object.keys(LADOS).filter((clase) => clase !== 'mux-2' || porCapas));
}

/** El rótulo de una caja, en renglones cortos. */
export function renglonesDe(nombre: string): readonly string[] {
  const renglones: string[] = [];
  for (const palabra of nombre.split(' ')) {
    const ultimo = renglones.at(-1);
    if (ultimo !== undefined && ultimo.length + palabra.length < 9) {
      renglones[renglones.length - 1] = `${ultimo} ${palabra}`;
    } else renglones.push(palabra);
  }
  return renglones;
}

const enFila = (cuantos: number, paso: number): readonly number[] =>
  Array.from({ length: cuantos }, (_, i) => (i - (cuantos - 1) / 2) * paso);

interface Hechura {
  readonly medio: Punto;
  readonly tomas: readonly Toma[];
  readonly silueta: Silueta | null;
}

function hechuraDeCaja(clase: string, cajon: Cajon, girada: boolean): Hechura {
  const caja = cajon[clase];
  const { entradas = [], salidas = [] } = caja?.tablero ?? {};
  const silueta = SILUETAS[clase] ?? 'caja';
  const lados = (girada ? LADOS[clase] : undefined) ?? {};
  const ladoDe = (puerto: string): Lado =>
    lados[puerto] ?? (entradas.includes(puerto) ? 'izquierda' : 'derecha');
  const porLado = Map.groupBy([...entradas, ...salidas], ladoDe);
  const enVertical = Math.max(porLado.get('izquierda')?.length ?? 0, porLado.get('derecha')?.length ?? 0);
  const renglones = renglonesDe(caja?.nombre ?? clase);
  const largo = Math.max(...renglones.map((renglon) => renglon.length));
  const alto = Math.max(
    silueta === 'no' ? 2 : 3,
    enVertical + 1,
    silueta === 'caja' && renglones.length > 1 ? renglones.length + 2 : 0,
  );
  const ancho =
    silueta === 'caja' ? Math.max(4, Math.ceil((largo * 8.8 + 14) / (2 * PISTA))) : silueta === 'no' ? 3 : 4;
  const tomas = [...porLado].flatMap(([lado, puertos]) => {
    const paso = lado === 'arriba' || lado === 'abajo' ? 5 : 2;
    return enFila(puertos.length, paso).map((desplazado, lugar): Toma => {
      const sitio = Math.round(desplazado);
      const en: Readonly<Record<Lado, Punto>> = {
        izquierda: [-ancho - 1, sitio],
        derecha: [ancho + 1, sitio],
        arriba: [sitio, -alto - 1],
        abajo: [sitio, alto + 1],
      };
      return { terminal: puertos[lugar] ?? '', en: en[lado], lado };
    });
  });
  return { medio: [ancho, alto], tomas, silueta };
}

function hechuraDe({ clase }: PiezaPuesta, cajon: Cajon, giradas: ReadonlySet<string>): Hechura {
  const arriba: Toma = { terminal: 'arriba', en: [0, -3], lado: 'arriba' };
  const abajo: Toma = { terminal: 'abajo', en: [0, 3], lado: 'abajo' };
  if (clase === RESISTENCIA) return { medio: [3, 2], tomas: [arriba, abajo], silueta: null };
  if (!esInterruptor(clase)) return hechuraDeCaja(clase, cajon, giradas.has(clase));
  return {
    medio: [3, 2],
    tomas: [{ terminal: 'mando', en: [-3, 0], lado: 'izquierda' }, arriba, abajo],
    silueta: null,
  };
}

interface Ficha {
  readonly puesta: PiezaPuesta;
  readonly hechura: Hechura;
}

/**
 * La posición de cada fila (o columna) usada, con el sitio justo. `separadas` dice qué dos piezas no pueden ir a la
 * misma altura; las demás se reparten el hueco que quede.
 */
function repartir(
  fichas: readonly Ficha[],
  eje: 0 | 1,
  hueco: number,
  separadas: (una: Ficha, otra: Ficha) => boolean,
): ReadonlyMap<number, number> {
  const usadas = [...new Set(fichas.map(({ puesta }) => puesta.en[eje]))].sort((a, b) => a - b);
  const pide = (una: Ficha, otra: Ficha): number =>
    separadas(una, otra) ? una.hechura.medio[eje] + otra.hechura.medio[eje] + hueco : 0;
  const recorrer = (orden: readonly number[]): Map<number, number> => {
    const puestas = new Map<number, number>();
    for (const linea of orden) {
      const suyas = fichas.filter(({ puesta }) => puesta.en[eje] === linea);
      let sitio = 0;
      for (const [previa, donde] of puestas) {
        const suyos = fichas.filter(({ puesta }) => puesta.en[eje] === previa);
        sitio = Math.max(sitio, donde + 3);
        for (const una of suyas) for (const otra of suyos) sitio = Math.max(sitio, donde + pide(una, otra));
      }
      puestas.set(linea, sitio);
    }
    return puestas;
  };
  const antes = recorrer(usadas);
  const total = Math.max(0, ...antes.values());
  const despues = recorrer(usadas.toReversed());
  return new Map(
    usadas.map((linea) => [
      linea,
      Math.round(((antes.get(linea) ?? 0) + total - (despues.get(linea) ?? 0)) / 2),
    ]),
  );
}

/** Baja cada uno lo justo para que no se pisen, sin cambiar el orden, y los devuelve centrados en lo que pedían. */
export function sinPisarse(
  deseados: readonly number[],
  paso: number,
  minimo: number,
  maximo: number,
): readonly number[] {
  const orden = deseados.map((_, i) => i).sort((a, b) => (deseados[a] ?? 0) - (deseados[b] ?? 0) || a - b);
  const sitios: number[] = [];
  let previo = -Infinity;
  for (const i of orden) {
    previo = Math.max(previo + paso, deseados[i] ?? 0, minimo);
    sitios[i] = Math.round(previo);
  }
  let tope = Math.max(maximo, minimo + paso * (deseados.length - 1));
  for (const i of orden.toReversed()) {
    sitios[i] = Math.min(sitios[i] ?? 0, tope);
    tope = (sitios[i] ?? 0) - paso;
  }
  return sitios;
}

const media = (valores: readonly number[]): number | null =>
  valores.length === 0 ? null : valores.reduce((suma, valor) => suma + valor, 0) / valores.length;

export interface Opciones {
  readonly bordes: Bordes;
  /** Puertos de una caja abierta que se mueven con su palanca. */
  readonly palancas?: readonly string[];
  /** Los cables se tienden en el orden en que se pusieron: al montar algo a la vista, lo puesto no se mueve. */
  readonly enOrden?: boolean;
}

/** Lo que se añade entre pieza y pieza para que los cables quepan sin apretarse. */
const HOLGURAS = [0, 1, 2, 3] as const;

/** Cuánto afea cada cosa. Un cable que no cabe es lo peor, y un tablero más ancho se lee peor en un teléfono. */
const afea = ({ ramales, ancho }: Plano): number =>
  ramales.filter(({ aLaFuerza }) => aLaFuerza).length * 1000 +
  cruces(ramales) * 3 +
  apreturas(ramales) +
  ancho * 1.2;

export function componer(tablero: Tablero, cajon: Cajon, opciones: Opciones): Plano {
  const [primero, ...otros] = HOLGURAS.map((holgura) => colocar(tablero, cajon, opciones, holgura));
  if (primero === undefined) throw new RangeError('No hay ninguna holgura que probar');
  return otros.reduce((mejor, plano) => (afea(plano) < afea(mejor) ? plano : mejor), primero);
}

function colocar(
  { piezas, cables, entradas, salidas }: Tablero,
  cajon: Cajon,
  { bordes, palancas = [], enOrden = false }: Opciones,
  holgura: number,
): Plano {
  const borde = { ...BORDE[bordes], paso: palancas.length > 0 ? BORDE.mandos.paso : BORDE[bordes].paso };
  const giradas = deCuenta(piezas);
  const fichas = piezas.map((puesta): Ficha => ({ puesta, hechura: hechuraDe(puesta, cajon, giradas) }));
  const sueltos = fichas.filter(({ puesta }) => puesta.clase === 'nmos' || puesta.clase === 'pmos').length;
  /** Con transistores mandan las filas, porque van unos encima de otros; con cajas, las columnas. */
  const porFilas = sueltos > 0;
  const porColumnas = sueltos < fichas.length;
  const enX = repartir(
    fichas,
    0,
    4 + holgura,
    (una, otra) => porColumnas || una.puesta.en[1] === otra.puesta.en[1],
  );
  const enY = repartir(
    fichas,
    1,
    3 + holgura,
    (una, otra) => porFilas || una.puesta.en[0] === otra.puesta.en[0],
  );

  const porTerminal = new Map<string, string[]>();
  for (const [uno, otro] of cables) {
    porTerminal.set(uno, [...(porTerminal.get(uno) ?? []), otro]);
    porTerminal.set(otro, [...(porTerminal.get(otro) ?? []), uno]);
  }
  const relativas = fichas.map(({ puesta, hechura }) => ({
    puesta,
    hechura,
    x: enX.get(puesta.en[0]) ?? 0,
    y: enY.get(puesta.en[1]) ?? 0,
  }));
  /** Las tomas a las que llega un puerto, con su lado. */
  const destinosDe = (puerto: string) =>
    (porTerminal.get(puerto) ?? []).flatMap((terminal) =>
      relativas.flatMap(({ puesta, hechura, x, y }) =>
        hechura.tomas
          .filter((toma) => `${puesta.id}/${toma.terminal}` === terminal)
          .map(({ en, lado }) => ({ x: x + en[0], y: y + en[1], lado })),
      ),
    );
  /** Una entrada se pone del lado por el que entra en sus cajas, si en todas es el mismo. */
  const ladoDe = (puerto: string, deSerie: Lado): Lado => {
    const destinos = destinosDe(puerto);
    const [primero] = destinos;
    const unanimes = destinos.every(({ lado }) => lado === primero?.lado) || primero?.lado === 'abajo';
    const dePieza = (porTerminal.get(puerto) ?? []).some((terminal) => {
      const clase = piezas.find(({ id }) => terminal.startsWith(`${id}/`))?.clase;
      return clase !== undefined && giradas.has(clase);
    });
    return primero !== undefined && unanimes && dePieza ? primero.lado : deSerie;
  };
  const puertos = [
    ...entradas.map((nombre) => ({ nombre, lado: ladoDe(nombre, 'izquierda'), entra: true })),
    ...salidas.map((nombre) => ({ nombre, lado: ladoDe(nombre, 'derecha'), entra: false })),
  ].map((puerto) => ({ ...puerto, destinos: destinosDe(puerto.nombre) }));
  const hayEn = (lado: Lado): boolean => puertos.some((puerto) => puerto.lado === lado);
  /** Dentro de una caja, los puertos llevan el nombre escrito al lado, y los hay largos. */
  const anchoDePuerto = ({ nombre, entra }: { readonly nombre: string; readonly entra: boolean }): number =>
    Math.max(
      palancas.includes(nombre) ? BORDE.mandos.entrada : entra ? borde.entrada : borde.salida,
      bordes === 'puertos' && !palancas.includes(nombre)
        ? Math.ceil(((nombre.length + 2) * 7.5) / PISTA) + 1
        : 0,
    );
  const anchoDe = (lado: Lado): number =>
    Math.max(0, ...puertos.filter((puerto) => puerto.lado === lado).map(anchoDePuerto));

  const extremo = (eje: 0 | 1, signo: 1 | -1): number =>
    Math.max(0, ...relativas.map((una) => signo * (eje === 0 ? una.x : una.y) + una.hechura.medio[eje])) + 1;
  const canal = 3 + holgura;
  const izquierda = anchoDe('izquierda') + canal + extremo(0, -1);
  /** Un renglón para el carril, y otro si hay palancas o letreros por encima. */
  const arriba = 2 + (hayEn('arriba') ? borde.paso + 1 : 0);
  const cielo = arriba + 2 + (porFilas ? 0 : 1);
  const primeraFila = cielo + extremo(1, -1);
  const ultimaX = Math.max(0, ...enX.values());
  const ultimaY = Math.max(0, ...enY.values());
  const enVertical = (lado: Lado): number =>
    puertos.filter((puerto) => puerto.lado === lado).length * borde.paso;
  const altoDePiezas = primeraFila + extremo(1, 1) + 2 + (porFilas ? 0 : 1);
  const abajo = Math.max(altoDePiezas, arriba + Math.max(enVertical('izquierda'), enVertical('derecha')) + 5);
  const holgado = Math.floor((abajo - altoDePiezas) / 2);
  const xDerecha = izquierda + extremo(0, 1) + canal;
  const ancho = xDerecha + anchoDe('derecha') + 1;
  const alto = abajo + 2 + (hayEn('abajo') ? borde.paso : 0);

  const colocadas = relativas.map(({ puesta, hechura, x, y }): PiezaColocada => {
    const centro: Punto = [izquierda + x, primeraFila + holgado + y];
    return {
      puesta,
      centro,
      medio: hechura.medio,
      silueta: hechura.silueta,
      tomas: hechura.tomas.map((toma) => ({ ...toma, en: [centro[0] + toma.en[0], centro[1] + toma.en[1]] })),
    };
  });

  const enElBorde = (lado: Lado): readonly (Puerto & { readonly entra: boolean })[] => {
    const suyos = puertos.filter((puerto) => puerto.lado === lado);
    const vertical = lado === 'izquierda' || lado === 'derecha';
    const mitad = Math.ceil(borde.paso / 2);
    const deseados = suyos.map(({ destinos }) =>
      vertical
        ? (media(destinos.map(({ y }) => y)) ?? ultimaY / 2) + primeraFila + holgado
        : (media(destinos.map(({ x }) => x)) ?? ultimaX / 2) + izquierda,
    );
    const sitios = vertical
      ? sinPisarse(deseados, borde.paso, arriba + mitad + 2, abajo - mitad - 2)
      : sinPisarse(deseados, borde.paso - 2, mitad, ancho - mitad);
    return suyos.map(({ nombre, entra }, lugar) => {
      const sitio = sitios[lugar] ?? 0;
      const en: Readonly<Record<Lado, Punto>> = {
        izquierda: [anchoDe('izquierda') - 1, sitio],
        derecha: [xDerecha, sitio],
        arriba: [sitio, borde.paso + 1],
        abajo: [sitio, abajo + 2],
      };
      return { nombre, lado, entra, en: en[lado] };
    });
  };
  const colocados = [
    ...enElBorde('izquierda'),
    ...enElBorde('arriba'),
    ...enElBorde('derecha'),
    ...enElBorde('abajo'),
  ];

  const redes = redesDe(cables);
  const carriles = {
    x0: Math.max(5, anchoDe('izquierda') - 1),
    x1: xDerecha - (hayEn('derecha') ? 1 : 0),
    arriba,
    abajo,
  };
  const carril = (y: number): readonly Punto[] =>
    Array.from({ length: carriles.x1 - carriles.x0 + 1 }, (_, i): Punto => [carriles.x0 + i, y]);
  const grupos = new Map<string, Grupo>([
    [VDD, { red: VDD, puntos: carril(arriba) }],
    [GND, { red: GND, puntos: carril(abajo) }],
    ...colocados.map(({ nombre, en, lado }): [string, Grupo] => [
      nombre,
      { red: redes(nombre), puntos: [en], sale: HACIA_DENTRO[lado] },
    ]),
    ...colocadas.flatMap(({ puesta, tomas }) =>
      tomas.map(({ terminal, en }): [string, Grupo] => {
        const suyo = `${puesta.id}/${terminal}`;
        return [suyo, { red: redes(suyo), puntos: [en] }];
      }),
    ),
  ]);
  const bloques = [
    ...colocadas.map(({ centro: [x, y], medio: [ancha, alta], silueta, tomas }): Bloque => ({
      // El mando de un interruptor entra por la izquierda, y ahí la pieza es más corta: su nombre va a la derecha.
      x0: x - (silueta === null && tomas.length > 2 ? ancha - 1 : ancha),
      y0: y - alta,
      x1: x + ancha,
      y1: y + alta,
    })),
    ...colocados.map(({ en: [x, y], lado, entra }): Bloque => {
      const medio = Math.floor(borde.paso / 2) - 1;
      const largo = entra ? borde.entrada : borde.salida;
      if (lado === 'izquierda') return { x0: 0, x1: x - 1, y0: y - medio, y1: y + medio };
      if (lado === 'derecha') return { x0: x + 1, x1: x + largo, y0: y - medio, y1: y + medio };
      if (lado === 'arriba') return { x0: x - medio + 1, x1: x + medio - 1, y0: 0, y1: y - 1 };
      return { x0: x - medio + 1, x1: x + medio - 1, y0: y + 1, y1: alto };
    }),
  ];
  const ramales = tender({
    ancho,
    alto,
    bloques,
    grupos,
    enOrden,
    encargos: cables.map(([desde, hasta]) => ({ id: idDeCable(desde, hasta), desde, hasta })),
  });
  const puertosDe = (entran: boolean): readonly Puerto[] =>
    colocados.filter(({ entra }) => entra === entran).map(({ nombre, en, lado }) => ({ nombre, en, lado }));
  return {
    ancho,
    alto,
    piezas: colocadas,
    entradas: puertosDe(true),
    salidas: puertosDe(false),
    carriles,
    ramales,
  };
}

export const idDeCable = (desde: string, hasta: string): string => `${desde} ${hasta}`;

/** A qué red pertenece cada terminal, con el nombre de uno cualquiera de los suyos. */
function redesDe(cables: Tablero['cables']): (terminal: string) => string {
  const padres = new Map<string, string>();
  const raiz = (terminal: string): string => {
    let actual = terminal;
    for (let padre = padres.get(actual); padre !== undefined; padre = padres.get(actual)) actual = padre;
    return actual;
  };
  for (const [uno, otro] of cables) {
    const [suya, ajena] = [raiz(uno), raiz(otro)];
    if (suya === ajena) continue;
    // La pila da su nombre a todo lo que se una a ella.
    if (ajena === VDD || ajena === GND) padres.set(suya, ajena);
    else padres.set(ajena, suya);
  }
  return raiz;
}

/** Una línea por esos puntos, en unidades del dibujo, con las esquinas suavizadas. */
export function trazo(puntos: readonly Punto[], radio = 6): string {
  const esquinas = puntos.filter((punto, lugar) => {
    const [antes, despues] = [puntos[lugar - 1], puntos[lugar + 1]];
    if (antes === undefined || despues === undefined) return true;
    return !(
      (antes[0] === punto[0] && punto[0] === despues[0]) ||
      (antes[1] === punto[1] && punto[1] === despues[1])
    );
  });
  return esquinas
    .map(([x, y], lugar) => {
      const [previa, siguiente] = [esquinas[lugar - 1], esquinas[lugar + 1]];
      const [px, py] = [x * PISTA, y * PISTA];
      if (previa === undefined) return `M${px} ${py}`;
      if (siguiente === undefined) return `L${px} ${py}`;
      const hacia = ([otraX, otraY]: Punto): string => {
        const largo = Math.abs(otraX - x) + Math.abs(otraY - y);
        const parte = Math.min(radio, (largo * PISTA) / 2);
        return `${px + Math.sign(otraX - x) * parte} ${py + Math.sign(otraY - y) * parte}`;
      };
      return `L${hacia(previa)}Q${px} ${py} ${hacia(siguiente)}`;
    })
    .join('');
}
