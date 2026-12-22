/** Qué es y cuánto vale cada número de la cuenta, y cada una de sus cifras. */
import type { Cifra } from '../../anatomia/anatomia.ts';
import type { PiezaViva, RelacionViva } from '../../laboratorios/nucleo/motor.ts';
import { absoluto, comparar, deClave, enSuperindice, restar } from '../../numeros/racional.ts';
import type { Racional } from '../../numeros/racional.ts';
import {
  DATOS,
  OPERACIONES,
  cifrasDe,
  datoDe,
  decimal,
  enLetras,
  enUlps,
  errorFinal,
  exactoDe,
  guardadoDe,
  lugaresIguales,
  porcentaje,
  sinRedondear,
} from './lectura.ts';
import type { Dato, Estado, Operacion } from './lectura.ts';

type SinId = Omit<PiezaViva, 'id'>;

const cifra = (nombre: string, valor: string): Cifra => ({ nombre, valor, categoria: 'ilustracion' });

function dato(estado: Estado, cual: Dato): SinId {
  const escrito = deClave(estado.escritos[cual]);
  const valor = datoDe(estado, cual);
  return {
    padre: null,
    nombre: `El número ${cual}`,
    valor: decimal(valor),
    explicacion: 'Uno de los tres datos. La cuenta da por bueno lo que ha guardado la máquina.',
    cifras: comparar(escrito, valor) === 0 ? [] : [cifra('Escrito', decimal(escrito))],
    partes: [],
    relaciones: [],
  };
}

const NOMBRES: Readonly<Record<Operacion, string>> = {
  cuadrado: 'El producto b · b',
  'cuatro-a': 'El producto 4 · a',
  producto: 'El producto 4a · c',
  resta: 'La resta',
};

const NECESITA: Readonly<Record<Operacion, readonly string[]>> = {
  cuadrado: ['dato-b'],
  'cuatro-a': ['dato-a'],
  producto: ['cuatro-a', 'dato-c'],
  resta: ['cuadrado', 'producto'],
};

const idDeCifra = (cual: Operacion, lugar: number): string =>
  `${cual}/lugar-${lugar < 0 ? `menos-${String(-lugar)}` : String(lugar)}`;

function operacion(estado: Estado, cual: Operacion): SinId | null {
  const guardado = guardadoDe(estado, cual);
  if (guardado === null) return null;
  const exacto = sinRedondear(estado, cual);
  const error = absoluto(restar(guardado, exacto));
  return {
    padre: null,
    nombre: NOMBRES[cual],
    valor: decimal(guardado),
    explicacion:
      cual === 'resta'
        ? 'Lo que queda al quitar las cifras iguales de los dos productos. Debajo estaban sus errores de redondeo.'
        : 'El resultado de la operación, con las cifras que caben. Lo que no cabía ya se ha perdido.',
    cifras: [
      cifra('Antes de redondear', decimal(exacto)),
      cifra('Error de este redondeo', decimal(error)),
      ...(exacto.n === 0n ? [] : [cifra('Error relativo', porcentaje(error, exacto))]),
    ],
    partes: cifrasDe(guardado, estado.cifras).map(({ lugar }) => idDeCifra(cual, lugar)),
    relaciones: NECESITA[cual].map((hacia) => ({
      tipo: 'necesita',
      hacia,
      explicacion: 'Es uno de los números con los que se calcula.',
    })),
  };
}

const LUGARES: Readonly<Record<string, string>> = {
  '3': 'Los millares',
  '2': 'Las centenas',
  '1': 'Las decenas',
  '0': 'Las unidades',
  '-1': 'Las décimas',
  '-2': 'Las centésimas',
  '-3': 'Las milésimas',
};

const nombreDelLugar = (lugar: number): string =>
  LUGARES[String(lugar)] ?? `La cifra de 10${enSuperindice(lugar)}`;

const LA_PAREJA: Readonly<Partial<Record<Operacion, Operacion>>> = {
  cuadrado: 'producto',
  producto: 'cuadrado',
};

/** El último lugar con información que tenían los números restados. Por debajo solo hay ceros puestos. */
function ultimoLugarRestado(estado: Estado): number {
  const lugares = (['cuadrado', 'producto'] as const).flatMap((cual) => {
    const guardado = guardadoDe(estado, cual);
    return guardado === null || guardado.n === 0n
      ? []
      : cifrasDe(guardado, estado.cifras).map(({ lugar }) => lugar);
  });
  return Math.min(...lugares);
}

