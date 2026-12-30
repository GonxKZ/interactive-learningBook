/** Las piezas de la mesa: lo que usa la función, el tipo con el que se usa y una tira por lenguaje. */
import type { Cifra } from '../../../anatomia/anatomia.ts';
import type { IdPieza } from '../../../compartido/identificadores.ts';
import type { PiezaViva, RelacionViva } from '../../nucleo/motor.ts';
import { contar } from '../comun/frases.ts';
import { funcionDe, llamadaDe } from './codigo.ts';
import type { LineaDeCodigo } from './codigo.ts';
import { seHaParado } from './estado.ts';
import type { Estado, Franja } from './estado.ts';
import { citar, mensajeDe } from './mensajes.ts';
import {
  elTipo,
  LO_QUE_PIDE,
  losArgumentos,
  NOMBRES,
  quienEjecuta,
  restricciones,
  usadas,
} from './nombres.ts';
import { DE_CADA_TIPO, lineasQueSenala, REGLAS } from './reglas.ts';
import type { Momento, Queja } from './reglas.ts';
import { LENGUAJES, pedidas } from './tipos.ts';
import type { Lenguaje, Operacion, Peticion } from './tipos.ts';

const medida = (nombre: string, valor: string): Cifra => ({ nombre, valor, categoria: 'implementacion' });
const cuenta = (nombre: string, valor: string): Cifra => ({ nombre, valor, categoria: 'ilustracion' });

export const piezas = (): readonly IdPieza[] => ['funcion', 'tipo', 'franjas'];

const OPERACIONES: readonly Operacion[] = ['comparar', 'mostrar'];
const esOperacion = (texto: string): texto is Operacion => texto === 'comparar' || texto === 'mostrar';
const esLenguaje = (texto: string): texto is Lenguaje => LENGUAJES.some((uno) => uno === texto);

const examinarFuncion = ({ configuracion: { pide } }: Estado): PiezaViva => ({
  id: 'funcion',
  padre: null,
  nombre: 'La función `mayor`',
  valor: `Pide ${LO_QUE_PIDE[pide]}`,
  explicacion:
    'Recibe dos cosas del mismo tipo, `T`, y devuelve la mayor. Si empatan, muestra la primera y la devuelve.',
  partes: OPERACIONES.map((una): IdPieza => `funcion/${una}`),
  relaciones: [],
});

const LO_QUE_HACE: Readonly<Record<Operacion, { readonly nombre: string; readonly cuando: string }>> = {
  comparar: { nombre: 'Comparar los dos argumentos', cuando: 'Lo hace siempre, y a veces dos veces.' },
  mostrar: { nombre: 'Mostrar el primero', cuando: 'Solo lo hace si empatan.' },
};

function examinarUso({ configuracion: { pide } }: Estado, operacion: Operacion): PiezaViva {
  const { nombre, cuando } = LO_QUE_HACE[operacion];
  const pedida = pedidas(pide).includes(operacion);
  return {
    id: `funcion/${operacion}`,
    padre: 'funcion',
    nombre,
    valor: pedida ? 'Está pedido' : 'No está pedido',
    explicacion: `${cuando} ${pedida ? 'La función lo dice en su cabecera.' : 'La función lo usa y no lo dice en su cabecera.'}`,
    partes: [],
    relaciones: [
      { tipo: 'necesita', hacia: `tipo/${operacion}`, explicacion: 'Necesita que el tipo lo tenga.' },
    ],
  };
}

const examinarTipo = ({ configuracion }: Estado): PiezaViva => ({
  id: 'tipo',
  padre: null,
  nombre: 'El tipo con el que se usa',
  valor: elTipo(configuracion.tipo),
  explicacion: `La función se usa con ${losArgumentos(configuracion)}.`,
  partes: OPERACIONES.map((una): IdPieza => `tipo/${una}`),
  relaciones: [],
});

