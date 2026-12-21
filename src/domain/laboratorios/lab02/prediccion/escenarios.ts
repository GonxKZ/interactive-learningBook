/** Las escenas de la mesa `prediccion`, en el orden en que se descubren. */
import type { Escenario } from '../../nucleo/motor.ts';
import { contar } from '../comun/textos.ts';
import type {
  AccionDePrediccion,
  ConfiguracionDePrediccion,
  ConfiguracionDelPredictor,
  EstadoDePrediccion,
  Tira,
  TipoDePredictor,
} from './tipos.ts';

export type EscenaDePrediccion = Escenario<ConfiguracionDePrediccion, EstadoDePrediccion, AccionDePrediccion>;

/** Lo normal en un Zen 4, según AMD: entre 11 y 18 ciclos, casi siempre 13 (amd-2023-sog-zen4-57647, pág. 21). */
const CICLOS_POR_FALLO = 13;

const lineas = (...instrucciones: readonly string[]): string => instrucciones.join('\n');
const fallos = (cuantos: number): string => contar(cuantos, 'fallo', 'fallos');

const con = (
  tipo: TipoDePredictor,
  cambios: Partial<ConfiguracionDelPredictor> = {},
): ConfiguracionDelPredictor => ({
  tipo,
  contadores: 16,
  bitsDeHistoria: 4,
  historias: [4, 8, 16, 32],
  entradasPorTabla: 32,
  bitsDeEtiqueta: 8,
  pila: 8,
  ...cambios,
});

const poco = (tira: Tira, predictor: ConfiguracionDelPredictor): ConfiguracionDePrediccion => ({
  tira,
  predictor,
  ciclosPorFallo: CICLOS_POR_FALLO,
});
const deprisa = (tira: Tira, predictor: ConfiguracionDelPredictor): ConfiguracionDePrediccion => ({
  ...poco(tira, predictor),
  deSaltoEnSalto: true,
});

/** Los fallos de un salto, según su lugar en el programa. */
const fallosDe = ({ cuentas }: EstadoDePrediccion, sitio: number): number => cuentas[sitio]?.fallos ?? 0;
const vecesDe = ({ cuentas }: EstadoDePrediccion, sitio: number): number => cuentas[sitio]?.veces ?? 0;
const todos = ({ cuentas }: EstadoDePrediccion): number =>
  cuentas.reduce((total, cuenta) => total + cuenta.fallos, 0);

/** Números al azar que salen siempre iguales: un xorshift de 32 bits. */
function alAzar(semilla: number, cuantos: number): readonly number[] {
  let estado = semilla;
  return Array.from({ length: cuantos }, () => {
    estado ^= estado << 13;
    estado ^= estado >>> 17;
    estado ^= estado << 5;
    return estado >>> 0;
  });
}

const SUMAR_GRANDES = lineas(
  'li s0, 0x2000',
  'li t0, 32',
  'li t2, 128',
  'li a0, 0',
  'bucle:',
  'lw t1, 0(s0)',
  'blt t1, t2, sigue',
  'add a0, a0, t1',
  'sigue:',
  'addi s0, s0, 4',
  'addi t0, t0, -1',
  'bnez t0, bucle',
);
const NUMEROS = alAzar(2026, 32).map((numero) => (numero >>> 11) & 255);
const DESORDENADOS: Tira = { tipo: 'programa', programa: SUMAR_GRANDES, datos: NUMEROS };
const ORDENADOS: Tira = { ...DESORDENADOS, datos: NUMEROS.toSorted((a, b) => a - b) };

