/**
 * Todo lo que se puede señalar en la mesa: hilos, interruptores, resistencias, cajas y la tabla.
 *
 * El identificador de una pieza es la ruta por la que se llega a ella («m1/nand-3/p1»), y el de un hilo, la
 * del terminal que le da nombre («m1/s»). No chocan porque dentro de una caja ninguna pieza se llama como
 * un puerto. Un hilo vive en el nivel en el que está cableado: el que sale de `m1` está fuera de `m1`.
 */
import type { Cifra } from '../../anatomia/anatomia.ts';
import {
  asentar,
  bitDe,
  comoEsta,
  gastaEnReposo,
  sinTension,
  TENSIONES,
  type Averia,
  type Bit,
  type Lectura,
} from '../../circuitos/conduccion.ts';
import {
  GND,
  VDD,
  type CajaPuesta,
  type Interruptor,
  type Nodo,
  type PiezaPuesta,
  type Red,
  type Resistencia,
  type Tablero,
} from '../../circuitos/red.ts';
import { entradasDeFila, filasDe } from '../../circuitos/tabla.ts';
import { voltios } from '../../circuitos/tension.ts';
import type { PiezaViva, RelacionViva } from '../../laboratorios/nucleo/motor.ts';
import { cajonDe, ENTRADAS_CON_TABLA, redDe } from './circuito.ts';
import {
  cifraDe,
  conDe,
  decirPieza,
  nivelDeHilo,
  nombrarHilo,
  padreDe,
  tableroEn,
  terminalesDeCadaHilo,
  titularHilo,
} from './nombres.ts';
import { cifra, decirLectura, enumerar, nombreDeClase } from './textos.ts';
import type { Estado } from './tipos.ts';

export const TABLA = 'tabla';
/** Pasos que se esperan antes de dar un circuito por inquieto. */
export const PACIENCIA = 64;

/** Lo que se mira a menudo de una red, ya buscado. */
interface Indice {
  readonly interruptores: ReadonlyMap<string, Interruptor>;
  readonly resistencias: ReadonlyMap<string, Resistencia>;
  /** Los hilos de cada nivel: los del tablero, con la clave vacía, y los de dentro de cada caja. */
  readonly hilosEn: ReadonlyMap<string, readonly Nodo[]>;
  readonly nodos: ReadonlySet<Nodo>;
  /** Los interruptores que tienen el mando en cada hilo. */
  readonly mandados: ReadonlyMap<Nodo, readonly Interruptor[]>;
  /** Cuántos interruptores hay dentro de cada caja, contando los de las cajas que lleva dentro. */
  readonly transistores: ReadonlyMap<string, number>;
  readonly puertos: ReadonlyMap<string, Red['cajas'][number]['puertos']>;
}

const indices = new WeakMap<Red, Indice>();

function indiceDe(red: Red): Indice {
  const guardado = indices.get(red);
  if (guardado !== undefined) return guardado;
  const transistores = new Map<string, number>();
  for (const { id } of red.interruptores)
    for (let ruta = padreDe(id); ruta !== null; ruta = padreDe(ruta))
      transistores.set(ruta, (transistores.get(ruta) ?? 0) + 1);
  const indice: Indice = {
    interruptores: new Map(red.interruptores.map((interruptor) => [interruptor.id, interruptor])),
    resistencias: new Map(red.resistencias.map((resistencia) => [resistencia.id, resistencia])),
    hilosEn: Map.groupBy(red.nodos, nivelDeHilo),
    nodos: new Set(red.nodos),
    mandados: Map.groupBy(red.interruptores, ({ mando }) => mando),
    transistores,
    puertos: new Map(red.cajas.map(({ ruta, puertos }) => [ruta, puertos])),
  };
  indices.set(red, indice);
  return indice;
}

const contenidoDe = (estado: Estado, ruta: string): readonly string[] => {
  const prefijo = ruta === '' ? '' : `${ruta}/`;
  return [
    ...(tableroEn(estado, ruta)?.piezas ?? []).map(({ id }) => prefijo + id),
    ...(indiceDe(redDe(estado)).hilosEn.get(ruta) ?? []),
  ];
};

