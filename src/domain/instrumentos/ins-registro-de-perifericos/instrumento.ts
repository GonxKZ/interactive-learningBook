import { registrar } from '../../laboratorios/nucleo/motor.ts';
import type { Escenario, FichaDeMesa, Mesa } from '../../laboratorios/nucleo/motor.ts';
import { accesosHechos } from './estado.ts';
import { motor } from './motor.ts';
import type { Accion, Configuracion, Estado, Previsto, Suceso } from './motor.ts';

type Escena = Escenario<Configuracion, Estado, Accion>;

const VACIO = { conVolatile: true, luces: 0, avisos: 0, letra: null, fuera: [] } as const;

/** La letra «V» y la luz verde, que son lo que llega de fuera en casi todas las escenas. */
const llegaLaV = (tras: number): Previsto => ({ suceso: { tipo: 'letra', letra: 0x56 }, tras });
const entraLaVerde = (tras: number): Previsto => ({ suceso: { tipo: 'enciende', bits: 2 }, tras });
const cambiaLaPata = (pata: number, tras: number): Previsto => ({ suceso: { tipo: 'avisa', pata }, tras });

const encendida = ({ luces }: Estado, luz: number): boolean => (luces & (1 << luz)) !== 0;

const carrera: Escena = {
  id: 'carrera',
  titulo: 'Dos que encienden luces a la vez',
  invitacion:
    'Nuestro programa enciende la azul y otra parte enciende la verde. Elige tú cuándo entra la otra y mira qué luces quedan.',
  configuracion: {
    ...VACIO,
    programa: [{ tipo: 'poner-bits', registro: 'LUCES', bits: 1 }],
    fuera: [entraLaVerde(1)],
  },
  horizonte: 4,
  prediccion: {
    pregunta: '¿Se puede perder también la azul, la que enciende nuestro programa?',
    opciones: ['Sí, si la otra parte entra en mal momento', 'No, entre cuando entre'],
    segun: 'todas-las-historias',
    correcta: (finales) => (finales.every(({ estado }) => encendida(estado, 0)) ? 1 : 0),
    explicacion: (finales) => {
      const sinVerde = finales.filter(({ estado }) => !encendida(estado, 1)).length;
      return `Hay ${finales.length} finales posibles. En ${sinVerde} falta la verde y la azul está en todos. La otra parte hace su lectura y su escritura seguidas, sin que nosotros podamos entrar en medio, así que nunca trabaja con una copia vieja. Con dos procesadores ejecutando a la vez, cualquiera de las dos luces se podría perder.`;
    },
  },
  comparar: {
    rotulos: ['LUCES |= 1', 'PONER = 1'],
    configuracion: {
      ...VACIO,
      programa: [{ tipo: 'escribir', registro: 'PONER', valor: 1 }],
      fuera: [entraLaVerde(1)],
    },
  },
  fotogramas: [1, 2, 3],
};

const avisos: Escena = {
  id: 'avisos',
  titulo: 'Borrar un aviso sin borrar los demás',
  invitacion:
    'Hay dos avisos pendientes y el programa quiere borrar el de la pata 0. Mira qué número sale por el bus en cada caso.',
  configuracion: {
    ...VACIO,
    programa: [{ tipo: 'poner-bits', registro: 'AVISOS', bits: 1 }],
    avisos: 0b101,
    fuera: [cambiaLaPata(1, 2)],
  },
  horizonte: 4,
  comparar: {
    rotulos: ['AVISOS |= 1', 'AVISOS = 1'],
    configuracion: {
      ...VACIO,
      programa: [{ tipo: 'escribir', registro: 'AVISOS', valor: 1 }],
      avisos: 0b101,
      fuera: [cambiaLaPata(1, 2)],
    },
  },
  fotogramas: [0, 1, 2],
};

const ESPERAR_Y_LEER: Configuracion['programa'] = [
  { tipo: 'esperar', registro: 'ESTADO', bits: 1 },
  { tipo: 'leer', registro: 'DATO' },
  { tipo: 'escribir', registro: 'PONER', valor: 2 },
];

const esperar: Escena = {
  id: 'esperar',
  titulo: 'Esperar una letra',
  invitacion:
    'La letra llega después de tres vueltas. Compara los dos buses hasta que las dos historias se paren.',
  configuracion: { ...VACIO, programa: ESPERAR_Y_LEER, fuera: [llegaLaV(3)] },
  horizonte: 8,
  comparar: {
    rotulos: ['Con volatile', 'Sin volatile'],
    configuracion: { ...VACIO, conVolatile: false, programa: ESPERAR_Y_LEER, fuera: [llegaLaV(3)] },
  },
  fotogramas: [0, 3, 7],
};

