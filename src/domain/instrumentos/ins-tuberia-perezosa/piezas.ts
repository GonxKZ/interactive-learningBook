/** Las piezas: una fila por la fuente y por cada operación, y los elementos, que van bajando de fila en fila. */
import type { IdPieza } from '../../compartido/identificadores.ts';
import type { PiezaViva } from '../../laboratorios/nucleo/motor.ts';
import type { Etapa, Tuberia } from './programa.ts';
import { escribir, tuberiaDe } from './tuberia.ts';
import type { Elemento, Estado, Memoria } from './tuberia.ts';

export const idDeFila = (fila: number): IdPieza => `fila-${fila}`;
export const idDeElemento = ({ id }: Pick<Elemento, 'id'>): IdPieza => `elemento-${id}`;

const cuantasFilas = (tuberia: Tuberia | null): number => (tuberia === null ? 0 : tuberia.etapas.length + 2);

export const piezas = (estado: Estado): readonly IdPieza[] =>
  Array.from({ length: cuantasFilas(tuberiaDe(estado.programa)) }, (_, fila) => idDeFila(fila));

export const todasLasPiezas = (estado: Estado): readonly IdPieza[] => [
  ...piezas(estado),
  ...estado.elementos.map(idDeElemento),
];

/* — Las filas ———————————————————————————————————————————————————————————— */

const EXPLICA: Readonly<Record<Etapa['op'], string>> = {
  filter: 'Mira cada elemento y lo deja pasar o lo descarta. No guarda ninguno.',
  map: 'Cambia cada elemento por otro y lo pasa enseguida. No guarda ninguno.',
  mapToObj:
    'Cambia cada `int` por lo que diga la función. De aquí en adelante es un `Stream`, que lleva objetos.',
  boxed:
    'Mete cada `int` en un objeto `Integer` sin cambiar cuánto vale. De aquí en adelante es un `Stream`, que lleva objetos.',
  takeWhile:
    'Deja pasar elementos hasta el primero que no cumple la condición. Desde entonces no quiere más, y lo dice.',
  limit:
    'Cuenta los que pasan por aquí. Cuando llegan a los que se han pedido, avisa de que no hacen falta más.',
  skip: 'Descarta los primeros y deja pasar a los demás. Solo guarda cuántos le quedan por descartar.',
  distinct: 'Guarda los que ha visto, para descartar los que se repiten.',
  sorted:
    'Hasta que no ha visto el último no puede saber cuál va primero, así que se los queda todos. Después empieza otro bucle desde aquí.',
};

/** Los que han pasado de una fila, y los que han llegado a ella. */
function lasCuentas(
  { elementos }: Estado,
  fila: number,
): { readonly llegan: number; readonly siguen: number } {
  const llegan = elementos.filter(({ en }) => en >= fila);
  const parados = llegan.filter(({ en, como }) => en === fila && (como === 'fuera' || como === 'guardado'));
  return { llegan: llegan.length, siguen: llegan.length - parados.length };
}

function comoVa(estado: Estado, fila: number, etapa: Etapa, memoria: Memoria | undefined): string {
  const { llegan, siguen } = lasCuentas(estado, fila);
  const guardados = estado.elementos.filter(({ en, como }) => en === fila && como === 'guardado').length;
  if (llegan === 0) return 'no ha llegado ninguno';
  const han = `${siguen === 1 ? 'ha' : 'han'} pasado ${siguen}`;
  switch (etapa.op) {
    case 'map':
    case 'mapToObj':
      return `ha cambiado ${siguen}`;
    case 'boxed':
      return han;
    case 'sorted':
      return etapa.yaLoEstan ? han : `guarda ${guardados}`;
    case 'limit':
      return `${han}${memoria?.quedan === 0 ? ', y no quiere más' : ` de ${etapa.cuantos}`}`;
    case 'takeWhile':
      return `${han}${memoria?.cerrada === true ? ', y no quiere más' : ''}`;
    case 'filter':
    case 'distinct':
    case 'skip':
      return `${han} de ${llegan}`;
  }
}

