import { registrar } from '#dominio/laboratorios/nucleo/motor.ts';
import type { Escenario, Mesa } from '#dominio/laboratorios/nucleo/motor.ts';
import { motor, particulasDe } from './motor.ts';
import type { Accion, Configuracion, Estado, Suceso } from './motor.ts';

const DESDE_EL_PRINCIPIO: Configuracion = { donde: 1, preguntas: 'en-orden', ritmo: 'sentencia' };

const veces = (cuantas: number, tipo: Accion['tipo']): readonly Accion[] =>
  Array.from({ length: cuantas }, () => ({ tipo }));

/** `caja`, `n`, `pasos`, `rebotes`, `fila` y `t`: lo que aparece antes de mirar por primera vez `t < pasos`. */
const HASTA_EL_BUCLE = veces(6, 'sentencia');

/** Dos filas ya hechas y, en la tercera, A y B movidas. La línea 27 va a llamar a `paso` con C. */
const HASTA_QUE_LE_TOCA_A_C: readonly Accion[] = [
  ...HASTA_EL_BUCLE,
  ...veces(2, 'vuelta'),
  // Mira `t < pasos`, dibuja la caja entera, la imprime y crea `i`.
  ...veces(2, 'sentencia'),
  { tipo: 'salir' },
  ...veces(2, 'sentencia'),
  ...veces(2, 'vuelta'),
  // Mira `i < n`.
  { tipo: 'sentencia' },
];

/** Las diez filas y las cuentas del final ya hechas, y `buscar` recién llamada. */
const HASTA_BUSCAR: readonly Accion[] = [
  ...HASTA_EL_BUCLE,
  ...veces(11, 'vuelta'),
  // `suma`, `huella` e `i`, y las cinco veces que se mira `i < n`.
  ...veces(3, 'sentencia'),
  ...veces(5, 'vuelta'),
  // Dos `printf`, `media`, otro `printf`, `donde` y la llamada.
  ...veces(6, 'sentencia'),
];

/** Todo el programa, sentencia a sentencia. */
const ENTERO = 912;

const C = 2;
const dondeEsta = ({ estado }: { readonly estado: Estado }): number =>
  particulasDe(estado.maquina)[C]?.x ?? 0;

