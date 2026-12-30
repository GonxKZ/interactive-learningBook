/**
 * La misma cuenta con objetos, en un array y como órdenes. El lector la calcula paso a paso, cambia de manera y mira qué hay
 * que recordar en cada una mientras tanto. Después mete una cuenta donde había un número y ve qué se mueve.
 */
import { registrar } from '#dominio/laboratorios/nucleo/motor.ts';
import type { Escenario, Mesa, Motor, PiezaViva, Transicion } from '#dominio/laboratorios/nucleo/motor.ts';
import {
  arbolDe,
  BYTES,
  comoMucho,
  diceEl,
  EL_QUE_CAMBIA,
  elQueLoTenia,
  enCifras,
  escrita,
  ladosDe,
  loQueCuestaCambiar,
  loQueLePasa,
  MANERAS,
  MEDIDAS,
  momentoDe,
  ocupa,
  pasosDe,
  POR,
  valoresDe,
} from './cuentas.ts';
import type { Arbol, Cual, Cuenta, Manera, Momento, Paso } from './cuentas.ts';

export interface Configuracion extends Cuenta {
  readonly manera: Manera;
  /** En el primer paso se pone una cuenta donde había un número. */
  readonly porCambiar: boolean;
}
export interface Estado extends Configuracion {
  /** Los pasos que se han dado de la cuenta. */
  readonly dados: number;
}

export type Accion =
  | { readonly tipo: 'sigue' }
  | { readonly tipo: 'manera'; readonly manera: Manera }
  | { readonly tipo: 'cuenta'; readonly cual: Cual }
  /** Pone una multiplicación donde estaba el segundo número, o la quita. */
  | { readonly tipo: 'cambia' };

export type Suceso =
  /** El estado que queda después del paso. */
  | { readonly tipo: 'paso'; readonly queda: Estado }
  | { readonly tipo: 'manera'; readonly manera: Manera }
  | { readonly tipo: 'cuenta'; readonly cual: Cual }
  | { readonly tipo: 'cambia'; readonly queda: Estado }
  | { readonly tipo: 'acabada' };

/* — Lo que se sabe de un estado —————————————————————————————————————————————————— */

const pasosQueHay = (estado: Estado): readonly Paso[] => pasosDe(estado.manera, arbolDe(estado));
export const haAcabado = (estado: Estado): boolean => estado.dados === pasosQueHay(estado).length;
/** El paso que se acaba de dar, y el que toca. */
export const elUltimo = (estado: Estado): Paso | null => pasosQueHay(estado)[estado.dados - 1] ?? null;
export const elQueToca = (estado: Estado): Paso | null => pasosQueHay(estado)[estado.dados] ?? null;
export const ahora = (estado: Estado): Momento => momentoDe(estado.manera, arbolDe(estado), estado.dados);

const enCodigo = (que: string): string => `\`${que}\``;
const rotulo = (arbol: Arbol, sitio: number): string => {
  const nodo = arbol[sitio];
  return nodo === undefined ? '' : diceEl(nodo);
};
const segun = (cuantos: number, uno: string, varios: string): string =>
  `${cuantos} ${cuantos === 1 ? uno : varios}`;

const COSAS: Readonly<Record<Manera, readonly [una: string, varias: string]>> = {
  objetos: ['llamada esperando', 'llamadas esperando'],
  array: ['resultado', 'resultados'],
  ordenes: ['valor en la pila', 'valores en la pila'],
};
/** «2 llamadas esperando», «3 valores en la pila». */
export const loQueRecuerda = (estado: Estado): string =>
  segun(ahora(estado).pendientes.length, ...COSAS[estado.manera]);
export const loMas = (estado: Estado): number => comoMucho(estado.manera, arbolDe(estado), estado.dados);

/* — Lo que se cuenta ————————————————————————————————————————————————————————— */