function examinarCapacidad({ configuracion: { tipo } }: Estado, operacion: Operacion): PiezaViva {
  const { tiene, declara } = DE_CADA_TIPO[tipo];
  const [valor, explicacion] = declara.includes(operacion)
    ? ['Lo tiene y lo declara', 'Sirve en todos los lenguajes.']
    : tiene.includes(operacion)
      ? [
          'Lo tiene sin declararlo',
          'El método está escrito, pero ningún `impl` ni `implements` dice que sea `Mostrable`.',
        ]
      : [
          'No lo tiene',
          'Quien lo necesite se quejará al compilar la función o al usarla. Python, solo si llega a esa línea.',
        ];
  return {
    id: `tipo/${operacion}`,
    padre: 'tipo',
    nombre: operacion === 'comparar' ? 'Saber compararse' : 'Saber mostrarse',
    valor,
    explicacion,
    partes: [],
    relaciones: [],
  };
}

const PARADO: Readonly<Record<Queja['momento'], string>> = {
  compilar: 'Se ha parado al compilarla',
  usar: 'Se ha parado al usarla',
  ejecutar: 'Se ha parado al ejecutarla',
};
const HECHO: Readonly<Record<Momento, string>> = {
  escribir: 'Escrita',
  compilar: 'Compilada sin quejas',
  usar: 'Usada sin quejas',
  ejecutar: 'Ha llegado al final',
};

const comoVa = (lenguaje: Lenguaje, franja: Franja): string => {
  const { momento, quejas } = franja;
  const ultima = quejas.at(-1);
  if (momento === null) return 'Sin escribir';
  if (ultima === undefined) return HECHO[momento];
  if (seHaParado(lenguaje, franja)) return PARADO[ultima.momento];
  return momento === 'ejecutar' ? 'Ha llegado al final, con quejas' : 'Se ha quejado, y sigue';
};

const OCUPA: Readonly<Record<Queja['momento'], string>> = {
  compilar: 'Lo que ocupa el error al compilarla',
  usar: 'Lo que ocupa el error al usarla',
  ejecutar: 'Lo que ocupa el error al ejecutarla',
};

const idDeQueja = (lenguaje: Lenguaje, { momento }: Queja): IdPieza =>
  `franjas/${lenguaje}/queja-al-${momento}`;

/** Lo que gana y lo que paga cada uno por quejarse cuando se queja. */
const TRATO: Readonly<Record<Lenguaje, string>> = {
  cpp: 'Gana que la función sirve para cualquier tipo que tenga lo que usa, sin declarar nada. Paga que nadie la comprueba hasta que se usa, y que el error señala dentro de una función que quizá no has escrito tú.',
  conceptos:
    'Gana que el error señala tu línea si el concepto pide todo lo que se usa. Paga que GCC no comprueba que lo pida.',
  rust: 'Gana que, si la función compila, sirve para cualquier tipo que cumpla lo pedido. Paga que hay que pedirlo todo, y que cada tipo tiene que decir con un `impl` que lo cumple.',
  java: 'Gana que, si la función compila, sirve para cualquier tipo que cumpla lo pedido. Paga que hay que pedirlo todo, y que el `implements` va escrito en la propia clase.',
  typescript:
    'Gana que se entera antes de que nadie la use y que al tipo le basta con tener los métodos. Paga que la comprobación se acaba al compilar: Node quita los tipos y ejecuta lo que queda, aunque `tsc` se haya quejado.',
  python:
    'Gana que no hay nada que pedir ni que declarar. Paga que solo se entera si la línea llega a ejecutarse.',
};

const hayLlamada = ({ momento }: Franja): boolean => momento === 'usar' || momento === 'ejecutar';

