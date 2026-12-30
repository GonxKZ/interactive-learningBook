/** Lo que se puede tocar: quien llama, el proxy, lo que tiene detrás y cada llamada. */
import type { Cifra } from '#dominio/anatomia/anatomia.ts';
import type { IdPieza } from '#dominio/compartido/identificadores.ts';
import type { PiezaViva, RelacionViva } from '#dominio/laboratorios/nucleo/motor.ts';
import type { Llamada } from './llamada.ts';
import { CABEN, espera } from './mochila.ts';
import type { HiloDeLaMochila, Mochila } from './mochila.ts';
import type { Estado } from './partida.ts';
import { enMB, leidos, RETRATOS } from './retratos.ts';
import type { Retratos } from './retratos.ts';
import { EL_QUE_REPITE, MS_POR_VIAJE } from './tienda.ts';
import type { Tienda } from './tienda.ts';

export const QUIEN_LLAMA: IdPieza = 'quien';
export const EL_PROXY: IdPieza = 'proxy';
export const EL_DE_VERDAD: IdPieza = 'de-verdad';
export const idDeHilo = (cual: number): IdPieza => `quien/hilo-${cual + 1}`;
export const idDeLlamada = (cual: number): IdPieza => `llamada-${cual + 1}`;

export const cuantos = (cuenta: number, uno: string, varios: string): string =>
  `${cuenta} ${cuenta === 1 ? uno : varios}`;
const cifra = (nombre: string, valor: string): Cifra => ({ nombre, valor, categoria: 'ilustracion' });

/** Los retratos de verdad se pueden usar sin nada delante. */
export const hayProxy = ({ mundo }: Pick<Estado, 'mundo'>): boolean =>
  mundo.clase !== 'retratos' || mundo.conProxy;
export const piezas = (estado: Estado): readonly IdPieza[] => [
  QUIEN_LLAMA,
  ...(hayProxy(estado) ? [EL_PROXY] : []),
  EL_DE_VERDAD,
  ...estado.llamadas.map((_, cual) => idDeLlamada(cual)),
];

type Suya = Pick<PiezaViva, 'nombre' | 'valor' | 'explicacion'> &
  Partial<Pick<PiezaViva, 'cifras' | 'partes'>>;
type LosTres = Readonly<Record<'quien' | 'proxy' | 'deVerdad', Suya>>;

/* — Los retratos ———————————————————————————————————————————————————————————————————— */

const deLosRetratos = (mundo: Retratos): LosTres => ({
  quien: {
    nombre: 'El menú',
    valor: mundo.abierto ? cuantos(mundo.dibujados.length, 'dibujado', 'dibujados') : 'sin abrir',
    explicacion:
      'Es una lista con cien personajes, y en la pantalla caben unos pocos. Usa las mismas dos funciones, haya proxy o no.',
    cifras: [cifra('Por hacer', String(mundo.quedan))],
  },
  proxy: {
    nombre: 'El proxy',
    valor: mundo.abierto ? `${RETRATOS}, y ${mundo.cargados.length} con su retrato` : 'todavía ninguno',
    explicacion:
      'Hay uno por retrato, y mide lo que un nombre y un puntero. Crea el de verdad la primera vez que hay que dibujarlo.',
  },
  deVerdad: {
    nombre: 'Los retratos',
    valor: `${cuantos(mundo.cargados.length, 'leído', 'leídos')}, ${enMB(leidos(mundo))}`,
    explicacion: 'Cada uno son 256 por 256 píxeles de cuatro bytes, y al crearse los lee del disco.',
  },
});

/* — La mochila —————————————————————————————————————————————————————————————————————— */

export function queHace(mochila: Mochila, hilo: HiloDeLaMochila): string {
  if (hilo.llama === null) return 'ha acabado';
  if (espera(mochila, hilo)) return 'espera';
  if (hilo.fase === 'fuera') return hilo.vio === null ? 'va a llamar' : `ha visto ${hilo.vio}`;
  return hilo.fase === 'dentro' ? 'está dentro' : 'va a abrir';
}
const elHilo = (mochila: Mochila, hilo: HiloDeLaMochila, cual: number): PiezaViva => ({
  id: idDeHilo(cual),
  padre: QUIEN_LLAMA,
  nombre: `El hilo ${cual + 1}`,
  valor: queHace(mochila, hilo),
  explicacion: `Quiere meter ${hilo.cosa}, si hay menos de ${CABEN}.`,
  cifras: [cifra('Cuántas ha visto', hilo.vio === null ? 'no lo ha mirado' : String(hilo.vio))],
  partes: [],
  relaciones: [],
});

const deLaMochila = (mundo: Mochila): LosTres => ({
  quien: {
    nombre: 'Los hilos',
    valor: cuantos(mundo.hilos.filter(({ llama }) => llama !== null).length, 'sin acabar', 'sin acabar'),
    explicacion: mundo.deUnaVez
      ? 'Los dos llaman a una función que mira y mete.'
      : 'Los dos hacen lo mismo. Miran cuántas hay, y si son menos de dos meten la suya.',
    partes: mundo.hilos.map((_, cual) => idDeHilo(cual)),
  },
  proxy: {
    nombre: 'El proxy',
    valor: mundo.cerrojo === null ? 'abierto' : `cerrado por el hilo ${mundo.cerrojo + 1}`,
    explicacion: 'Cierra el cerrojo al empezar una llamada y lo abre al acabarla. No sabe cuáles van juntas.',
  },
  deVerdad: {
    nombre: 'La mochila',
    valor: `hay ${mundo.cosas.length}, y caben ${CABEN}`,
    explicacion: 'No sabe nada de hilos. Mete lo que le dan, sin mirar si cabe.',
    cifras: [cifra('Lleva', mundo.cosas.join(', '))],
  },
});