function narrarPaso(estado: Estado): string {
  const paso = elUltimo(estado);
  const arbol = arbolDe(estado);
  if (paso === null) return 'La cuenta está por empezar.';
  const { sitio, que } = paso;
  const valores = valoresDe(arbol);
  const vale = (cual: number): string => enCifras(valores[cual] ?? NaN);
  const lados = ladosDe(arbol, sitio);
  const dice = enCodigo(rotulo(arbol, sitio));
  const final = haAcabado(estado) ? ` La cuenta vale ${vale(arbol.length - 1)}.` : '';
  if (que === 'llama') return `Se llama al ${dice}. Él llama al de su izquierda y se queda esperando.`;
  if (estado.manera === 'objetos')
    return lados === null
      ? `El ${dice} devuelve su valor a quien lo ha llamado.`
      : `El ${dice} ya tiene los dos lados, ${vale(lados[0])} y ${vale(lados[1])}. Devuelve ${vale(sitio)}.${final}`;
  if (estado.manera === 'array')
    return lados === null
      ? `En el sitio ${sitio} hay un número. Se apunta ${vale(sitio)} en el otro array.`
      : `El ${dice} lee lo apuntado en el sitio ${lados[0]} y en el de justo antes, ${vale(lados[0])} y ${vale(lados[1])}. Apunta ${vale(sitio)}.${final}`;
  return lados === null
    ? `Una \`n\`. Detrás vienen los 8 bytes de un ${vale(sitio)}, y va a la pila.`
    : `La orden ${dice} quita los dos de arriba, ${vale(lados[0])} y ${vale(lados[1])}, y deja ${vale(sitio)}.${final}`;
}

function narrarCambio(estado: Estado): string {
  if (!estado.cambiada) return 'La cuenta vuelve a ser la de antes.';
  const { nodos, sitios, bytes } = loQueCuestaCambiar(estado.cual);
  const nueva = `Ahora es ${enCodigo(escrita(arbolDe(estado)))}.`;
  return {
    objetos: `${nueva} Se crean dos nodos donde haya sitio y se cambia una dirección, la que guardaba el signo de encima.`,
    array: `${nueva} Los ${nodos} nodos de detrás se corren dos sitios, y en ${sitios} hay que corregir dónde está su izquierda.`,
    ordenes: `${nueva} Los ${bytes} bytes de detrás se corren. No hay nada que corregir, porque ninguna orden dice dónde está otra.`,
  }[estado.manera];
}

/* — Lo que puede pasar —————————————————————————————————————————————————————— */

function reducir(estado: Estado, accion: Accion): Transicion<Estado, Suceso> {
  switch (accion.tipo) {
    case 'sigue': {
      if (estado.porCambiar) return reducir({ ...estado, porCambiar: false }, { tipo: 'cambia' });
      if (haAcabado(estado)) return { estado, sucesos: [{ tipo: 'acabada' }] };
      const queda = { ...estado, dados: estado.dados + 1 };
      return { estado: queda, sucesos: [{ tipo: 'paso', queda }] };
    }
    case 'manera':
      return {
        estado: { ...estado, manera: accion.manera, dados: 0 },
        sucesos: [{ tipo: 'manera', manera: accion.manera }],
      };
    case 'cuenta':
      return {
        estado: { ...estado, cual: accion.cual, cambiada: false, porCambiar: false, dados: 0 },
        sucesos: [{ tipo: 'cuenta', cual: accion.cual }],
      };
    case 'cambia': {
      const queda = { ...estado, cambiada: !estado.cambiada, porCambiar: false, dados: 0 };
      return { estado: queda, sucesos: [{ tipo: 'cambia', queda }] };
    }
  }
}

/* — Las piezas ——————————————————————————————————————————————————————————————— */

const conComa = (n: number): string => String(n).replace('.', ',');