function examinarFranja({ configuracion, franjas }: Estado, lenguaje: Lenguaje): PiezaViva {
  const franja = franjas[lenguaje];
  const { momento, quejas, salida } = franja;
  const id: IdPieza = `franjas/${lenguaje}`;
  const pedido = pedidas(configuracion.pide);
  const sabePedir = NOMBRES[lenguaje].restriccion.mostrar !== '';
  return {
    id,
    padre: 'franjas',
    nombre: NOMBRES[lenguaje].lenguaje,
    valor: comoVa(lenguaje, franja),
    explicacion: TRATO[lenguaje],
    cifras: [
      cuenta('Lo que pide a `T`', sabePedir && pedido.length > 0 ? restricciones(lenguaje, pedido) : 'Nada'),
      ...(salida === null ? [] : [medida('Escribe', salida.join(' y '))]),
      ...quejas.map((queja) =>
        medida(
          OCUPA[queja.momento],
          contar(mensajeDe(lenguaje, configuracion, queja).largo, 'línea', 'líneas'),
        ),
      ),
    ],
    partes: [
      ...(momento === null
        ? []
        : funcionDe(lenguaje, configuracion.pide).map((_, cual): IdPieza => `${id}/linea-${cual + 1}`)),
      ...(hayLlamada(franja) ? [`${id}/llamada` as const] : []),
      ...quejas.map((queja) => idDeQueja(lenguaje, queja)),
    ],
    relaciones: [],
  };
}

const enCpp = (lenguaje: Lenguaje): boolean => lenguaje === 'cpp' || lenguaje === 'conceptos';

/** En los otros cuatro lenguajes, devolver algo no le pide nada a su tipo. */
const DEVOLVER =
  'Para devolver un `T` hay que poder moverlo o copiarlo. Eso no está pedido, y a ningún tipo de la mesa le falta.';

function explicarLinea(lenguaje: Lenguaje, pide: Peticion, { usa, texto }: LineaDeCodigo): string {
  const necesita = [
    ...(usa === null ? [] : [`Necesita que \`T\` tenga ${usadas(lenguaje, [usa])}.`]),
    ...(enCpp(lenguaje) && texto.includes('return') ? [DEVOLVER] : []),
  ];
  if (necesita.length > 0) return necesita.join(' ');
  // La restricción va en la misma línea que presenta a `T`. Dos de los seis no la escriben.
  const [primera] = pedidas(pide);
  const escrita = primera === undefined ? '' : NOMBRES[lenguaje].restriccion[primera].replaceAll('`', '');
  return escrita !== '' && texto.includes(escrita)
    ? `Aquí está escrito lo que se pide a \`T\`: ${restricciones(lenguaje, pedidas(pide))}.`
    : 'No necesita nada de `T`.';
}

function examinarLinea(
  { configuracion, franjas }: Estado,
  lenguaje: Lenguaje,
  cual: number,
): PiezaViva | null {
  const linea = funcionDe(lenguaje, configuracion.pide)[cual];
  if (linea === undefined || franjas[lenguaje].momento === null) return null;
  const { usa, texto } = linea;
  return {
    id: `franjas/${lenguaje}/linea-${cual + 1}`,
    padre: `franjas/${lenguaje}`,
    nombre: `${NOMBRES[lenguaje].lenguaje}, línea ${cual + 1}`,
    valor: `\`${texto.trim()}\``,
    explicacion: explicarLinea(lenguaje, configuracion.pide, linea),
    partes: [],
    relaciones:
      usa === null
        ? []
        : [{ tipo: 'necesita', hacia: `funcion/${usa}`, explicacion: 'Es lo que hace esta línea.' }],
  };
}

function examinarLlamada({ configuracion, franjas }: Estado, lenguaje: Lenguaje): PiezaViva | null {
  if (!hayLlamada(franjas[lenguaje])) return null;
  return {
    id: `franjas/${lenguaje}/llamada`,
    padre: `franjas/${lenguaje}`,
    nombre: `${NOMBRES[lenguaje].lenguaje}, la línea que la usa`,
    valor: `\`${llamadaDe(lenguaje, configuracion)}\``,
    explicacion: `Aquí se sabe por fin qué es \`T\`: ${elTipo(configuracion.tipo)}.`,
    partes: [],
    relaciones: [{ tipo: 'necesita', hacia: 'tipo', explicacion: 'La usa con este tipo.' }],
  };
}

