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
  padreDe,
  sumaExactaDe,
  sumasDe,
  tope,
} from './lectura.ts';
import type { Estado, Nodo } from './lectura.ts';

const BALANCE = 'balance';

const cifra = (nombre: string, valor: string): Cifra => ({ nombre, valor, categoria: 'ilustracion' });
const siHay = (
  nombre: string,
  valor: Racional | null,
  escribir: (valor: Racional) => string,
): readonly Cifra[] => (valor === null ? [] : [cifra(nombre, escribir(valor))]);

function numero(estado: Estado, { id, valor, sinRedondear }: Nodo): PiezaViva {
  return {
    id,
    padre: padreDe(estado, id)?.id ?? null,
    nombre: `El número ${id.replace('numero-', '')} de la lista`,
    valor: decimal(deClave(valor)),
    explicacion:
      'Uno de los sumandos. Por cada suma en la que participa, lo que queda de él se redondea una vez más.',
    cifras: [
      ...(valor === sinRedondear ? [] : [cifra('Escrito', decimal(deClave(sinRedondear)))]),
      cifra('Sumas por las que ha pasado', String(sumasDe(estado, id))),
    ],
    partes: [],
    relaciones: [],
  };
}

function suma(estado: Estado, { id, valor, sinRedondear, hijos }: Nodo): PiezaViva {
  const guardado = deClave(valor);
  const exacto = deClave(sinRedondear);
  return {
    id,
    padre: padreDe(estado, id)?.id ?? null,
    nombre: `La suma ${id.replace('suma-', '')}`,
    valor: decimal(guardado),
    explicacion:
      comparar(guardado, exacto) === 0
        ? 'Esta suma ha cabido entera. El error que lleve viene de los números que ha juntado.'
        : 'Esta suma no cabía y se ha redondeado. Lo perdido no vuelve, aunque después se siga sumando bien.',
    cifras: [
      cifra('Antes de redondear', decimal(exacto)),
      cifra('Error de este redondeo', decimal(absoluto(restar(guardado, exacto)))),
      cifra('Error que lleva acumulado', decimal(errorDe(estado, id))),
      ...siHay('Cota hasta aquí', cotaDe(estado, id), tope),
    ],
    termino: 'redondeo',
    partes: hijos ?? [],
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

export const piezas = (estado: Estado): readonly string[] =>
  estado.raices.length === 1 ? [...estado.raices, BALANCE] : estado.raices;