/** Cómo va un nodo: por llegar, esperando o con su valor. */
function comoVa(estado: Estado, sitio: number): string {
  const arbol = arbolDe(estado);
  const { hechos, pendientes } = ahora(estado);
  if (hechos.includes(sitio)) return `da ${enCifras(valoresDe(arbol)[sitio] ?? NaN)}`;
  if (!pendientes.includes(sitio)) return 'por llegar';
  const [izquierda] = ladosDe(arbol, sitio) ?? [];
  return izquierda !== undefined && hechos.includes(izquierda)
    ? 'esperando a su derecha'
    : 'esperando a su izquierda';
}

const QUE_ES: Readonly<Record<Manera, Readonly<Record<'numero' | 'signo', string>>>> = {
  objetos: {
    numero: 'Un objeto con la dirección de su tabla y su valor.',
    signo: 'Un objeto con la dirección de su tabla, su signo y las direcciones de sus dos lados.',
  },
  array: {
    numero: 'Un nodo del array. El sitio de la izquierda no lo usa.',
    signo: 'Un nodo del array. Guarda el sitio de su izquierda. Su derecha es siempre el de justo antes.',
  },
  ordenes: {
    numero: 'Una `n` y, detrás, los 8 bytes del número.',
    signo: 'Un byte. No dice dónde están sus dos lados, porque son los dos de arriba de la pila.',
  },
};

function examinarNodo(estado: Estado, sitio: number): PiezaViva | null {
  const { manera } = estado;
  const arbol = arbolDe(estado);
  const nodo = arbol[sitio];
  if (nodo === undefined) return null;
  const lados = ladosDe(arbol, sitio);
  const bytes = BYTES[manera][nodo.clase];
  const pasa = loQueLePasa(manera, estado, sitio);
  const cambio =
    pasa === 'nuevo'
      ? ' Es nuevo.'
      : pasa === 'corrido'
        ? ' Se ha corrido dos sitios.'
        : manera === 'objetos' && estado.cambiada && sitio === elQueLoTenia(estado)
          ? ' Una de sus dos direcciones es otra.'
          : '';
  return {
    id: `nodo-${sitio}`,
    padre: 'cuenta',
    nombre: `El \`${diceEl(nodo)}\`${manera === 'array' ? ` del sitio ${sitio}` : ''}`,
    valor: comoVa(estado, sitio),
    explicacion: `${QUE_ES[manera][nodo.clase]} ${segun(bytes, 'byte', 'bytes')} en total.${cambio}`,
    partes: [],
    relaciones:
      lados === null || manera === 'ordenes'
        ? []
        : manera === 'array'
          ? [
              {
                tipo: 'necesita',
                hacia: `nodo-${lados[0]}`,
                explicacion: `Guarda que su izquierda está en el sitio ${lados[0]}.`,
              },
            ]
          : [
              {
                tipo: 'necesita',
                hacia: `nodo-${lados[0]}`,
                explicacion: 'Tiene la dirección de su izquierda.',
              },
              { tipo: 'necesita', hacia: `nodo-${lados[1]}`, explicacion: 'Y la de su derecha.' },
            ],
  };
}

function examinarManera(estado: Estado, manera: Manera): PiezaViva {
  const { bytes, peticiones } = ocupa(manera, arbolDe(estado));
  const { instrucciones, saltos, lineas } = MEDIDAS[manera];
  const como = {
    objetos: `Cada nodo se pide por su cuenta, y son ${peticiones} peticiones.`,
    array: 'Los nodos van seguidos y se piden de una vez. Los resultados van aparte, 8 bytes por nodo.',
    ordenes: 'Una lista de bytes. Un número son 9, y un signo, uno.',
  }[manera];
  return {
    id: `manera/${manera}`,
    padre: 'maneras',
    nombre: { objetos: 'Con objetos', array: 'En un array', ordenes: 'Como órdenes' }[manera],
    valor: `${bytes} bytes`,
    explicacion: `${como} Con medio millón de hojas, el capítulo midió ${conComa(instrucciones)} instrucciones y ${conComa(lineas)} líneas de caché por nodo, ${saltos === 0 ? 'sin' : 'con'} saltos leídos de la memoria.`,
    partes: [],
    relaciones: [],
  };
}