const conTabla = ({ tablero }: Estado): boolean => tablero.entradas.length <= ENTRADAS_CON_TABLA;

export const piezas = (estado: Estado): readonly string[] => [
  ...contenidoDe(estado, ''),
  ...(conTabla(estado) ? [TABLA] : []),
];

/** «p1 de la NAND 3 de `m1`»: primero lo que se señala y luego dónde está. */
function conSuSitio(estado: Estado, ruta: string): string {
  const padre = padreDe(ruta);
  return padre === null ? ruta : `${ruta.slice(padre.length + 1)} ${conDe(decirPieza(estado, padre))}`;
}

/** «NAND 1» para `nand-1`, y «NAND m1» para una que se llama de otra manera. */
function rotuloDeCaja(estado: Estado, clase: string, ruta: string): string {
  const nombre = nombreDeClase(clase, cajonDe(estado.cajas));
  const cifra = cifraDe(ruta);
  if (cifra !== undefined) return `${nombre} de la ${cifra} cifra`;
  const sitio = conSuSitio(estado, ruta);
  return `${nombre} ${sitio.startsWith(`${clase}-`) ? sitio.slice(clase.length + 1) : sitio}`;
}

function rotuloDeHilo(estado: Estado, red: Red, nodo: Nodo): string {
  if (red.entradas.includes(nodo)) return `Entrada ${nodo}`;
  if (red.salidas.includes(nodo)) return `Salida ${nodo}`;
  const suelto = terminalesDeCadaHilo(red).get(nodo)?.length === 1;
  return `${titularHilo(estado, nodo)}${suelto ? ', sin unir a nada' : ''}`;
}

/** ¿Conduce hasta aquí algún interruptor desde un hilo con tensión, aunque ya no llegue a mover este? */
function tiranDeLejos({ lecturas, averias, ...estado }: Estado, nodo: Nodo): boolean {
  return redDe(estado).interruptores.some((pieza) => {
    const { arriba, abajo } = pieza;
    if (arriba !== nodo && abajo !== nodo) return false;
    const otro = lecturas[arriba === nodo ? abajo : arriba];
    return otro?.estado === 'alimentado' && comoEsta(pieza, lecturas, averias) === 'conduce';
  });
}

function explicarHilo(estado: Estado, nodo: Nodo, lectura: Lectura | undefined): string {
  const { vdd, vil, vih } = TENSIONES;
  if (nodo === VDD) return `El lado de la pila que está a ${voltios(vdd)}. De aquí salen todos los unos.`;
  if (nodo === GND) return 'El lado de la pila que se toma como 0 V. Aquí acaban todos los ceros.';
  if (estado.tablero.entradas.includes(nodo)) return 'Lo que hay aquí lo decide quien usa el circuito.';
  if (lectura?.estado === 'en-corto')
    return 'Llegan a la vez la alimentación y tierra. Pasa corriente sin parar, y la tensión queda en algún punto intermedio que este modelo no calcula. En un circuito de verdad se acerca al lado que tira con más fuerza.';
  if (lectura?.estado === 'al-aire' && tiranDeLejos(estado, nodo))
    return 'Los transistores que llegan hasta aquí conducen a medias y ya no tienen fuerza para moverlo, ni hacia arriba ni hacia abajo. Nadie tira de él y no pasa corriente.';
  if (lectura?.estado === 'al-aire')
    return lectura.mv === null
      ? 'No está unido ni a la alimentación ni a tierra, así que puede valer cualquier cosa.'
      : 'Ahora no está unido ni a la alimentación ni a tierra. Conserva la carga que le quedó, y en un chip la perdería poco a poco.';
  if (lectura === undefined || lectura.mv === null)
    return 'Depende de algo que todavía no se sabe cuánto vale.';
  const bit = bitDe(lectura);
  if (bit === null)
    return `Entre ${voltios(vil)} y ${voltios(vih)} la puerta siguiente puede leer un 0 o un 1. No sirve para guardar un bit.`;
  if (lectura.mv === 0 || lectura.mv === vdd)
    return `Un camino de interruptores que conducen lo une con ${bit === 1 ? 'la alimentación' : 'tierra'}.`;
  return `Se lee como un ${bit}, pero algún transistor del camino le ha quitado parte de la tensión.`;
}

