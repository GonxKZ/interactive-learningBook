/**
 * Una cifra de la ALU, montada con las mismas cajas que la mesa de puertas. `alu.ts` hace la cuenta; aquí está el
 * circuito que la hace de verdad, y por eso se puede abrir hasta llegar a un transistor.
 */
import type { IdPieza } from '#dominio/compartido/identificadores.ts';
import type { PiezaViva } from '#dominio/laboratorios/nucleo/motor.ts';
import { tablero } from '../../circuitos/biblioteca.ts';
import type { Caja } from '../../circuitos/red.ts';
import { motor as mesa } from '../ins-mesa-de-puertas/motor.ts';
import type { Estado } from '../ins-mesa-de-puertas/tipos.ts';
import type { Bit, Cifra, Operacion } from './alu.ts';

/** Dos multiplexores en fila: el primero elige entre la suma y la Y, y el segundo, entre eso y el dato. */
export const ELIGE: Caja = {
  id: 'elige-entre-tres',
  nombre: 'Multiplexor de 3',
  tablero: tablero('suma y dato op0 op1 → s', { cuenta: ['mux-2', 2, 1], final: ['mux-2', 4, 2] }, [
    'suma cuenta/a',
    'y cuenta/b',
    'op0 cuenta/elige',
    'cuenta/s final/a',
    'dato final/b',
    'op1 final/elige',
    's final/s',
  ]),
};

/** `a` es la cifra del acumulador, `b` la del dato y `llega` el acarreo de la cifra anterior. */
export const CIFRA = tablero(
  'a b llega op0 op1 → sale lleva',
  {
    n1: ['nand', 2, 2],
    n2: ['nand', 3, 1],
    n3: ['nand', 3, 3],
    n4: ['nand', 4, 2],
    n5: ['nand', 5, 2],
    n6: ['nand', 6, 1],
    n7: ['nand', 6, 3],
    suma: ['nand', 7, 2],
    y: ['nand', 6, 5],
    acarreo: ['nand', 7, 4],
    elige: [ELIGE.id, 8, 2],
  },
  [
    'a n1/a n2/a',
    'b n1/b n3/b elige/dato',
    'n1/s n2/b n3/a acarreo/b y/a y/b',
    'n2/s n4/a',
    'n3/s n4/b',
    'n4/s n5/a n6/a',
    'llega n5/b n7/b',
    'n5/s n6/b n7/a acarreo/a',
    'n6/s suma/a',
    'n7/s suma/b',
    'suma/s elige/suma',
    'y/s elige/y',
    'op0 elige/op0',
    'op1 elige/op1',
    'sale elige/s',
    'lleva acarreo/s',
  ],
);

/** Lo que hay que poner en los dos mandos del multiplexor para que deje pasar cada cosa. */
export const MANDOS_DE_ELEGIR: Readonly<Record<Operacion, { readonly op0: Bit; readonly op1: Bit }>> = {
  suma: { op0: 0, op1: 0 },
  y: { op0: 1, op1: 0 },
  pasa: { op0: 0, op1: 1 },
};

/** Tres entradas y tres operaciones dan veinticuatro circuitos, y cada uno se queda siempre igual. */
const asentados = new Map<string, Estado>();

export function circuitoDe({ a, b, llega }: Cifra['entran'], operacion: Operacion): Estado {
  const clave = `${a}${b}${llega}${operacion}`;
  const guardado = asentados.get(clave);
  if (guardado !== undefined) return guardado;
  const inicial = mesa.iniciar({
    tablero: CIFRA,
    cajas: [ELIGE],
    entradas: { a, b, llega, ...MANDOS_DE_ELEGIR[operacion] },
    averias: {},
    guion: [],
    filas: [],
  });
  const { estado } = mesa.reducir(inicial, { tipo: 'asienta' });
  asentados.set(clave, estado);
  return estado;
}

/** Una pieza de dentro de la cifra que no tiene ficha propia: un hilo, un transistor o una caja del multiplexor. */
export function examinarDentro(circuito: Estado, cifra: IdPieza, ruta: string): PiezaViva | null {
  const viva = mesa.examinar(circuito, ruta);
  if (viva === null) return null;
  const aqui = (id: string): IdPieza => `${cifra}/${id}`;
  return {
    ...viva,
    id: aqui(ruta),
    padre: viva.padre === null ? cifra : aqui(viva.padre),
    partes: viva.partes.map(aqui),
    relaciones: viva.relaciones.map((relacion) => ({ ...relacion, hacia: aqui(relacion.hacia) })),
  };
}