const LO_QUE_ESPERA: Readonly<Record<Manera, readonly [nombre: string, explicacion: string]>> = {
  objetos: [
    'Las llamadas que esperan',
    'Un signo no puede acabar hasta que vuelvan las llamadas a sus dos lados. Si hay medio millón de signos uno dentro de otro, no caben y el programa se cae.',
  ],
  array: [
    'El otro array',
    'Un sitio para cada resultado, con el mismo número que su nodo. No se suelta ninguno hasta el final.',
  ],
  ordenes: [
    'La pila',
    'Los valores que nadie ha usado todavía. Un signo quita los dos de arriba y deja uno, y solo se hace alta si la cuenta se inclina a la derecha.',
  ],
};

function examinar(estado: Estado, id: string): PiezaViva | null {
  const arbol = arbolDe(estado);
  const suelta = { id, padre: null, relaciones: [] };
  switch (id) {
    case 'maneras':
      return {
        ...suelta,
        nombre: 'Lo que ocupa',
        valor: `${ocupa(estado.manera, arbol).bytes} bytes`,
        explicacion: 'Las tres guardan la misma cuenta y dan lo mismo.',
        partes: MANERAS.map((manera) => `manera/${manera}`),
      };
    case 'cuenta':
      return {
        ...suelta,
        nombre: 'La cuenta',
        valor: `${ahora(estado).hechos.length} de ${arbol.length} nodos calculados`,
        explicacion: `Es ${enCodigo(escrita(arbol))}.`,
        partes: arbol.map((_, sitio) => `nodo-${sitio}`),
      };
    case 'espera': {
      const [nombre, explicacion] = LO_QUE_ESPERA[estado.manera];
      return { ...suelta, nombre, valor: loQueRecuerda(estado), explicacion, partes: [] };
    }
    case 'resultado':
      return {
        ...suelta,
        nombre: 'Lo que vale',
        valor: haAcabado(estado) ? enCifras(valoresDe(arbol).at(-1) ?? NaN) : 'todavía no se sabe',
        explicacion: 'Sale igual de las tres maneras. Los signos se calculan en el mismo orden en todas.',
        partes: [],
      };
    default:
      break;
  }
  const nodo = /^nodo-(\d+)$/u.exec(id)?.[1];
  if (nodo !== undefined) return examinarNodo(estado, Number(nodo));
  const manera = MANERAS.find((una) => `manera/${una}` === id);
  return manera === undefined ? null : examinarManera(estado, manera);
}

/* — El motor ————————————————————————————————————————————————————————————————— */

export const CON_LA_MANERA: Readonly<Record<Manera, string>> = {
  objetos: 'con objetos',
  array: 'en un array',
  ordenes: 'como órdenes',
};

