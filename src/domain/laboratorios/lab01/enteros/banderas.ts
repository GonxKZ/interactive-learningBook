/**
 * Lo que se lee en cada bandera de la mesa `enteros`.
 *
 * La misma bandera contesta a preguntas distintas según la instrucción: el desbordamiento de una suma dice
 * si cabe el resultado leído con signo, y el de un producto, si cabe en la mitad baja. Y hay instrucciones
 * que no la tocan. Por eso cada familia tiene su frase.
 */
import type { EstadoDeEnteros } from './estado.ts';
import {
  acarreoSinDefinir,
  cuentaEfectiva,
  esDesplazamiento,
  tocaLaBandera,
  type NombreDeBandera,
} from './maquina.ts';
import { instruccionDe } from './textos.ts';

export const BANDERAS: Readonly<
  Record<NombreDeBandera, { readonly nombre: string; readonly ingles: string }>
> = {
  cf: { nombre: 'Acarreo (CF)', ingles: 'carry flag' },
  of: { nombre: 'Desbordamiento (OF)', ingles: 'overflow flag' },
  sf: { nombre: 'Signo (SF)', ingles: 'sign flag' },
  zf: { nombre: 'Cero (ZF)', ingles: 'zero flag' },
};

type Frases = readonly [apagada: string, encendida: string];

const EN_LA_SUMA: Readonly<Record<'cf' | 'of', Frases>> = {
  cf: ['Leído sin signo, el resultado cabe.', 'Leído sin signo, el resultado no cabía.'],
  of: ['Leído con signo, el resultado cabe.', 'Leído con signo, el resultado no cabía.'],
};

const EN_EL_PRODUCTO: Frases = [
  'El producto cabe entero en la mitad baja. CF y OF se apagan las dos a la vez.',
  'El producto no cabe en la mitad baja. CF y OF se encienden las dos a la vez.',
];

const AL_MOVER_UNA: Frases = [
  'El bit más alto sigue siendo el mismo después de mover los bits una posición.',
  'El bit más alto ha cambiado al mover los bits una posición.',
];

const DEL_RESULTADO: Readonly<Record<'sf' | 'zf', Frases>> = {
  sf: [
    'El bit más alto del resultado es 0. Leído con signo, no es negativo.',
    'El bit más alto del resultado es 1. Leído con signo, es negativo.',
  ],
  zf: ['Algún bit del resultado es 1.', 'Todos los bits del resultado son 0.'],
};

/** Por qué una bandera que la instrucción sí toca se queda sin valor. */
function porQueNoSeSabe({ operacion, anchura, b }: EstadoDeEnteros, cual: NombreDeBandera): string {
  if (cual === 'of' && esDesplazamiento(operacion)) {
    return 'El manual de Intel solo define esta bandera cuando se mueve una posición. Con más, puede valer cualquier cosa.';
  }
  if (cual === 'cf' && acarreoSinDefinir(operacion, anchura, b)) {
    return 'El manual de Intel no define esta bandera si se mueven tantas posiciones como bits hay, o más. Puede valer cualquier cosa.';
  }
  return `Después de ${instruccionDe(operacion)}, el manual de Intel no promete nada sobre esta bandera. Puede valer cualquier cosa.`;
}

/** Qué pregunta contestan CF y OF después de esta instrucción. */
function acarreoODesbordamiento(operacion: EstadoDeEnteros['operacion'], cual: 'cf' | 'of'): Frases {
  if (operacion === 'mul' || operacion === 'imul') return EN_EL_PRODUCTO;
  if (operacion === 'and' || operacion === 'or' || operacion === 'xor') {
    const siempre = `${instruccionDe(operacion)} la apaga siempre.`;
    return [siempre, siempre];
  }
  if (!esDesplazamiento(operacion)) return EN_LA_SUMA[cual];
  const sale = 'Guarda el último bit que ha salido por el extremo.';
  return cual === 'cf' ? [sale, sale] : AL_MOVER_UNA;
}

export function explicarBandera(estado: EstadoDeEnteros, cual: NombreDeBandera): string {
  const { banderas, final, operacion, anchura, b } = estado;
  if (final === null) return 'Sigue como estaba antes de empezar. Se decide al terminar la cuenta.';
  if (final.excepcion) return 'La división ha fallado y las banderas no se han tocado.';
  const valor = banderas[cual];
  if (!tocaLaBandera(operacion, anchura, b, cual)) {
    const instruccion = instruccionDe(operacion);
    if (valor === 'indefinida') {
      return `No se sabe cuánto vale. Una cuenta anterior la dejó sin definir y ${instruccion} no la toca.`;
    }
    return esDesplazamiento(operacion) && cuentaEfectiva(anchura, b) === 0
      ? `Si no se mueve ningún bit, ${instruccion} no toca las banderas. Sigue como estaba.`
      : `${instruccion} no toca esta bandera. Sigue como estaba.`;
  }
  if (valor === 'indefinida') return porQueNoSeSabe(estado, cual);
  const frases =
    cual === 'sf' || cual === 'zf' ? DEL_RESULTADO[cual] : acarreoODesbordamiento(operacion, cual);
  return frases[valor];
}