export const elArrayOrdenado: EscenaDePrediccion = {
  id: 'el-array-ordenado',
  titulo: 'El mismo trabajo, con los números en otro orden',
  invitacion:
    'Un bucle suma los números de una lista que valen 128 o más. A la izquierda la lista está desordenada, y a la derecha, ordenada. La suma es la misma. Sigue a `blt t1, t2, sigue`, que es quien mira cada número.',
  configuracion: deprisa(DESORDENADOS, con('dos-bits')),
  comparar: {
    rotulos: ['Desordenados', 'Ordenados'],
    configuracion: deprisa(ORDENADOS, con('dos-bits')),
  },
  prediccion: {
    pregunta: '¿Cuántas veces de 32 se equivoca el predictor con los números desordenados?',
    opciones: ['3 o 4', 'La mitad, más o menos', 'Casi todas'],
    segun: 'las-dos-historias',
    correcta: ([{ estado }]) => {
      const parte = fallosDe(estado, 0) / vecesDe(estado, 0);
      return parte < 0.25 ? 0 : parte < 0.75 ? 1 : 2;
    },
    explicacion: ([{ estado: desordenados }, { estado: ordenados }]) =>
      `Se equivoca ${String(fallosDe(desordenados, 0))} de ${String(vecesDe(desordenados, 0))}: con números al azar, adivinar si el siguiente llega a 128 es tirar una moneda. Con la lista ordenada son ${String(fallosDe(ordenados, 0))}, porque el salto cambia de costumbre una sola vez. A ${String(CICLOS_POR_FALLO)} ciclos por fallo, el desorden cuesta ${contar((todos(desordenados) - todos(ordenados)) * CICLOS_POR_FALLO, 'ciclo', 'ciclos')} más.`,
  },
  horizonte: 64,
  fotogramas: [16, 40, 64],
};

const bucles = (fuera: number, dentro: number): Tira => ({
  tipo: 'programa',
  programa: lineas(
    `li s0, ${String(fuera)}`,
    'fuera:',
    `li t0, ${String(dentro)}`,
    'dentro:',
    'addi t0, t0, -1',
    'bnez t0, dentro',
    'addi s0, s0, -1',
    'bnez s0, fuera',
  ),
});

export const elBucleDeSiempre: EscenaDePrediccion = {
  id: 'el-bucle-de-siempre',
  titulo: 'El bucle de siempre',
  invitacion:
    'Un bucle de cuatro vueltas que se ejecuta cinco veces. `bnez t0, dentro` salta tres veces seguidas y a la cuarta no. Mira qué recuerda cada predictor cuando el bucle vuelve a empezar.',
  configuracion: poco(bucles(5, 4), con('un-bit')),
  comparar: {
    rotulos: ['Un bit', 'Dos bits'],
    configuracion: poco(bucles(5, 4), con('dos-bits')),
  },
  prediccion: {
    pregunta: '¿Cuántas veces falla el predictor de un bit en las 20 vueltas del bucle de dentro?',
    opciones: ['5, una por cada salida', '10, dos por cada salida', '15, todas las que salta'],
    segun: 'las-dos-historias',
    correcta: ([{ estado }]) => [5, 10, 15].indexOf(fallosDe(estado, 0)),
    explicacion: ([{ estado: unBit }, { estado: dosBits }]) =>
      `Son ${fallos(fallosDe(unBit, 0))}. Falla al salir, y como solo recuerda eso, apuesta a que no salta en la vuelta siguiente y falla otra vez. Con dos bits, una salida suelta no le cambia la opinión: ${fallos(fallosDe(dosBits, 0))}, uno por salida y otro al empezar, cuando no sabía nada.`,
  },
  horizonte: 50,
  fotogramas: [8, 10, 12, 50],
};

const CONTRARIOS: Tira = { tipo: 'escrita', filas: lineas('S', 'N'), repeticiones: 12 };

export const dosSaltosUnContador: EscenaDePrediccion = {
  id: 'dos-saltos-un-contador',
  titulo: 'Dos saltos y un solo contador',
  invitacion:
    'El salto A se toma siempre y el salto B no se toma nunca. No hay nada más fácil de adivinar. Pero a la izquierda la tabla tiene un contador y les toca compartirlo.',
  configuracion: poco(CONTRARIOS, con('dos-bits', { contadores: 1 })),
  comparar: {
    rotulos: ['Un contador', 'Dos contadores'],
    configuracion: poco(CONTRARIOS, con('dos-bits', { contadores: 2 })),
  },
  prediccion: {
    pregunta: '¿Cuántas de las 24 apuestas acierta cuando los dos saltos comparten contador?',
    opciones: ['23, todas menos la primera', '12, las de uno de los dos', 'Ninguna'],
    segun: 'las-dos-historias',
    correcta: ([{ estado }]) => [23, 12, 0].indexOf(estado.resueltos.length - todos(estado)),
    explicacion: ([{ estado: compartido }, { estado: propio }]) =>
      `Acierta ${String(compartido.resueltos.length - todos(compartido))}. A sube el contador justo antes de que lo lea B, y B lo baja justo antes de que lo lea A. Con un contador para cada uno hay ${fallos(todos(propio))} en total. Las tablas de verdad son grandes, pero no llevan apuntado de quién es cada contador, y estos choques ocurren.`,
  },
  horizonte: 48,
  fotogramas: [2, 4, 48],
};