const motor: Motor<Configuracion, Estado, Accion, Suceso> = {
  id: 'ins-evaluador-de-l',
  iniciar: (configuracion) => ({ ...configuracion, dados: 0 }),
  reducir,
  siguiente: (estado) => (haAcabado(estado) && !estado.porCambiar ? null : { tipo: 'sigue' }),
  describir: (accion, estado) => {
    switch (accion.tipo) {
      case 'sigue': {
        if (estado.porCambiar) return motor.describir({ tipo: 'cambia' }, estado);
        const paso = elQueToca(estado);
        if (paso === null) return 'La cuenta ya está';
        const dice = enCodigo(rotulo(arbolDe(estado), paso.sitio));
        if (paso.que === 'llama') return `Llama al ${dice}`;
        return {
          objetos: `El ${dice} devuelve lo suyo`,
          array: `Calcula el sitio ${paso.sitio}`,
          ordenes: `Ejecuta la orden del ${dice}`,
        }[estado.manera];
      }
      case 'manera':
        return `Guárdala ${CON_LA_MANERA[accion.manera]}`;
      case 'cuenta':
        return `Calcula ${enCodigo(escrita(arbolDe({ cual: accion.cual, cambiada: false })))}`;
      case 'cambia': {
        const dice = rotulo(arbolDe(estado), EL_QUE_CAMBIA);
        return estado.cambiada
          ? `Deja otra vez un ${dice}`
          : `Pon ${enCodigo(`${dice} * ${POR}`)} donde está el ${dice}`;
      }
    }
  },
  narrar: (suceso) => {
    switch (suceso.tipo) {
      case 'paso':
        return { texto: narrarPaso(suceso.queda), categoria: 'ilustracion' };
      case 'manera':
        return { texto: `La misma cuenta, ${CON_LA_MANERA[suceso.manera]}. Se empieza otra vez.` };
      case 'cuenta':
        return {
          texto: `Otra cuenta, ${enCodigo(escrita(arbolDe({ cual: suceso.cual, cambiada: false })))}.`,
        };
      case 'cambia':
        return { texto: narrarCambio(suceso.queda) };
      case 'acabada':
        return { texto: 'La cuenta ya está entera.' };
    }
  },
  piezas: () => ['maneras', 'cuenta', 'espera', 'resultado'],
  examinar,
  invariantes: [
    {
      nombre: 'un signo no se calcula antes que sus dos lados',
      seCumple: (estado) => {
        const { hechos } = ahora(estado);
        return hechos.every((sitio, i) =>
          (ladosDe(arbolDe(estado), sitio) ?? []).every((lado) => hechos.slice(0, i).includes(lado)),
        );
      },
    },
    {
      nombre: 'en la pila hay un valor por cada parte de la cuenta que ya está hecha',
      seCumple: (estado) => {
        const { hechos, pendientes } = ahora(estado);
        const usados = hechos.flatMap((sitio) => ladosDe(arbolDe(estado), sitio) ?? []);
        return estado.manera !== 'ordenes' || pendientes.length === hechos.length - usados.length;
      },
    },
    {
      nombre: 'los pasos no se pasan del final',
      seCumple: (estado) => estado.dados <= pasosQueHay(estado).length,
    },
  ],
};

/* — Las escenas ——————————————————————————————————————————————————————————————— */

const loMasDe = (opciones: readonly number[], estado: Estado): number => opciones.indexOf(loMas(estado));