function hilo(estado: Estado, red: Red, nodo: Nodo): PiezaViva {
  const lectura = estado.lecturas[nodo];
  const mandaEn = indiceDe(red).mandados.get(nodo) ?? [];
  return {
    id: nodo,
    padre: nivelDeHilo(nodo) || null,
    nombre: rotuloDeHilo(estado, red, nodo),
    valor: decirLectura(lectura),
    explicacion: explicarHilo(estado, nodo, lectura),
    partes: [],
    relaciones: mandaEn.map(({ id }): RelacionViva => ({
      tipo: 'controla',
      hacia: id,
      explicacion: 'Está unido a su mando, y según la tensión que haya aquí conduce o se corta.',
    })),
  };
}

const AVERIAS: Readonly<Record<Averia, readonly [valor: string, explicacion: string]>> = {
  abierto: ['averiado: no conduce', 'Está roto y no conduce, haya lo que haya en su mando.'],
  cerrado: ['averiado: conduce sin parar', 'Está roto y conduce, haya lo que haya en su mando.'],
};

const CUANDO_CONDUCE: Readonly<Record<Interruptor['clase'], string>> = {
  nmos: `Conduce cuando en su mando hay un 1. Deja pasar enteros los ceros y recorta los unos en ${voltios(TENSIONES.umbral)}.`,
  pmos: `Conduce cuando en su mando hay un 0. Deja pasar enteros los unos y no baja los ceros de ${voltios(TENSIONES.umbral)}.`,
  trabajo:
    'Está abierto mientras nadie lo toca y se cierra al accionarlo, con la mano o con la bobina de un relé.',
  reposo:
    'Está cerrado mientras nadie lo toca y se abre al accionarlo, con la mano o con la bobina de un relé.',
};

/** El extremo por el que entra lo que deja pasar: el que da a la alimentación o a tierra, si alguno da. */
function sentidoDe({ clase, arriba, abajo }: Interruptor): readonly [desde: Nodo, hacia: Nodo] {
  if (arriba === VDD || arriba === GND) return [arriba, abajo];
  if (abajo === VDD || abajo === GND) return [abajo, arriba];
  return clase === 'nmos' ? [abajo, arriba] : [arriba, abajo];
}

const COMO_SE_DICE = {
  conduce: 'conduce',
  cortado: 'cortado',
  'no-se-sabe': 'no se sabe si conduce',
} as const;

function interruptor(estado: Estado, pieza: Interruptor): PiezaViva {
  const { id, clase } = pieza;
  const averia = estado.averias[id];
  const como = comoEsta(pieza, estado.lecturas, estado.averias);
  const [desde, hacia] = sentidoDe(pieza);
  const [valor, explicacion] =
    averia === undefined ? [COMO_SE_DICE[como], CUANDO_CONDUCE[clase]] : AVERIAS[averia];
  return {
    id,
    padre: padreDe(id),
    nombre: `${nombreDeClase(clase, {})} ${conSuSitio(estado, id)}`,
    valor,
    explicacion,
    partes: [],
    relaciones:
      como === 'conduce' && desde !== hacia
        ? [
            {
              tipo: 'alimenta',
              hacia,
              explicacion: `Mientras conduce, lo une con ${nombrarHilo(estado, desde)}.`,
            },
          ]
        : [],
  };
}