const escenarios: readonly [
  Escenario<Configuracion, Estado, Accion>,
  ...Escenario<Configuracion, Estado, Accion>[],
] = [
  {
    id: 'de-un-tiron',
    titulo: 'El programa y la hoja',
    invitacion: 'Pulsa «hasta el final» y mira la línea marcada y la hoja, que gana una fila cada vez.',
    configuracion: DESDE_EL_PRINCIPIO,
    horizonte: ENTERO,
    fotogramas: [0, ENTERO],
  },
  {
    id: 'vuelta-a-vuelta',
    titulo: 'El bucle de la línea 23, vuelta a vuelta',
    invitacion: 'Cada avance es una vuelta entera. Cuenta cuántas veces se mira `t < pasos`.',
    configuracion: { ...DESDE_EL_PRINCIPIO, ritmo: 'vuelta' },
    preparacion: HASTA_EL_BUCLE,
    horizonte: 11,
    fotogramas: [0, 1, 10, 11],
  },
  {
    id: 'un-rebote',
    titulo: 'C llega a la pared',
    invitacion:
      'C está en la casilla 9 y va hacia la derecha. La línea 27 va a llamar a `paso`. Entra y fíjate en qué guarda `p`.',
    configuracion: DESDE_EL_PRINCIPIO,
    preparacion: HASTA_QUE_LE_TOCA_A_C,
    horizonte: 7,
    fotogramas: [0, 1, 4, 6],
    prediccion: {
      segun: 'esta-historia',
      hastaElHorizonte: true,
      pregunta: '¿En qué casilla estará C cuando `paso` vuelva?',
      opciones: ['En la 8', 'En la 9, con la velocidad cambiada', 'En la 10'],
      correcta: ([final]) => dondeEsta(final) - 8,
      explicacion: ([final]) =>
        `Acaba en la casilla ${String(dondeEsta(final))}. La línea 60 le cambia el sentido y la 61 la mueve ya con la velocidad nueva, así que rebotar y avanzar ocurren en el mismo paso.`,
    },
  },
  {
    id: 'linea-a-linea',
    titulo: 'Del principio, sentencia a sentencia',
    invitacion: 'Antes de cada avance, di qué va a cambiar en la hoja. Después compruébalo.',
    configuracion: DESDE_EL_PRINCIPIO,
    horizonte: ENTERO,
    fotogramas: [0, 6, 8],
  },
  {
    id: 'buscar-en-la-uno',
    titulo: 'El `while` de `buscar`',
    invitacion: 'Apunta cuánto vale `i` cada vez que se mira la condición de la línea 82.',
    configuracion: DESDE_EL_PRINCIPIO,
    preparacion: HASTA_BUSCAR,
    horizonte: 9,
    fotogramas: [0, 2, 4, 6, 9],
  },
  {
    id: 'preguntas-al-reves',
    titulo: 'Las dos preguntas, al revés',
    invitacion: 'En la casilla 5 no hay nadie. Compara lo que hace `buscar` con las preguntas en cada orden.',
    configuracion: { ...DESDE_EL_PRINCIPIO, donde: 5 },
    preparacion: HASTA_BUSCAR,
    comparar: {
      rotulos: ['Primero `i < n`', 'Primero `caja[i].x != x`'],
      configuracion: { ...DESDE_EL_PRINCIPIO, donde: 5, preguntas: 'al-reves' },
    },
    horizonte: 13,
    fotogramas: [0, 9, 10, 13],
    prediccion: {
      segun: 'las-dos-historias',
      hastaElHorizonte: true,
      pregunta: '¿Qué cambia si `caja[i].x != x` se pregunta antes que `i < n`?',
      opciones: [
        'Nada, porque `&&` pide que se cumplan las dos',
        'Que mira una partícula que no existe',
        'Que no encuentra a nadie aunque lo haya',
      ],
      correcta: ([, alReves]) => (alReves.estado.maquina.problema === null ? 0 : 1),
      explicacion: ([, { estado }]) =>
        `Con \`i\` igual a 4 ya no quedan partículas. En el orden del programa, \`i < n\` no se cumple y \`&&\` no llega a mirar el otro lado. Al revés, la línea ${String(estado.maquina.problema?.linea ?? 0)} lee \`caja[4].x\` antes de preguntar si existe.`,
    },
  },
];

export const mesaDelPrograma: Mesa<Configuracion, Estado, Accion, Suceso> = {
  ficha: {
    id: 'ins-programa-junto-al-papel',
    titulo: 'El programa al lado del papel',
    resumen:
      'El programa de las partículas, sentencia a sentencia, con sus variables y con la hoja que se hace a mano.',
    representa: [
      'Qué sentencia toca, qué variables hay en cada función y qué cambia con cada una.',
      'Que una función recibe copias, y que con una dirección cambia lo que tiene quien la llamó.',
      'Que `&&` y `||` no calculan el lado derecho cuando ya saben la respuesta.',
      'Lo que escribe el programa, que se ha comparado con lo que escribe compilado con GCC.',
    ],
    omite: [
      'Las direcciones de verdad. Donde el programa imprime una, aquí se lee ‹dirección›, porque el número cambia de una máquina a otra y a veces de una ejecución a la siguiente.',
      'Las instrucciones del procesador. El compilador puede reordenar y juntar sentencias mientras el resultado sea el mismo, y aquí van todas en el orden en que se leen.',
      'Lo que ocurre al leer fuera de un array. Esta máquina se para, y una de verdad suele seguir con lo que encuentre.',
    ],
    fuentes: [
      { recurso: '04-especificacion-2024-wg14-c23-n3220', lugar: '§5.1.2.4, §6.5.14, §6.5.15 y §6.8' },
      { recurso: '04-especificacion-2024-wg14-c23-n3220', lugar: '§6.5.3.3, párr. 4' },
    ],
  },
  motor,
  escenarios,
};

export default registrar(mesaDelPrograma);