/* — La tienda ——————————————————————————————————————————————————————————————————————— */

const loQueSabe = ({ que, sabidos, precios, acabado }: Tienda): string => {
  if (que === 'compra') return acabado ? 'tiene la poción' : 'no la tiene';
  return `sabe ${cuantos(sabidos ?? 0, 'precio', 'precios')}${sabidos === null ? '' : ` de ${precios}`}`;
};
const deLaTienda = (mundo: Tienda): LosTres => ({
  quien: {
    nombre: 'El juego',
    valor: loQueSabe(mundo),
    explicacion:
      mundo.que === 'compra'
        ? 'Compra una poción de siete monedas con una sola llamada, y hasta que no le contestan no sabe si la tiene.'
        : 'Va a enseñar la lista de precios. Es la misma función que usaba con la tienda en su ordenador.',
  },
  proxy: {
    nombre: 'El proxy',
    valor: `${cuantos(mundo.viajes, 'viaje', 'viajes')}, ${mundo.viajes * MS_POR_VIAJE} ms`,
    explicacion:
      'Manda cada llamada por la red y espera. Si pasa el tiempo y no hay respuesta, la manda otra vez sin decírselo al juego.',
    cifras: [
      cifra('Cada viaje', `${MS_POR_VIAJE} ms`),
      cifra('Sin contestar', mundo.deCamino ? 'uno' : 'ninguno'),
    ],
  },
  deVerdad: {
    nombre: 'La tienda',
    valor:
      mundo.que === 'compra'
        ? `${cuantos(mundo.compras, 'compra', 'compras')}, ${mundo.monedas} monedas`
        : cuantos(mundo.precios, 'precio', 'precios'),
    explicacion:
      mundo.que === 'compra' && mundo.pensadaParaEsto
        ? 'Cada compra trae un recibo. Si llega otra con el mismo, contesta lo que contestó y no cobra.'
        : 'Está en otro ordenador, y hace lo que le llega. No sabe si algo es nuevo o si lo repiten.',
  },
});

/* — Lo común ————————————————————————————————————————————————————————————————————————— */

export function losTres({ mundo }: Pick<Estado, 'mundo'>): LosTres {
  switch (mundo.clase) {
    case 'retratos':
      return deLosRetratos(mundo);
    case 'mochila':
      return deLaMochila(mundo);
    case 'tienda':
      return deLaTienda(mundo);
  }
}

const COMO_VA: Readonly<Record<Llamada['como'], string>> = {
  'a-medias': 'sin contestar',
  hecha: 'contestada',
  'se-pierde': 'la respuesta se ha perdido',
};
/** Quién la hace, si no es quien se espera, y hasta dónde ha llegado. */
function queEs({ quien, llega }: Llamada): string {
  if (quien === EL_QUE_REPITE)
    return 'La hace el proxy, porque no le llegó la respuesta de la anterior. El juego no sabe que se ha repetido.';
  return llega === 'proxy'
    ? 'El proxy no la ha pasado. Lo que hay detrás no se ha enterado.'
    : 'Ha llegado hasta el de verdad.';
}
const laLlamada = (llamada: Llamada, cual: number): PiezaViva => {
  const { quien, llama, llega, dice, como } = llamada;
  return {
    id: idDeLlamada(cual),
    padre: null,
    nombre: `La llamada ${cual + 1}, \`${llama}\``,
    valor: `${COMO_VA[como]}${dice === '' || como === 'se-pierde' ? '' : `, ${dice}`}`,
    explicacion: queEs(llamada),
    cifras: [cifra('Llama', quien)],
    partes: [],
    relaciones: [
      {
        tipo: 'apunta',
        hacia: llega === 'proxy' ? EL_PROXY : EL_DE_VERDAD,
        explicacion: 'Hasta ahí ha llegado.',
      },
    ],
  };
};

const elDeDetras = (hacia: IdPieza, explicacion: string): RelacionViva => ({
  tipo: 'apunta',
  hacia,
  explicacion,
});

export function examinar(estado: Estado, id: IdPieza): PiezaViva | null {
  const { quien, proxy, deVerdad } = losTres(estado);
  const con = (suya: Suya, relaciones: readonly RelacionViva[]): PiezaViva => ({
    id,
    padre: null,
    cifras: [],
    partes: [],
    ...suya,
    relaciones,
  });
  if (id === QUIEN_LLAMA)
    return con(quien, [
      hayProxy(estado)
        ? elDeDetras(EL_PROXY, 'Le llama a él, y no sabe que no es el de verdad.')
        : elDeDetras(EL_DE_VERDAD, 'Le llama sin nadie en medio.'),
    ]);
  if (id === EL_PROXY)
    return hayProxy(estado)
      ? con(proxy, [elDeDetras(EL_DE_VERDAD, 'Tiene las mismas funciones que él.')])
      : null;
  if (id === EL_DE_VERDAD) return con(deVerdad, []);
  const { mundo, llamadas } = estado;
  if (mundo.clase === 'mochila') {
    const cual = mundo.hilos.findIndex((_, lugar) => idDeHilo(lugar) === id);
    const hilo = mundo.hilos[cual];
    if (hilo !== undefined) return elHilo(mundo, hilo, cual);
  }
  const cual = llamadas.findIndex((_, lugar) => idDeLlamada(lugar) === id);
  const llamada = llamadas[cual];
  return llamada === undefined ? null : laLlamada(llamada, cual);
}

/** Todas, también las que son parte de otra. */
export const todas = (estado: Estado): readonly IdPieza[] =>
  piezas(estado).flatMap((id) => [id, ...(examinar(estado, id)?.partes ?? [])]);