function resistencia({ id, arriba, abajo }: Resistencia, estado: Estado): PiezaViva {
  const [uno, otro] = [estado.lecturas[arriba], estado.lecturas[abajo]].map((lectura) => bitDe(lectura));
  const pasa = uno !== null && otro !== null && uno !== otro;
  return {
    id,
    padre: padreDe(id),
    nombre: `Resistencia ${conSuSitio(estado, id)}`,
    valor: pasa ? 'pasa corriente' : 'no pasa corriente',
    explicacion:
      'Une sus dos extremos con poca fuerza: cualquier interruptor que conduzca le gana. Mientras haya un 1 en un lado y un 0 en el otro, la atraviesa corriente y se calienta.',
    partes: [],
    relaciones: [],
  };
}

/** Lo que da cada caja con unas entradas, ya calculado. */
const respuestas = new WeakMap<Tablero, Map<string, readonly (Bit | null)[]>>();

/** Lo que saldrá de una caja con lo que tiene ahora en las entradas, si se la deja asentarse. */
function loQueDara(estado: Estado, ruta: string, dentro: Tablero, puertos: CajaPuesta['puertos']) {
  const entradas = Object.fromEntries(
    dentro.entradas.flatMap((entrada) => {
      const mv = estado.lecturas[puertos[entrada] ?? '']?.mv ?? null;
      return mv === null ? [] : [[entrada, mv] as const];
    }),
  );
  const averias = Object.fromEntries(
    Object.entries(estado.averias)
      .filter(([pieza]) => pieza.startsWith(`${ruta}/`))
      .map(([pieza, averia]) => [pieza.slice(ruta.length + 1), averia]),
  );
  const clave = JSON.stringify([entradas, averias]);
  const suyas = respuestas.get(dentro) ?? new Map<string, readonly (Bit | null)[]>();
  respuestas.set(dentro, suyas);
  const guardada = suyas.get(clave);
  if (guardada !== undefined) return guardada;
  const red = redDe({ tablero: dentro, cajas: estado.cajas });
  const { lecturas } = asentar(red, entradas, sinTension(red, entradas), PACIENCIA, averias);
  const dara = dentro.salidas.map((salida) => bitDe(lecturas[red.nodoDe[salida] ?? salida]));
  suyas.set(clave, dara);
  return dara;
}

/** Las salidas de una caja que todavía no son las que tocan: aún no les ha dado tiempo a cambiar. */
export function salidasPorLlegar(estado: Estado, ruta: string): readonly string[] {
  const dentro = tableroEn(estado, ruta);
  const puertos = indiceDe(redDe(estado)).puertos.get(ruta);
  if (dentro === null || puertos === undefined) return [];
  const dara = loQueDara(estado, ruta, dentro, puertos);
  return dentro.salidas.filter((salida, lugar) => {
    const toca = dara[lugar] ?? null;
    return toca !== null && toca !== bitDe(estado.lecturas[puertos[salida] ?? '']);
  });
}

function caja(estado: Estado, red: Red, ruta: string, { clase }: PiezaPuesta): PiezaViva {
  const cajon = cajonDe(estado.cajas);
  const indice = indiceDe(red);
  const puertos = indice.puertos.get(ruta) ?? {};
  const { entradas = [], salidas = [] } = cajon[clase]?.tablero ?? {};
  const decir = (nombres: readonly string[]): string =>
    nombres
      .map((nombre) => cifra(bitDe(estado.lecturas[puertos[nombre] ?? ''])))
      .join(nombres.length > 4 ? '' : ' ');
  const transistores = indice.transistores.get(ruta) ?? 0;
  const cifras: readonly Cifra[] = [
    { nombre: 'Transistores', valor: String(transistores), categoria: 'ilustracion' },
  ];
  return {
    id: ruta,
    padre: padreDe(ruta),
    nombre: rotuloDeCaja(estado, clase, ruta),
    valor: `${decir(entradas)} → ${salidasPorLlegar(estado, ruta).length > 0 ? 'todavía ' : ''}${decir(salidas)}`,
    explicacion: `Una caja con ${transistores} transistores dentro. Por fuera solo se ven sus entradas y ${salidas.length === 1 ? 'su salida' : 'sus salidas'}.`,
    cifras,
    partes: contenidoDe(estado, ruta),
    relaciones: [...new Set(salidas.map((salida) => puertos[salida] ?? ''))]
      .filter((nodo) => nodo !== '')
      .map((nodo): RelacionViva => ({
        tipo: 'alimenta',
        hacia: nodo,
        explicacion: 'Es una de sus salidas: lo que hay en este hilo lo ponen los transistores de dentro.',
      })),
  };
}