const yaEstaba: Escena = {
  id: 'ya-estaba',
  titulo: 'La letra llegó antes que el programa',
  invitacion: 'El mismo bucle sin `volatile`. Esta vez hay una letra esperando desde el principio.',
  configuracion: { ...VACIO, conVolatile: false, programa: ESPERAR_Y_LEER, letra: 0x56 },
  horizonte: 6,
  prediccion: {
    pregunta: '¿Se cuelga el programa también esta vez?',
    opciones: ['Sí, porque no vuelve a mirar el registro', 'No, y recoge la letra'],
    segun: 'esta-historia',
    correcta: ([{ estado }]) => (estado.atascado ? 0 : 1),
    explicacion: ([{ estado }]) =>
      `Con ${accesosHechos(estado)} accesos ha leído ESTADO, ha recogido la letra y ha encendido la luz verde. La única lectura ya encontró el bit a 1. Por eso este error puede pasar todas las pruebas de la mesa y aparecer el día en que la letra llega un poco más tarde.`,
  },
  fotogramas: [0, 1, 4],
};

const PARPADEO: Configuracion['programa'] = [1, 0, 1, 0].map((valor) => ({
  tipo: 'escribir',
  registro: 'LUCES',
  valor,
}));

const parpadeo: Escena = {
  id: 'parpadeo',
  titulo: 'Dos parpadeos que no se ven',
  invitacion:
    'El programa enciende y apaga la luz dos veces. Ejecuta las dos versiones y cuenta los accesos.',
  configuracion: { ...VACIO, conVolatile: false, programa: PARPADEO },
  horizonte: 4,
  prediccion: {
    pregunta: '¿Cuántas de las cuatro escrituras salen por el bus sin `volatile`?',
    opciones: ['Ninguna', 'Una', 'Dos', 'Las cuatro'],
    segun: 'esta-historia',
    correcta: ([{ estado }]) => [0, 1, 2, 4].indexOf(accesosHechos(estado)),
    explicacion: ([{ estado }]) =>
      `Accesos hechos: ${accesosHechos(estado)}. Para el compilador, LUCES es una variable y solo importa con qué valor se queda. Las escrituras que otra tapa sobran, y la luz no llega a encenderse.`,
  },
  comparar: {
    rotulos: ['Sin volatile', 'Con volatile'],
    configuracion: { ...VACIO, programa: PARPADEO },
  },
  fotogramas: [0, 1],
};

const libre: Escena = {
  id: 'libre',
  titulo: 'Escribe tu programa',
  invitacion:
    'Cambia las líneas, quita `volatile`, elige lo que ocurre fuera y cuándo. Hay un aviso pendiente desde el principio.',
  configuracion: {
    ...VACIO,
    programa: [
      { tipo: 'escribir', registro: 'PONER', valor: 1 },
      { tipo: 'esperar', registro: 'ESTADO', bits: 1 },
      { tipo: 'leer', registro: 'DATO' },
      { tipo: 'poner-bits', registro: 'LUCES', bits: 4 },
    ],
    avisos: 1,
    fuera: [cambiaLaPata(2, 2), llegaLaV(4), entraLaVerde(7)],
  },
  horizonte: 24,
  fotogramas: [0, 5, 11],
};

const ficha: FichaDeMesa = {
  id: 'ins-registro-de-perifericos',
  titulo: 'Un periférico y un programa que le habla',
  resumen:
    'Escribes unas líneas de C, decides qué ocurre fuera y cuándo, y ves cada acceso que sale por el bus.',
  representa: [
    'Que `|=` son una lectura y una escritura, y que otra parte del programa puede entrar entre las dos.',
    'Registros que se borran escribiendo un 1, que se vacían al leerlos, que solo se leen o que solo se escriben.',
    'Las lecturas y escrituras que quita un compilador cuando los registros no son `volatile`. En 2894 de 3000 programas al azar quedan las mismas que con Clang 21.1.8 y `-O2`. Casi todos los demás esperan con una máscara de 0 o de 0xff, y Clang borra el bucle entero.',
  ],
  omite: [
    'Que un puerto serie de verdad levanta además una bandera, `ORE`, cuando pierde una letra. Con ella el programa puede enterarse.',
    'El periférico no existe. Junta en cinco registros de 8 bits costumbres que en un chip real están repartidas entre varios.',
    'El tiempo. Un paso es un acceso, algo que llega de fuera o una vuelta a mirar la copia, dure lo que dure.',
    'Que un compilador puede además cambiar de orden los accesos a registros distintos si no son `volatile`. Aquí conservan el orden en que están escritos.',
    'Que un compilador puede quitar entero un bucle que no deja rastro. Aquí se queda dando vueltas, que es lo que hacen GCC 15 y Clang 21 al compilar como C la espera de un bit.',
  ],
  fuentes: [
    { recurso: 'brown-2016-discovering-stm32', lugar: 'p. 42 a 45 y 76 y 77' },
    { recurso: 'st-2020-pm0214-stm32-cortex-m4', lugar: '§1.2' },
    { recurso: '04-especificacion-2024-wg14-c23-n3220', lugar: '§6.7.4.1, párr. 7 y 8' },
  ],
};

export const mesaDelRegistro: Mesa<Configuracion, Estado, Accion, Suceso> = {
  ficha,
  motor,
  escenarios: [carrera, avisos, esperar, yaEstaba, parpadeo, libre],
};

export default registrar(mesaDelRegistro);
