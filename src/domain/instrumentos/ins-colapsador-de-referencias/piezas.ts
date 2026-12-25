/** Lo que se puede señalar: la maleta, la llamada, `T`, el parámetro, lo que se entrega y lo que hace `facturar`. */
import type { IdPieza } from '#dominio/compartido/identificadores.ts';
import type { PiezaViva } from '#dominio/laboratorios/nucleo/motor.ts';
import type { Argumento, Entrega, Estado } from './estado.ts';
import { escribir, LO_QUE_SE_PASA, MOLDES } from './reglas.ts';
import { LO_QUE_SE_ENTREGA, sinJuntar } from './textos.ts';
import { hecha, noCompila, vacia, viajeDe } from './viaje.ts';

const NORMA = '07-spec-2023-wg21-cpp23-n4950';

export const primerNivel = ({ entrega }: Pick<Estado, 'entrega'>): readonly IdPieza[] => [
  'maleta',
  'argumento',
  't',
  'parametro',
  ...(entrega === null ? [] : ['entrega', 'facturar']),
];

const DE_QUIEN: Readonly<Record<Argumento, string>> = {
  azul: 'La maleta `azul`',
  fija: 'La maleta `fija`',
  temporal: 'La maleta sin nombre',
  movida: 'La maleta `azul`',
};

const maleta = (estado: Estado): PiezaViva => ({
  id: 'maleta',
  padre: null,
  nombre: DE_QUIEN[estado.argumento],
  valor: vacia(estado) ? 'vacía' : 'llena',
  explicacion:
    estado.argumento === 'temporal'
      ? 'Se tira al acabar la línea, así que a nadie le importa que se quede vacía.'
      : 'Sigue ahí cuando `mostrador` acaba. Si alguien la ha vaciado, quien llama se la encuentra vacía.',
  partes: [],
  relaciones: [],
});

function argumento(estado: Estado): PiezaViva {
  const { codigo, esVariable, constante } = LO_QUE_SE_PASA[estado.argumento];
  const mirado = hecha(estado, 'mirar');
  return {
    id: 'argumento',
    padre: null,
    nombre: 'Lo que se pasa',
    categoria: 'norma',
    valor: mirado ? `\`${codigo}\`, un ${esVariable ? 'lvalue' : 'rvalue'}` : `\`${codigo}\``,
    explicacion: 'Lo que está escrito entre los paréntesis de `mostrador`.',
    ...(mirado
      ? { cifras: [{ nombre: 'Tipo', valor: constante ? '`Maleta const`' : '`Maleta`', categoria: 'norma' }] }
      : {}),
    termino: 'categoria-de-valor',
    partes: [],
    relaciones: [{ tipo: 'alimenta', hacia: 't', explicacion: 'De él se deduce `T`.' }],
  };
}

const t = (estado: Estado): PiezaViva => ({
  id: 't',
  padre: null,
  nombre: 'Lo que vale `T`',
  categoria: 'norma',
  valor: hecha(estado, 'deducir') ? `\`${escribir(viajeDe(estado).t)}\`` : 'sin deducir',
  explicacion:
    estado.parametro === 'T&&'
      ? 'Si llega una variable, `T` lleva un `&`. Es la única manera de saber después cómo había llegado.'
      : 'El tipo que hay que poner en el parámetro para que encaje con lo que se pasa.',
  termino: 'referencia-de-reenvio',
  cita: { recurso: NORMA, lugar: '§13.10.3.2, párrs. 2 y 3' },
  partes: [],
  relaciones: [
    { tipo: 'alimenta', hacia: 'parametro', explicacion: 'Se pone donde el parámetro dice `T`.' },
    ...(estado.entrega === 'forward'
      ? [
          {
            tipo: 'alimenta',
            hacia: 'entrega',
            explicacion: '`std::forward` la necesita para saber cómo llegó.',
          } as const,
        ]
      : []),
  ],
});

function loQuePoneElParametro(estado: Estado): string {
  const { t: suya, parametro, seJuntan } = viajeDe(estado);
  if (!hecha(estado, 'poner')) return estado.parametro;
  return seJuntan && !hecha(estado, 'juntar')
    ? sinJuntar(suya, MOLDES[estado.parametro])
    : escribir(parametro);
}

const parametro = (estado: Estado): PiezaViva => ({
  id: 'parametro',
  padre: null,
  nombre: 'El parámetro',
  categoria: 'norma',
  valor: `\`${loQuePoneElParametro(estado)}\`${
    noCompila(estado) === 'ligar' ? ', y no se liga' : hecha(estado, 'ligar') ? ', ligado' : ''
  }`,
  explicacion:
    estado.parametro === 'T'
      ? 'No es una referencia, así que es otra maleta, que hay que hacer.'
      : 'Es una referencia. No hay otra maleta, sino otro nombre para la que se ha pasado.',
  termino: 'colapso-de-referencias',
  cita: { recurso: NORMA, lugar: '§9.3.4.3, párr. 6' },
  partes: [],
  relaciones: [{ tipo: 'referencia', hacia: 'maleta', explicacion: 'Es la maleta a la que lleva.' }],
});

const POR_QUE: Readonly<Record<Entrega, string>> = {
  nombre: 'Una variable es siempre un lvalue. Para entregarla de otra manera hay que decirlo.',
  forward: 'Convierte a `T&&`. Si `T` traía un `&`, vuelve a salir un lvalue, y si no, un rvalue.',
  move: 'Da siempre permiso para vaciarla, sin preguntar si quien llamó lo había dado.',
};

function entrega(estado: Estado): PiezaViva | null {
  if (estado.entrega === null) return null;
  const { t: suya, entregada } = viajeDe(estado);
  const aMedias = estado.entrega === 'forward' && suya.ref > 0 && !hecha(estado, 'juntar-la-entrega');
  const tipo = (): string => {
    if (entregada === null) return 'no compila';
    if (aMedias) return `\`${sinJuntar(suya, MOLDES['T&&'])}\``;
    return entregada.esVariable ? 'un lvalue' : `un rvalue, \`${escribir(entregada.tipo)}\``;
  };
  return {
    id: 'entrega',
    padre: null,
    nombre: 'Lo que se entrega',
    categoria: 'norma',
    valor: `\`${LO_QUE_SE_ENTREGA[estado.entrega]}\`${hecha(estado, 'entregar') ? `, ${tipo()}` : ''}`,
    explicacion: POR_QUE[estado.entrega],
    termino: 'reenvio-perfecto',
    partes: [],
    relaciones: [
      { tipo: 'controla', hacia: 'facturar', explicacion: 'Según lo que sea, `facturar` copia o mueve.' },
    ],
  };
}

const facturar = (estado: Estado): PiezaViva => ({
  id: 'facturar',
  padre: null,
  nombre: 'La maleta de `facturar`',
  valor: hecha(estado, 'facturar')
    ? viajeDe(estado).facturar === 'mueve'
      ? 'llena, con lo que había en la otra'
      : 'llena, con una copia'
    : 'todavía nada',
  explicacion:
    'Su parámetro es una `Maleta`, así que hay que hacer una. La copia o la mueve según lo que reciba.',
  partes: [],
  relaciones: [],
});

export function examinar(estado: Estado, id: IdPieza): PiezaViva | null {
  switch (id) {
    case 'maleta':
      return maleta(estado);
    case 'argumento':
      return argumento(estado);
    case 't':
      return t(estado);
    case 'parametro':
      return parametro(estado);
    case 'entrega':
      return entrega(estado);
    case 'facturar':
      return estado.entrega === null ? null : facturar(estado);
    default:
      return null;
  }
}