const escenarios: readonly [
  Escenario<Configuracion, Estado, Accion>,
  ...Escenario<Configuracion, Estado, Accion>[],
] = [
  {
    id: 'con-objetos',
    titulo: 'Con objetos, de llamada en llamada',
    invitacion:
      'Calcula la cuenta paso a paso. Después guárdala en un array y como órdenes, y mira qué deja de hacer falta.',
    configuracion: { manera: 'objetos', cual: 'repartida', cambiada: false, porCambiar: false },
    horizonte: 10,
    fotogramas: [3, 7, 10],
    prediccion: {
      pregunta: '¿Cuántas llamadas llegan a estar esperando a la vez?',
      opciones: ['Una', 'Dos', 'Tres', 'Siete'],
      segun: 'esta-historia',
      correcta: ([{ estado }]) => loMasDe([1, 2, 3, 7], estado),
      explicacion: ([{ estado }]) =>
        `Son ${loMas(estado)}, la del \`*\` y la de uno de los dos signos de dentro. Cada una espera a la de debajo.`,
    },
  },
  {
    id: 'una-dentro-de-otra',
    titulo: 'Cada suma, dentro de la siguiente',
    invitacion:
      'Es la suma larga del capítulo, con tres signos. Cuenta las llamadas que esperan y mira después cuántos valores hay en la pila.',
    configuracion: { manera: 'objetos', cual: 'a-la-izquierda', cambiada: false, porCambiar: false },
    horizonte: 10,
    fotogramas: [4, 10],
    prediccion: {
      pregunta: '¿Cuántos signos están esperando cuando se lee el primer uno?',
      opciones: ['Uno', 'Dos', 'Los tres'],
      segun: 'esta-historia',
      correcta: ([{ estado }]) => loMasDe([1, 2, 3], estado),
      explicacion: ([{ estado }]) =>
        `Los ${loMas(estado)}. Con medio millón de signos serían medio millón de llamadas, y en el capítulo el programa se cae.`,
    },
  },
  {
    id: 'con-una-pila',
    titulo: 'Solo una pila',
    invitacion:
      'Aquí nada dice dónde está nada. Prueba con las tres cuentas y mira cuál hace crecer más la pila.',
    configuracion: { manera: 'ordenes', cual: 'a-la-derecha', cambiada: false, porCambiar: false },
    horizonte: 7,
    fotogramas: [2, 4, 7],
    prediccion: {
      pregunta: '¿Cuántos valores llega a haber en la pila?',
      opciones: ['Dos', 'Tres', 'Cuatro', 'Siete'],
      segun: 'esta-historia',
      correcta: ([{ estado }]) => loMasDe([2, 3, 4, 7], estado),
      explicacion: ([{ estado }]) =>
        `Llega a ${loMas(estado)}, porque van delante todos los números. Con \`1 + 1 + 1 + 1\` se queda en 2, porque cada signo llega enseguida.`,
    },
  },
  {
    id: 'cambiar-el-array',
    titulo: 'Dos nodos más en medio del array',
    invitacion:
      'Donde hay un 2 se va a poner `2 * 5`. Mira qué nodos se corren, y cambia de manera para comparar.',
    configuracion: { manera: 'array', cual: 'repartida', cambiada: false, porCambiar: true },
    horizonte: 10,
    fotogramas: [0, 1, 10],
    prediccion: {
      pregunta: '¿Cuántos de los siete nodos que hay van a tener que moverse?',
      opciones: ['Ninguno', 'Dos', 'Cinco', 'Los siete'],
      segun: 'esta-historia',
      correcta: ([{ estado }]) => [0, 2, 5, 7].indexOf(loQueCuestaCambiar(estado.cual).nodos),
      explicacion: ([{ estado }]) => {
        const { nodos, sitios } = loQueCuestaCambiar(estado.cual);
        return `Se mueven ${nodos}, los que iban detrás, y en ${sitios} hay que corregir el sitio de su izquierda. Con objetos se cambia una dirección.`;
      },
    },
  },
];

export const mesaDelEvaluador: Mesa<Configuracion, Estado, Accion, Suceso> = {
  ficha: {
    id: 'ins-evaluador-de-l',
    titulo: 'La misma cuenta, guardada de tres maneras',
    resumen:
      'Calcula una cuenta con objetos, en un array y como órdenes, y mira qué hay que recordar mientras.',
    representa: [
      'Tres formas de guardar una cuenta, las del capítulo: objetos con direcciones, un array con los dos lados delante de cada signo y una lista de órdenes.',
      'Lo que hay que recordar mientras se calcula: llamadas que esperan, resultados apuntados o valores en una pila.',
      'Los bytes que se piden, y qué se mueve al poner una cuenta donde había un número.',
    ],
    omite: [
      'El visitante y `std::variant`. Bajan por el mismo árbol que los objetos.',
      'Que C++ no dice qué lado se calcula antes. GCC empieza por el derecho, y aquí se empieza por el izquierdo, como en las otras dos.',
      'Lo que pone de más quien reparte la memoria. Los bytes son los que se piden.',
    ],
    fuentes: [{ recurso: '15_lib_2014_nystrom_gpp_bytecode', lugar: '«Machine code, virtually»' }],
  },
  motor,
  escenarios,
};

export default registrar(mesaDelEvaluador);
