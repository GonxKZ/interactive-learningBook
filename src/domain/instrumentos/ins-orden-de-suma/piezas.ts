/** Qué es y cuánto vale cada nodo del árbol. */
import type { Cifra } from '../../anatomia/anatomia.ts';
import type { PiezaViva } from '../../laboratorios/nucleo/motor.ts';
import { comparar, deClave, absoluto, restar } from '../../numeros/racional.ts';
import type { Racional } from '../../numeros/racional.ts';
import {
  alturaDe,
  aproximado,
  condicionamientoDe,
  cotaDe,
  decimal,
  errorDe,
  nodoDe,
  sumaExactaDe,
  sumasDe,
  tope,
  valorDe,
} from './lectura.ts';
import type { Estado, Nodo } from './lectura.ts';

const BALANCE = 'balance';

const cifra = (nombre: string, valor: string): Cifra => ({ nombre, valor, categoria: 'ilustracion' });
const siHay = (
  nombre: string,
  valor: Racional | null,
  escribir: (valor: Racional) => string,
): readonly Cifra[] => (valor === null ? [] : [cifra(nombre, escribir(valor))]);

/** Por cuántas sumas ha pasado va aquí y no en una cifra: si contara como cambio, la nota daría la causa de otra. */
const porDondeHaPasado = (estado: Estado, id: string): string => {
  const cuantas = sumasDe(estado, id);
  if (cuantas === 0) return 'Todavía no ha entrado en ninguna suma.';
  return `Ha pasado por ${cuantas === 1 ? 'una suma' : `${String(cuantas)} sumas`}, y en cada una se redondea lo que queda de él.`;
};

function numero(estado: Estado, { id, valor, sinRedondear }: Nodo): PiezaViva {
  const alEscribirlo =
    valor === sinRedondear
      ? 'Uno de los sumandos.'
      : `Uno de los sumandos. Al escribirlo con ${String(estado.cifras)} cifras ya ha perdido algo.`;
  return {
    id,
    padre: null,
    nombre: `El número ${id.replace('numero-', '')} de la lista`,
    valor: decimal(deClave(valor)),
    explicacion: `${alEscribirlo} ${porDondeHaPasado(estado, id)}`,
    cifras: valor === sinRedondear ? [] : [cifra('Escrito', decimal(deClave(sinRedondear)))],
    partes: [],
    relaciones: [],
  };
}

function suma(estado: Estado, { id, valor, sinRedondear, hijos }: Nodo): PiezaViva {
  const guardado = deClave(valor);
  const exacto = deClave(sinRedondear);
  return {
    id,
    padre: null,
    nombre: `La suma ${id.replace('suma-', '')}`,
    valor: decimal(guardado),
    explicacion:
      comparar(guardado, exacto) === 0
        ? 'Esta suma ha cabido entera. El error que lleve viene de los números que ha juntado.'
        : 'Esta suma no cabía y se ha redondeado. Lo perdido no vuelve, aunque después se siga sumando bien.',
    cifras: [
      cifra('Junta', (hijos ?? []).map((hijo) => decimal(valorDe(estado, hijo))).join(' y ')),
      cifra('Antes de redondear', decimal(exacto)),
      cifra('Error de este redondeo', decimal(absoluto(restar(guardado, exacto)))),
      cifra('Error que lleva acumulado', decimal(errorDe(estado, id))),
      ...siHay('Cota hasta aquí', cotaDe(estado, id), tope),
    ],
    termino: 'redondeo',
    partes: [],
    relaciones: [],
  };
}

function balance(estado: Estado): PiezaViva | null {
  const [raiz, ...sueltas] = estado.raices;
  if (raiz === undefined || sueltas.length > 0) return null;
  const error = errorDe(estado, raiz);
  return {
    id: BALANCE,
    padre: null,
    nombre: 'Lo calculado frente a lo exacto',
    valor: error.n === 0n ? 'sin error' : `un error de ${decimal(error)}`,
    explicacion:
      'La suma exacta no depende del orden. La cota, sí, porque lleva las sumas por las que pasa el número que está más hondo en el árbol.',
    cifras: [
      cifra('Suma exacta', decimal(sumaExactaDe(estado, raiz))),
      cifra('Sumas del más hondo', String(alturaDe(estado, raiz))),
      ...siHay('Cota', cotaDe(estado, raiz), tope),
      ...siHay('Condicionamiento', condicionamientoDe(estado, raiz), aproximado),
    ],
    termino: 'cota-de-error',
    partes: [],
    relaciones: [
      { tipo: 'describe', hacia: raiz, explicacion: 'Dice cuánto se ha equivocado el resultado final.' },
    ],
  };
}

export function examinar(estado: Estado, id: string): PiezaViva | null {
  if (id === BALANCE) return balance(estado);
  const nodo = nodoDe(estado, id);
  if (nodo === undefined) return null;
  return nodo.hijos === null ? numero(estado, nodo) : suma(estado, nodo);
}

/** Todos los números a la vez, los de la lista y los que han salido, y el balance cuando no queda nada por juntar. */
export const piezas = ({ nodos, raices }: Estado): readonly string[] => [
  ...nodos.map(({ id }) => id),
  ...(raices.length === 1 ? [BALANCE] : []),
];
