/** Lo que se lee en cada parada. */
import type { Narracion } from '#dominio/laboratorios/nucleo/motor.ts';
import type { Argumento, Configuracion, Entrega, Fase, Suceso } from './estado.ts';
import { deducir, escribir, escribirRef, juntar, LO_QUE_SE_PASA, MOLDES } from './reglas.ts';
import type { Tipo } from './reglas.ts';
import { viajeDe } from './viaje.ts';

const codigo = (texto: string): string => `\`${texto}\``;

export const LO_QUE_SE_ENTREGA: Readonly<Record<Entrega, string>> = {
  nombre: 'maleta',
  forward: 'std::forward<T>(maleta)',
  move: 'std::move(maleta)',
};

/** Un tipo con sus dos referencias seguidas, antes de juntarlas: `Maleta& &&`. */
export const sinJuntar = (t: Tipo, molde: Tipo): string =>
  t.ref > 0 && molde.ref > 0 ? `${escribir(t)} ${escribirRef(molde)}` : escribir(juntar(t, molde));

const QUE_ES: Readonly<Record<Argumento, string>> = {
  azul: '`azul` es una variable, así que es un lvalue de tipo `Maleta`.',
  fija: '`fija` es una variable constante, así que es un lvalue de tipo `Maleta const`.',
  temporal: '`Maleta{}` crea una maleta que no tiene nombre. Es un rvalue.',
  movida: '`std::move(azul)` es un rvalue. La maleta es la misma, y quien llama da permiso para vaciarla.',
};

function alDeducir({ argumento, parametro }: Configuracion): string {
  const t = codigo(escribir(deducir(argumento, parametro)));
  const { esVariable, constante } = LO_QUE_SE_PASA[argumento];
  switch (parametro) {
    case 'T&&':
      return esVariable
        ? `Ha llegado un lvalue a un parámetro que es \`T&&\`, así que \`T\` es ${t}.`
        : `Ha llegado un rvalue, así que \`T\` es ${t}, sin ningún \`&\`.`;
    case 'T&':
      return constante
        ? `\`T\` es ${t}. El parámetro va a llevar a la misma maleta, y el \`const\` no se puede perder por el camino.`
        : `\`T\` es ${t}. El \`&\` lo pone el parámetro.`;
    case 'T const&':
      return `\`T\` es ${t}. El \`const\` y el \`&\` los pone el parámetro.`;
    case 'T':
      return `\`T\` es ${t}. El parámetro va a ser otra maleta, así que da igual cómo sea la que llega.`;
    case 'T const&&':
      return `\`T\` es ${t}. Con ese \`const\` el parámetro ya no es \`T&&\`, y una variable no deja su \`&\` en \`T\`.`;
  }
}

function alLigar({ argumento, parametro }: Configuracion): string {
  const { codigo: escrito, esVariable } = LO_QUE_SE_PASA[argumento];
  if (!viajeDe({ argumento, parametro, entrega: null }).entra) {
    return esVariable
      ? 'No compila. `Maleta const&&` no se liga a una variable.'
      : 'No compila. Una referencia sin `const` no se liga a un rvalue.';
  }
  if (parametro === 'T') {
    return {
      azul: 'El parámetro es una maleta nueva, copiada de `azul`.',
      fija: 'El parámetro es una maleta nueva, copiada de `fija`.',
      temporal: 'El temporal es ya el parámetro. No se copia ni se mueve nada.',
      movida: 'El parámetro es una maleta nueva, y se lleva lo que había en `azul`.',
    }[argumento];
  }
  return argumento === 'temporal'
    ? 'El parámetro se liga al temporal.'
    : `El parámetro se liga a \`${argumento === 'movida' ? 'azul' : escrito}\`.`;
}

function alEntregar({ argumento, parametro, entrega }: Configuracion): string {
  const { t, parametro: tipo, entregada } = viajeDe({ argumento, parametro, entrega });
  if (entregada === null) {
    return 'No compila. `std::forward<Maleta>` pide una maleta que se pueda cambiar, y el parámetro es constante.';
  }
  switch (entrega) {
    case 'forward':
      return `\`std::forward<T>\` convierte a \`T&&\`, que aquí es ${codigo(sinJuntar(t, MOLDES['T&&']))}.`;
    case 'move':
      return `\`std::move\` convierte a ${codigo(escribir(entregada.tipo))} sin mirar cómo llegó.`;
    case 'nombre':
    case null:
      return tipo.ref === 2
        ? '`maleta` tiene nombre, así que es un lvalue, aunque su tipo lleve `&&`.'
        : '`maleta` tiene nombre, así que es un lvalue.';
  }
}

export function contar(fase: Fase, configuracion: Configuracion): string {
  const { t, parametro: tipo, entregada, facturar } = viajeDe(configuracion);
  const molde = MOLDES[configuracion.parametro];
  switch (fase) {
    case 'mirar':
      return QUE_ES[configuracion.argumento];
    case 'deducir':
      return alDeducir(configuracion);
    case 'poner':
      return `Con esa \`T\`, el parámetro es ${codigo(sinJuntar(t, molde))}.`;
    case 'juntar':
      return `No hay referencias a referencias. De \`${escribirRef(t)}\` y \`${escribirRef(molde)}\` queda \`${escribirRef(tipo)}\`, y el parámetro es ${codigo(escribir(tipo))}.`;
    case 'ligar':
      return alLigar(configuracion);
    case 'entregar':
      return alEntregar(configuracion);
    case 'juntar-la-entrega':
      return 'De `&` y `&&` queda `&`. Se entrega un lvalue, como llegó.';
    case 'facturar':
      if (facturar === 'mueve') return '`facturar` recibe un rvalue y se lleva lo que hay dentro.';
      return entregada?.esVariable === false
        ? '`facturar` recibe un rvalue constante. No lo puede vaciar, así que hace una copia.'
        : '`facturar` recibe un lvalue y hace una copia.';
  }
}

export const describirFase = (fase: Fase, { argumento, entrega }: Configuracion): string =>
  ({
    mirar: `Se mira qué es \`${LO_QUE_SE_PASA[argumento].codigo}\``,
    deducir: 'Se deduce `T`',
    poner: 'Se pone `T` en el parámetro',
    juntar: 'Se juntan las dos referencias del parámetro',
    ligar: 'Se liga el parámetro',
    entregar: `Se entrega \`${LO_QUE_SE_ENTREGA[entrega ?? 'nombre']}\``,
    'juntar-la-entrega': 'Se juntan las dos referencias de `std::forward`',
    facturar: 'Se llama a `facturar`',
  })[fase];

const PIEZAS: Readonly<Record<Fase, readonly string[]>> = {
  mirar: ['argumento'],
  deducir: ['t', 'argumento'],
  poner: ['parametro', 't'],
  juntar: ['parametro'],
  ligar: ['parametro', 'maleta'],
  entregar: ['entrega', 't'],
  'juntar-la-entrega': ['entrega'],
  facturar: ['facturar', 'maleta', 'entrega'],
};

export function narrar(suceso: Suceso): Narracion {
  if (suceso.tipo === 'acabada')
    return { texto: 'El compilador ya no tiene nada más que hacer con esta maleta.' };
  const { fase, configuracion } = suceso;
  return { texto: contar(fase, configuracion), categoria: 'norma', piezas: [...PIEZAS[fase]] };
}