/** Quien habla. GCC compila dos de las seis, y ahí se dice cuál. */
function quienSeQueja(lenguaje: Lenguaje, { momento }: Queja): string {
  const { compilador, lenguaje: nombre } = NOMBRES[lenguaje];
  if (momento === 'ejecutar') return quienEjecuta(lenguaje);
  return enCpp(lenguaje) ? nombre : compilador;
}

function examinarQueja(
  { configuracion, franjas }: Estado,
  lenguaje: Lenguaje,
  id: IdPieza,
): PiezaViva | null {
  const queja = franjas[lenguaje].quejas.find((una) => idDeQueja(lenguaje, una) === id);
  if (queja === undefined) return null;
  const mensaje = mensajeDe(lenguaje, configuracion, queja);
  const senaladas = lineasQueSenala(lenguaje, configuracion.pide, queja);
  const senala = (hacia: IdPieza): RelacionViva => ({
    tipo: 'apunta',
    hacia,
    explicacion: 'Señala esta línea.',
  });
  const senalado =
    queja.donde === 'llamada'
      ? 'Señala a quien usa la función, que es quien puede arreglarlo.'
      : 'Señala dentro de la función.';
  const sigue = REGLAS[lenguaje].seEjecutaIgual && queja.momento !== 'ejecutar';
  return {
    id,
    padre: `franjas/${lenguaje}`,
    nombre: `La queja de ${quienSeQueja(lenguaje, queja)}`,
    valor: citar(mensaje),
    explicacion: sigue ? `${senalado} El programa se puede ejecutar igual.` : senalado,
    cifras: [
      medida('Todo lo que escribe', contar(mensaje.largo, 'línea', 'líneas')),
      cuenta('Lo que falta', usadas(lenguaje, queja.falta)),
    ],
    partes: [],
    relaciones:
      queja.donde === 'llamada'
        ? [senala(`franjas/${lenguaje}/llamada`)]
        : senaladas.map((cual) => senala(`franjas/${lenguaje}/linea-${cual + 1}`)),
  };
}

function examinarFranjas({ franjas }: Estado): PiezaViva {
  const quejas = LENGUAJES.flatMap((lenguaje) => franjas[lenguaje].quejas).length;
  return {
    id: 'franjas',
    padre: null,
    nombre: 'Los seis lenguajes',
    valor: quejas === 0 ? 'Nadie se ha quejado' : contar(quejas, 'queja', 'quejas'),
    explicacion:
      'La misma función y el mismo uso. Cada tira pasa por los cuatro momentos y se corta donde se queja. La de TypeScript sigue: `tsc` avisa, y el programa se ejecuta igual.',
    partes: LENGUAJES.map((lenguaje): IdPieza => `franjas/${lenguaje}`),
    relaciones: [],
  };
}

function examinarDeFranja(estado: Estado, lenguaje: Lenguaje, parte: string): PiezaViva | null {
  if (parte === 'llamada') return examinarLlamada(estado, lenguaje);
  const [, numero] = /^linea-([1-9]\d*)$/u.exec(parte) ?? [];
  return numero === undefined
    ? examinarQueja(estado, lenguaje, `franjas/${lenguaje}/${parte}`)
    : examinarLinea(estado, lenguaje, Number(numero) - 1);
}

export function examinar(estado: Estado, id: IdPieza): PiezaViva | null {
  const [grupo, segundo, tercero, sobra] = id.split('/');
  if (sobra !== undefined) return null;
  if (grupo === 'franjas') {
    if (segundo === undefined) return examinarFranjas(estado);
    if (!esLenguaje(segundo)) return null;
    return tercero === undefined
      ? examinarFranja(estado, segundo)
      : examinarDeFranja(estado, segundo, tercero);
  }
  if (tercero !== undefined || (grupo !== 'funcion' && grupo !== 'tipo')) return null;
  if (segundo === undefined) return grupo === 'funcion' ? examinarFuncion(estado) : examinarTipo(estado);
  if (!esOperacion(segundo)) return null;
  return grupo === 'funcion' ? examinarUso(estado, segundo) : examinarCapacidad(estado, segundo);
}