/** Lo mismo en dos o tres letras, para el rótulo de la fila. */
export function cuentaDe(estado: Estado, tuberia: Tuberia, fila: number): string {
  const { fuente, etapas } = tuberia;
  const { llegan, siguen } = lasCuentas(estado, fila);
  const etapa = etapas[fila - 1];
  if (fila === 0) {
    const pedidos = estado.elementos.filter(({ como }) => como !== 'espera').length;
    return fuente.tipo === 'lista' ? `${pedidos} de ${fuente.valores.length}` : String(pedidos);
  }
  if (etapa === undefined) return estado.fallo === null ? (estado.resultado ?? 'nada aún') : 'excepción';
  if (llegan === 0) return 'nada aún';
  if (etapa.op === 'limit') return `${siguen} de ${etapa.cuantos}`;
  if (etapa.op === 'map' || etapa.op === 'mapToObj' || etapa.op === 'boxed') return String(siguen);
  return etapa.op === 'sorted' && !etapa.yaLoEstan ? `guarda ${llegan - siguen}` : `${siguen} de ${llegan}`;
}

function piezaDeFila(estado: Estado, tuberia: Tuberia, fila: number): PiezaViva | null {
  const { fuente, etapas, final } = tuberia;
  const comun = {
    id: idDeFila(fila),
    padre: null,
    partes: estado.elementos.filter(({ en }) => en === fila).map(idDeElemento),
    relaciones: [],
  };
  if (fila === 0) {
    const pedidos = estado.elementos.filter(({ como }) => como !== 'espera').length;
    return {
      ...comun,
      nombre: `\`${fuente.texto}\``,
      valor:
        fuente.tipo === 'lista' ? `ha dado ${pedidos} de ${fuente.valores.length}` : `ha dado ${pedidos}`,
      explicacion:
        fuente.tipo === 'lista'
          ? 'Es la fuente. Da los elementos de uno en uno, y solo si alguien se los pide.'
          : 'Es la fuente, y no se acaba nunca. Calcula cada elemento a partir del anterior cuando se lo piden.',
    };
  }
  const etapa = etapas[fila - 1];
  if (etapa !== undefined)
    return {
      ...comun,
      nombre: `\`${etapa.texto}\``,
      valor: comoVa(estado, fila, etapa, estado.memorias[fila - 1]),
      explicacion:
        etapa.op === 'sorted' && etapa.yaLoEstan
          ? 'Los elementos ya le llegan ordenados, y la biblioteca lo sabe. Los deja pasar sin guardarlos.'
          : EXPLICA[etapa.op],
    };
  if (fila !== etapas.length + 1) return null;
  return {
    ...comun,
    nombre: `\`${final.texto}\``,
    valor:
      estado.fallo ??
      (estado.resultado === null
        ? estado.salida.length === 0
          ? 'no ha llegado ninguno'
          : `lleva \`${escribir(estado.salida)}\``
        : `\`${estado.resultado}\``),
    explicacion:
      'Es la que pone el bucle. Hasta que no se la llama no se mueve ningún elemento, y es ella quien los va pidiendo.',
  };
}

/* — Los elementos ————————————————————————————————————————————————————————— */

const COMO: Readonly<Record<Elemento['como'], { readonly dice: string; readonly explicacion: string }>> = {
  espera: { dice: ', sin pedir', explicacion: 'Sigue en la fuente. Nadie lo ha pedido todavía.' },
  va: { dice: '', explicacion: 'Es el que está bajando. Hasta que no acabe no se pide otro.' },
  fuera: {
    dice: ', descartado',
    explicacion: 'Se ha quedado aquí, y las operaciones de detrás no lo han visto.',
  },
  guardado: { dice: ', guardado', explicacion: 'Lo tiene `sorted`, y seguirá cuando le toque por orden.' },
  llega: { dice: '', explicacion: 'Ha llegado hasta la última operación.' },
};

function piezaDeElemento(elemento: Elemento): PiezaViva {
  const { id, valor, en, como, pasos } = elemento;
  const [salio = valor] = pasos;
  const { dice, explicacion } = COMO[como];
  return {
    id: idDeElemento(elemento),
    padre: idDeFila(en),
    nombre: `El elemento ${id}`,
    valor: `${typeof valor === 'string' ? `«${valor}»` : valor}${dice}`,
    explicacion: valor === salio ? explicacion : `${explicacion} En la fuente era ${salio}.`,
    partes: [],
    relaciones: [],
  };
}

export function examinar(estado: Estado, id: IdPieza): PiezaViva | null {
  const tuberia = tuberiaDe(estado.programa);
  if (tuberia === null) return null;
  const elemento = estado.elementos.find((uno) => idDeElemento(uno) === id);
  if (elemento !== undefined) return piezaDeElemento(elemento);
  const fila = Array.from({ length: cuantasFilas(tuberia) }, (_, una) => una).find(
    (una) => idDeFila(una) === id,
  );
  return fila === undefined ? null : piezaDeFila(estado, tuberia, fila);
}