const DOS_PREGUNTAS: Tira = {
  tipo: 'programa',
  programa: lineas(
    'li s0, 0x2000',
    'li t0, 20',
    'bucle:',
    'lw t1, 0(s0)',
    'bltz t1, negativo',
    'addi a0, a0, 1',
    'negativo:',
    'bgez t1, sigue',
    'addi a1, a1, 1',
    'sigue:',
    'addi s0, s0, 4',
    'addi t0, t0, -1',
    'bnez t0, bucle',
  ),
  datos: alAzar(2026, 20).map(
    (numero) => (((numero >>> 9) & 1) === 1 ? -1 : 1) * (1 + ((numero >>> 12) % 90)),
  ),
};

export const unoDependeDelOtro: EscenaDePrediccion = {
  id: 'uno-depende-del-otro',
  titulo: 'Uno depende del otro',
  invitacion:
    'Por cada número, `bltz` pregunta si es negativo y `bgez` pregunta después lo contrario. Los números son al azar. Mira cuál de las dos preguntas deja de ser una sorpresa cuando el predictor recuerda lo que acaba de pasar.',
  configuracion: deprisa(DOS_PREGUNTAS, con('dos-bits', { contadores: 32 })),
  comparar: {
    rotulos: ['Cada salto por su cuenta', 'Con los dos últimos resultados'],
    configuracion: deprisa(DOS_PREGUNTAS, con('gshare', { contadores: 32, bitsDeHistoria: 2 })),
  },
  prediccion: {
    pregunta: '¿Qué salto mejora cuando el predictor recuerda los dos últimos resultados?',
    opciones: [
      'Los dos',
      'Solo `bltz`, el primero',
      'Solo `bgez`, el segundo',
      'Ninguno, porque los números son al azar',
    ],
    segun: 'las-dos-historias',
    correcta: ([{ estado: solo }, { estado: conHistoria }]) => {
      const mejora = [0, 1].map((sitio) => fallosDe(conHistoria, sitio) * 2 < fallosDe(solo, sitio));
      return mejora[0] === true ? (mejora[1] === true ? 0 : 1) : mejora[1] === true ? 2 : 3;
    },
    explicacion: ([{ estado: solo }, { estado: conHistoria }]) =>
      `\`bgez\` pasa de ${fallos(fallosDe(solo, 1))} a ${String(fallosDe(conHistoria, 1))}. Cuando le toca, el último resultado de la historia es el de \`bltz\`, y con eso ya se sabe el suyo. \`bltz\` tiene ${fallos(fallosDe(conHistoria, 0))} de ${String(vecesDe(conHistoria, 0))}: es el primero en mirar el número y nada de lo anterior lo delata.`,
  },
  horizonte: 60,
  fotogramas: [6, 30, 60],
};

const VUELTAS = 10;
const EL_DE_DENTRO = 0;

/** La historia que mira la tabla que decidió la última salida del bucle de dentro. */
function historiaDeLaSalida({ tira, resueltos, predictor }: EstadoDePrediccion): number {
  const ultima = tira.findLastIndex(({ sitio, tomado }) => sitio === EL_DE_DENTRO && !tomado);
  const tabla = resueltos[ultima]?.tabla ?? 0;
  return tabla === 0 ? 0 : (predictor.historias[tabla - 1] ?? 0);
}

