/** `ins-diagrama-de-ciclos`: un programa corto a la izquierda y los ciclos que ocupa a la derecha. */
import { registrar } from '#dominio/laboratorios/nucleo/motor.ts';
import type { Mesa } from '#dominio/laboratorios/nucleo/motor.ts';
import { motor } from './motor.ts';
import type { Accion, Configuracion, Estado, Suceso } from './motor.ts';

export type { Accion, Configuracion, Estado, Suceso } from './motor.ts';

const EN_CADENA = ['lw t0, 0(a0)', 'add t1, t0, a1', 'sub t2, t1, a2', 'add t3, a3, a4'];

export const mesaDelDiagrama: Mesa<Configuracion, Estado, Accion, Suceso> = {
  ficha: {
    id: 'ins-diagrama-de-ciclos',
    titulo: 'El diagrama de ciclos',
    resumen:
      'Mueves las líneas de un programa corto y ves cómo cambian los ciclos que tarda en un cauce de cinco etapas.',
    representa: [
      'En qué ciclo está cada instrucción en cada etapa, con las esperas entre las que dependen unas de otras.',
      'Que con atajos el resultado de EX y el de MEM llegan a la siguiente sin pasar por el banco, y que una carga hace esperar un ciclo a quien la usa justo después, porque su dato no sale hasta MEM.',
      'Que el banco se escribe en la primera mitad del ciclo y se lee en la segunda. Lee y Seshia dibujan un cauce sin eso en su figura 8.4, y en él se esperan tres ciclos en lugar de dos.',
      'Lo que calcula el programa, escrito con letras, para saber si mover una línea lo ha cambiado.',
    ],
    omite: [
      'Los saltos, que están en la mesa `canal` del laboratorio 2.',
      'Las cachés: cada acceso a memoria acaba en un ciclo. En un procesador real, una carga que falla en la caché para el cauce muchos más.',
      'Que una `sw` no necesita hasta MEM el dato que guarda. Hay cauces que lo aprovechan, y en ellos guardar lo que se acaba de cargar no cuesta ningún ciclo. Aquí cuesta uno.',
      'Que dos direcciones escritas de forma distinta pueden ser la misma. Un compilador tiene que contar con ello antes de cambiar de orden una carga y una escritura.',
    ],
    fuentes: [
      { recurso: 'dive-into-systems-2020-c5-pipelining', lugar: '§5.7, las cinco etapas' },
      { recurso: '02-bakhvalov-2024-perf-book-2ed', lugar: '§3.2, págs. 39-41, los riesgos y los atajos' },
      { recurso: 'lee-seshia-2025-embedded-systems-2ed', lugar: '§8.2.2, págs. 221-223, las burbujas' },
    ],
  },
  motor,
  escenarios: [
    {
      id: 'hacer-de-compilador',
      titulo: 'Haz de compilador',
      invitacion:
        'Este programa pierde un ciclo. Toca una tira para cogerla, y muévela o cámbiale un registro hasta que no se pierda ninguno y `a0` acabe valiendo lo mismo.',
      configuracion: {
        programa: ['lw a0, 0(a0)', 'add a0, a0, a1', 'addi a1, a1, 9', 'xor a0, a0, a1'],
        atajos: true,
        salidas: ['a0'],
      },
      horizonte: 9,
      fotogramas: [0, 4, 5, 9],
    },
    {
      id: 'dos-parejas',
      titulo: 'Dos sumas y dos ciclos perdidos',
      invitacion:
        'Cada operación va justo detrás de la carga que necesita. Cambia el orden hasta que no quede ninguna burbuja.',
      configuracion: {
        programa: [
          'lw t0, 0(a0)',
          'lw t1, 4(a0)',
          'add t2, t0, t1',
          'sw t2, 8(a0)',
          'lw t3, 12(a0)',
          'lw t4, 16(a0)',
          'sub t5, t3, t4',
          'sw t5, 20(a0)',
        ],
        atajos: true,
        salidas: [],
      },
      horizonte: 14,
      fotogramas: [0, 5, 10, 14],
    },
    {
      id: 'con-atajos-y-sin-ellos',
      titulo: 'El mismo programa, con atajos y sin ellos',
      invitacion:
        'Dos veces las mismas cuatro instrucciones. En una, los resultados esperan a estar en el banco.',
      configuracion: { programa: EN_CADENA, atajos: true, salidas: ['t2', 't3'] },
      comparar: {
        rotulos: ['Con atajos', 'Sin atajos'],
        configuracion: { programa: EN_CADENA, atajos: false, salidas: ['t2', 't3'] },
      },
      horizonte: 12,
      prediccion: {
        segun: 'las-dos-historias',
        pregunta: '¿Cuántos ciclos tardan estas cuatro instrucciones si el cauce no tiene atajos?',
        opciones: ['8', '9', '12', '20'],
        correcta: ([, sin]) => ['8', '9', '12', '20'].indexOf(String(sin.estado.diagrama.ciclos)),
        explicacion: ([con, sin]) =>
          `Son ${String(sin.estado.diagrama.ciclos)}, y ${String(con.estado.diagrama.ciclos)} con atajos. Sin ellos, \`add\` y \`sub\` esperan dos ciclos cada una a que la anterior escriba su registro. Con atajos solo queda la espera de detrás de la carga.`,
      },
      fotogramas: [0, 4, 6, 9],
    },
  ],
};

export default registrar(mesaDelDiagrama);