function cifraDeUnNumero(estado: Estado, cual: Operacion, lugar: number): SinId | null {
  const guardado = guardadoDe(estado, cual);
  const suya =
    guardado === null ? undefined : cifrasDe(guardado, estado.cifras).find((una) => una.lugar === lugar);
  if (suya === undefined) return null;
  const pareja = LA_PAREJA[cual];
  const seAnula = pareja !== undefined && lugaresIguales(estado).includes(lugar);
  const deRelleno = cual === 'resta' && lugar < ultimoLugarRestado(estado);
  const relaciones: readonly RelacionViva[] = seAnula
    ? [
        {
          tipo: 'equivale',
          hacia: idDeCifra(pareja, lugar),
          explicacion: 'Es la misma cifra en el mismo sitio, y al restar se anulan.',
        },
      ]
    : [];
  return {
    padre: cual,
    nombre: nombreDelLugar(lugar),
    valor: suya.digito,
    explicacion: deRelleno
      ? `Nadie la ha calculado. Es un cero para completar las ${enLetras(estado.cifras)} cifras del formato.`
      : seAnula
        ? 'El otro producto lleva la misma cifra aquí. La resta se la va a llevar.'
        : 'Una de las cifras que guarda la máquina.',
    partes: [],
    relaciones,
  };
}

function comparacion(estado: Estado): SinId | null {
  const calculado = guardadoDe(estado, 'resta');
  if (!estado.comparada || calculado === null) return null;
  const exacto = exactoDe(estado);
  const error = errorFinal(estado);
  const ulps = (nombre: string, zona: Racional): readonly Cifra[] => {
    const cuantas = enUlps(error, zona, estado.cifras);
    return cuantas === null ? [] : [cifra(nombre, cuantas)];
  };
  const relativo = exacto.n === 0n ? null : porcentaje(error, exacto);
  return {
    padre: null,
    nombre: 'Lo calculado frente a lo exacto',
    valor:
      error.n === 0n
        ? 'sin error'
        : relativo === null
          ? `un error de ${decimal(error)}`
          : `un error del ${relativo}`,
    explicacion:
      'El error ya estaba en los productos. Lo que cambia con la resta es con qué se compara, porque el resultado es mucho más pequeño que ellos.',
    cifras: [
      cifra('Lo exacto', decimal(exacto)),
      cifra('Error', decimal(error)),
      ...(relativo === null ? [] : [cifra('Error relativo', relativo)]),
      ...ulps('Error en ulps de lo calculado', calculado),
      ...ulps('Error en ulps de lo exacto', exacto),
    ],
    termino: 'cancelacion-catastrofica',
    partes: [],
    relaciones: [
      { tipo: 'describe', hacia: 'resta', explicacion: 'Dice cuánto se ha alejado de lo que tocaba.' },
    ],
  };
}

const esOperacion = (texto: string): texto is Operacion => OPERACIONES.some((cual) => cual === texto);

function buscar(estado: Estado, id: string): SinId | null {
  if (id === 'comparacion') return comparacion(estado);
  const cual = DATOS.find((nombre) => id === `dato-${nombre}`);
  if (cual !== undefined) return dato(estado, cual);
  const [, nombre = '', lugar] = /^([a-z-]+)(?:\/lugar-(0|(?:menos-)?[1-9]\d*))?$/u.exec(id) ?? [];
  if (!esOperacion(nombre)) return null;
  return lugar === undefined
    ? operacion(estado, nombre)
    : cifraDeUnNumero(estado, nombre, Number(lugar.replace('menos-', '-')));
}

export function examinar(estado: Estado, id: string): PiezaViva | null {
  const pieza = buscar(estado, id);
  return pieza === null ? null : { id, ...pieza };
}

const DE_PRIMER_NIVEL = [...DATOS.map((cual) => `dato-${cual}`), ...OPERACIONES, 'comparacion'];

export const piezas = (estado: Estado): readonly string[] =>
  DE_PRIMER_NIVEL.filter((id) => buscar(estado, id) !== null);

/** Las de primer nivel y las cifras de cada una. */
export const todasLasPiezas = (estado: Estado): readonly string[] =>
  piezas(estado).flatMap((id) => [id, ...(buscar(estado, id)?.partes ?? [])]);