export const mirarMasAtras: EscenaDePrediccion = {
  id: 'mirar-mas-atras',
  titulo: 'Mirar más atrás',
  invitacion: `Un bucle de ${String(VUELTAS)} vueltas. Con cuatro resultados de historia, todas las vueltas del medio parecen iguales y la salida llega siempre por sorpresa. TAGE tiene cuatro tablas y cada una mira más atrás que la anterior. Fíjate en cuál decide.`,
  configuracion: deprisa(bucles(9, VUELTAS), con('tage')),
  comparar: {
    rotulos: ['TAGE', 'Solo 4 resultados'],
    configuracion: deprisa(bucles(9, VUELTAS), con('gshare', { contadores: 64 })),
  },
  prediccion: {
    pregunta: `¿Qué tabla acaba acertando la salida de un bucle de ${String(VUELTAS)} vueltas?`,
    opciones: ['La que mira 4 resultados', 'La que mira 8', 'La que mira 16', 'La que mira 32'],
    segun: 'las-dos-historias',
    correcta: ([{ estado }]) => [4, 8, 16, 32].indexOf(historiaDeLaSalida(estado)),
    explicacion: ([{ estado: tage }, { estado: gshare }]) =>
      `La que mira ${String(historiaDeLaSalida(tage))}. Para saber que toca salir hay que ver la salida anterior, que queda ${String(VUELTAS + 1)} resultados atrás, y las tablas más cortas no llegan. En total son ${fallos(fallosDe(tage, EL_DE_DENTRO))} de TAGE contra ${String(fallosDe(gshare, EL_DE_DENTRO))} del predictor que solo mira cuatro. Una tabla larga sola tardaría más en aprender lo fácil, y por eso hay varias.`,
  },
  horizonte: 99,
  fotogramas: [11, 33, 99],
};

export const enganaAlPredictor: EscenaDePrediccion = {
  id: 'engana-al-predictor',
  titulo: 'Engaña al predictor',
  invitacion:
    'Aquí el salto eres tú: di cada vez si se toma o no. Prueba primero a decidir sin mirar la apuesta, tan al azar como puedas, y cuenta cuántas te acierta. Después míralas y llévale la contraria.',
  configuracion: poco({ tipo: 'lector' }, con('tage', { historias: [2, 4, 8, 16] })),
  comparar: {
    rotulos: ['TAGE', 'Dos bits'],
    configuracion: poco({ tipo: 'lector' }, con('dos-bits')),
  },
  prediccion: {
    pregunta: '¿Cuántas acierta TAGE en 20 saltos si el salto conoce cada apuesta y hace lo contrario?',
    opciones: ['La mitad', 'Cada vez más, hasta que aprende el truco', 'Ninguna'],
    segun: 'las-dos-historias',
    hastaElHorizonte: true,
    correcta: ([{ estado }]) => {
      const aciertos = estado.resueltos.length - todos(estado);
      return aciertos === 0 ? 2 : aciertos * 3 < estado.resueltos.length * 2 ? 0 : 1;
    },
    explicacion: ([{ estado: tage }, { estado: dosBits }]) =>
      `Acierta ${String(tage.resueltos.length - todos(tage))} de ${String(tage.resueltos.length)}, y el de dos bits, ${String(dosBits.resueltos.length - todos(dosBits))}. Un predictor es una regla fija, y a cualquier regla fija se le puede llevar la contraria si se la conoce. Los predictores funcionan porque los programas no juegan contra ellos.`,
  },
  horizonte: 40,
  fotogramas: [1, 2, 40],
};

const TRES_LLAMADAS: Tira = {
  tipo: 'programa',
  programa: lineas(
    'li a0, 1',
    'li s0, 3',
    'bucle:',
    'jal doble',
    'jal doble',
    'jal doble',
    'addi s0, s0, -1',
    'bnez s0, bucle',
    'j fin',
    'doble:',
    'slli a0, a0, 1',
    'ret',
    'fin:',
  ),
};
const EL_RET = 4;

export const laPilaDeRetornos: EscenaDePrediccion = {
  id: 'la-pila-de-retornos',
  titulo: 'La pila de direcciones de vuelta',
  invitacion:
    'Una función se llama desde tres sitios, así que su `ret` vuelve cada vez a uno distinto. A la izquierda, el predictor apuesta por el último sitio al que volvió. A la derecha, cada llamada deja apuntada su dirección de vuelta.',
  configuracion: poco(TRES_LLAMADAS, con('dos-bits', { pila: 0 })),
  comparar: {
    rotulos: ['Repetir el último destino', 'Con pila'],
    configuracion: poco(TRES_LLAMADAS, con('dos-bits')),
  },
  prediccion: {
    pregunta: '¿Cuántas de las 9 vueltas falla el predictor que repite el último destino?',
    opciones: ['1, la primera', '3, una en cada vuelta del bucle', 'Las 9'],
    segun: 'las-dos-historias',
    correcta: ([{ estado }]) => [1, 3, 9].indexOf(fallosDe(estado, EL_RET)),
    explicacion: ([{ estado: sinPila }, { estado: conPila }]) =>
      `Falla ${String(fallosDe(sinPila, EL_RET))}. El último sitio al que volvió \`ret\` es justo el único al que no va a volver ahora. Con la pila son ${String(fallosDe(conPila, EL_RET))}: la vuelta que toca es siempre la de la última llamada, y esa está arriba.`,
  },
  horizonte: 33,
  fotogramas: [3, 6, 33],
};

