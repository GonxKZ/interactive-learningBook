/** Lo que el lector puede señalar: qué se ejecuta, con qué datos y cada fila de la tabla. */
import type { IdPieza } from '#dominio/compartido/identificadores.ts';
import type { PiezaViva } from '#dominio/laboratorios/nucleo/motor.ts';
import type { Algoritmo, Entrada } from './contar.ts';
import { anteriorA } from './motor.ts';
import type { Estado, Fila } from './motor.ts';
import { cifra, pasos, queCuenta, veces } from './relato.ts';

export const piezas = (): readonly IdPieza[] => ['algoritmo', 'entrada', 'tabla'];

const ALGORITMO: Readonly<Record<Algoritmo, { readonly valor: string; readonly explicacion: string }>> = {
  'uno-a-uno': {
    valor: 'buscar de uno en uno',
    explicacion: 'Mira los números de la lista por orden hasta dar con el que busca o llegar al final.',
  },
  'por-mitades': {
    valor: 'buscar por mitades',
    explicacion: 'Mira el del medio y se queda con la mitad donde puede estar. Necesita la lista en orden.',
  },
  insercion: {
    valor: 'ordenar por inserción',
    explicacion: 'Coge los números de uno en uno y lleva cada uno hacia la izquierda hasta su sitio.',
  },
  mezcla: {
    valor: 'ordenar por mezcla',
    explicacion: 'Ordena cada mitad por separado y después las junta comparando las dos que van primero.',
  },
  'fib-recursiva': {
    valor: 'Fibonacci con la definición',
    explicacion: 'Para saber un número pide los dos anteriores, y cada uno vuelve a pedir los suyos.',
  },
  'fib-con-tabla': {
    valor: 'Fibonacci con una tabla',
    explicacion: 'Apunta cada número en cuanto lo sabe, y así no tiene que calcularlo otra vez.',
  },
};

const ENTRADA: Readonly<Record<Entrada, { readonly valor: string; readonly explicacion: string }>> = {
  'en-orden': { valor: 'en orden', explicacion: 'La lista ya viene de menor a mayor.' },
  'al-reves': { valor: 'al revés', explicacion: 'La lista viene de mayor a menor.' },
  'al-azar': {
    valor: 'al azar',
    explicacion: 'La lista viene barajada. Con la misma semilla sale siempre la misma baraja.',
  },
};

function entradaDe({ configuracion: { algoritmo, entrada } }: Estado): {
  readonly valor: string;
  readonly explicacion: string;
} {
  if (algoritmo === 'insercion' || algoritmo === 'mezcla') return ENTRADA[entrada];
  if (algoritmo === 'uno-a-uno' || algoritmo === 'por-mitades') {
    return {
      valor: 'un número que no está',
      explicacion: 'Es menor que todos los de la lista, que viene en orden. Es el peor caso de los dos.',
    };
  }
  return {
    valor: 'el número `n`',
    explicacion: 'Aquí no hay lista. El tamaño es el propio número que se pide.',
  };
}

function fila(estado: Estado, cual: Fila): PiezaViva {
  const { algoritmo } = estado.configuracion;
  const anterior = anteriorA(estado, cual.n);
  const comparada = veces(algoritmo, cual, anterior);
  return {
    id: `tabla/${String(cual.n)}`,
    padre: 'tabla',
    nombre: `\`n\` = ${cifra(cual.n)}`,
    valor: pasos(algoritmo, cual.pasos),
    explicacion: 'El algoritmo se ha ejecutado entero con este tamaño, y esto es lo que marca el contador.',
    cifras:
      comparada === null
        ? []
        : [{ nombre: comparada.que, valor: comparada.cuantas, categoria: 'ilustracion' }],
    partes: [],
    relaciones:
      anterior === null
        ? []
        : [
            {
              tipo: 'necesita',
              hacia: `tabla/${String(anterior.n)}`,
              explicacion: 'Se compara con la fila de antes para ver cuántas veces más trabajo ha dado.',
            },
          ],
  };
}

export function examinar(estado: Estado, id: IdPieza): PiezaViva | null {
  const { algoritmo } = estado.configuracion;
  const base = { id, padre: null, partes: [], relaciones: [] } as const;
  if (id === 'algoritmo') {
    return {
      ...base,
      nombre: 'El algoritmo',
      ...ALGORITMO[algoritmo],
      cifras: [{ nombre: 'qué se cuenta', valor: queCuenta(algoritmo), categoria: 'ilustracion' }],
    };
  }
  if (id === 'entrada') return { ...base, nombre: 'Con qué se prueba', ...entradaDe(estado) };
  if (id === 'tabla') {
    const { filas } = estado;
    return {
      ...base,
      nombre: 'La tabla',
      valor: filas.length === 1 ? '1 fila' : `${String(filas.length)} filas`,
      explicacion:
        'Una fila por cada tamaño probado. Lo que importa es cuántas veces mayor es cada cuenta que la de encima.',
      partes: filas.map(({ n }) => `tabla/${String(n)}`),
    };
  }
  const pedida = estado.filas.find(({ n }) => id === `tabla/${String(n)}`);
  return pedida === undefined ? null : fila(estado, pedida);
}