const filaDe = (numero: number): string => `${TABLA}/fila-${numero}`;

export function decirFila(entradas: readonly string[], numero: number): string {
  return enumerar(
    Object.entries(entradasDeFila(entradas, numero)).map(([nombre, bit]) => `\`${nombre}\` = ${bit}`),
  );
}

function fila({ tablero, tabla }: Estado, numero: number): PiezaViva | null {
  if (!Number.isInteger(numero) || numero < 0 || numero >= filasDe(tablero.entradas.length)) return null;
  const apuntada = tabla.find((otra) => otra.fila === numero);
  const floja = apuntada?.salidas.some(({ firme }) => !firme) ?? false;
  return {
    id: filaDe(numero),
    padre: TABLA,
    nombre: `Fila ${numero}`,
    valor:
      apuntada === undefined
        ? 'sin probar'
        : tablero.salidas.map((salida, i) => `${salida} = ${cifra(apuntada.salidas[i]?.bit)}`).join(', '),
    explicacion: `Lo que sale con ${decirFila(tablero.entradas, numero)}.${
      floja ? ' Nadie sujetaba la salida: lo que se leyó era la carga que quedaba de la fila anterior.' : ''
    }`,
    partes: [],
    relaciones: [],
  };
}

function tablaEntera(estado: Estado): PiezaViva {
  const cuantas = filasDe(estado.tablero.entradas.length);
  return {
    id: TABLA,
    padre: null,
    nombre: 'Tabla de verdad',
    valor: `${estado.tabla.length} de ${cuantas} ${cuantas === 1 ? 'fila' : 'filas'}`,
    explicacion: 'Una fila por cada combinación de las entradas, con lo que ha salido al probarla.',
    partes: Array.from({ length: cuantas }, (_, numero) => filaDe(numero)),
    relaciones: [],
  };
}

export function examinar(estado: Estado, id: string): PiezaViva | null {
  if (id === TABLA || id.startsWith(`${TABLA}/`)) {
    if (!conTabla(estado)) return null;
    return id === TABLA ? tablaEntera(estado) : fila(estado, Number(/^tabla\/fila-(\d+)$/u.exec(id)?.[1]));
  }
  const red = redDe(estado);
  const { interruptores, resistencias, nodos } = indiceDe(red);
  if (nodos.has(id)) return hilo(estado, red, id);
  const uno = interruptores.get(id);
  if (uno !== undefined) return interruptor(estado, uno);
  const otra = resistencias.get(id);
  if (otra !== undefined) return resistencia(otra, estado);
  const padre = padreDe(id);
  const puesta = tableroEn(estado, padre ?? '')?.piezas.find(
    (pieza) => pieza.id === id.slice(padre === null ? 0 : padre.length + 1),
  );
  return puesta === undefined ? null : caja(estado, red, id, puesta);
}

/** ¿Hay algún mando con una tensión que no sea ni la de la alimentación ni la de tierra? */
export const hayMandosAMedias = (estado: Estado): boolean =>
  redDe(estado).interruptores.some(({ mando }) => {
    const mv = estado.lecturas[mando]?.mv ?? null;
    return mv === null || (mv !== 0 && mv !== TENSIONES.vdd);
  });

/** ¿Pasa corriente de la alimentación a tierra aunque no se mueva nada? */
export const gasta = (estado: Estado): boolean =>
  gastaEnReposo(redDe(estado), estado.lecturas, estado.averias);