const FIBONACCI: Tira = {
  tipo: 'programa',
  programa: lineas(
    'li a0, 5',
    'li t1, 2',
    'jal fib',
    'j fin',
    'fib:',
    'blt a0, t1, vuelve',
    'addi sp, sp, -12',
    'sw ra, 0(sp)',
    'sw a0, 4(sp)',
    'addi a0, a0, -1',
    'jal fib',
    'sw a0, 8(sp)',
    'lw a0, 4(sp)',
    'addi a0, a0, -2',
    'jal fib',
    'lw t2, 8(sp)',
    'add a0, a0, t2',
    'lw ra, 0(sp)',
    'addi sp, sp, 12',
    'vuelve:',
    'ret',
    'fin:',
  ),
};

/** El lugar de `ret` entre los saltos del programa. */
const VUELVE = 4;

export const masHondoQueLaPila: EscenaDePrediccion = {
  id: 'mas-hondo-que-la-pila',
  titulo: 'Más hondo que la pila',
  invitacion:
    'La función de Fibonacci se llama a sí misma, y aquí llega a haber cinco llamadas esperando. A la izquierda la pila solo tiene dos sitios. Mira qué dirección se pierde cuando entra la tercera y quién la echa de menos después.',
  configuracion: deprisa(FIBONACCI, con('dos-bits', { pila: 2 })),
  comparar: {
    rotulos: ['Pila de 2', 'Pila de 8'],
    configuracion: deprisa(FIBONACCI, con('dos-bits')),
  },
  prediccion: {
    pregunta: '¿Cuántas de las 15 vueltas falla con sitio para dos direcciones?',
    opciones: ['Ninguna', '3', '13, todas menos dos'],
    segun: 'las-dos-historias',
    correcta: ([{ estado }]) => [0, 3, 13].indexOf(fallosDe(estado, VUELVE)),
    explicacion: ([{ estado: corta }, { estado: larga }]) =>
      `Falla ${String(fallosDe(corta, VUELVE))}, y con ocho sitios, ${String(fallosDe(larga, VUELVE))}. La mayoría de las llamadas entran y vuelven enseguida, y para ellas basta con lo que hay arriba. Se equivoca al volver de las más hondas, cuando su dirección ya se había perdido y toca repetir el último destino. Un Zen 4 tiene 32 sitios por hilo.`,
  },
  horizonte: 45,
  fotogramas: [5, 14, 45],
};

const COLLATZ = lineas(
  'li a0, 27',
  'li a1, 0',
  'li t3, 1',
  'bucle:',
  'andi t1, a0, 1',
  'beqz t1, par',
  'slli t2, a0, 1',
  'add a0, a0, t2',
  'addi a0, a0, 1',
  'j sigue',
  'par:',
  'srli a0, a0, 1',
  'sigue:',
  'addi a1, a1, 1',
  'bne a0, t3, bucle',
);

export const libre: EscenaDePrediccion = {
  id: 'libre',
  titulo: 'Tu tira',
  invitacion:
    'Este programa parte del 27: si el número es par, lo divide entre dos, y si es impar, lo multiplica por tres y suma uno, hasta llegar a 1. Cambia el programa, escribe tu propia tira con eses y enes, elige otro predictor o dale más memoria. ¿Hasta dónde bajas los fallos de `beqz`?',
  configuracion: deprisa({ tipo: 'programa', programa: COLLATZ }, con('tage', { contadores: 64 })),
  horizonte: 80,
  fotogramas: [8, 40, 80],
};

export const escenas = [
  elArrayOrdenado,
  elBucleDeSiempre,
  dosSaltosUnContador,
  unoDependeDelOtro,
  mirarMasAtras,
  enganaAlPredictor,
  laPilaDeRetornos,
  masHondoQueLaPila,
  libre,
] as const;
