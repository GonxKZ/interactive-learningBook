import { registrar } from '#dominio/laboratorios/nucleo/motor.ts';
import type { Mesa } from '#dominio/laboratorios/nucleo/motor.ts';
import { desensamblar, MANDOS_SUELTOS } from './maquina.ts';
import type { Mandos } from './maquina.ts';
import { motor } from './motor.ts';
import type { Accion, Configuracion, Estado, Suceso } from './motor.ts';
import { DOS_NUMEROS, SIETE_POR_TRES, SUMAR_LISTA } from './programas.ts';

const traer = (celda: number): Mandos => ({
  ...MANDOS_SUELTOS,
  direccion: celda,
  memoria: 'lee',
  dato: true,
});

const PRIMERA_ORDEN = ['LOAD 10', 'LOAD 15', 'HALT', 'ADD 15'] as const;
const primeraOrden = ({ maquina }: Estado): string => desensamblar(maquina.memoria[0] ?? 0);
const sinMemoria = ({ maquina: { ciclo, viajes } }: Estado): number => ciclo - viajes.ordenes - viajes.datos;

export const mesaDeLaCpuMinima: Mesa<Configuracion, Estado, Accion, Suceso> = {
  ficha: {
    id: 'ins-cpu-minima',
    titulo: 'Un procesador con siete órdenes',
    resumen:
      'Una memoria de dieciséis celdas, un acumulador, una ALU y una unidad de control que ejecuta lo que encuentra en la memoria.',
    representa: [
      'Que las órdenes y los datos son números de la misma memoria, y que solo los distingue quién los lee.',
      'Los tres ciclos de cada orden, y qué registro copia qué en cada uno.',
      'Que la unidad de control es un circuito combinacional que solo mira la fase, el código y la bandera de cero.',
    ],
    omite: [
      'Lo que tarda la memoria. Aquí contesta en un ciclo, y en un ordenador de verdad puede tardar cientos.',
      'Ejecutar varias órdenes a la vez, que es lo que hacen todos los procesadores rápidos.',
      'La entrada y la salida. El programa aparece ya escrito en la memoria.',
    ],
    fuentes: [
      { recurso: 'von-neumann-1945-edvac', lugar: '§14.1 y §15.3' },
      { recurso: 'dive-into-systems-2020-c5-cpu', lugar: '§5.5.3' },
    ],
  },
  motor,
  escenarios: [
    {
      id: 'mando-a-mano',
      titulo: 'Tú eres la unidad de control',
      invitacion:
        'En la celda 10 hay un 5 y en la 11, un 3. Consigue que su suma acabe en la 12, un ciclo cada vez.',
      configuracion: {
        memoria: [0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 5, 3],
        aMano: true,
        guion: [
          traer(10),
          { ...MANDOS_SUELTOS, alu: 'pasa' },
          traer(11),
          { ...MANDOS_SUELTOS, alu: 'suma' },
          { ...MANDOS_SUELTOS, direccion: 12, memoria: 'escribe' },
        ],
      },
      horizonte: 20,
      fotogramas: [0, 2, 5],
    },
    {
      id: 'dos-numeros',
      titulo: 'La misma suma, escrita en la memoria',
      invitacion: 'Avanza ciclo a ciclo y fíjate en qué registro copia algo en cada uno.',
      configuracion: { memoria: DOS_NUMEROS },
      horizonte: 40,
      prediccion: {
        segun: 'esta-historia',
        pregunta: '¿En cuántos de sus doce ciclos no se usa la memoria?',
        opciones: ['2', '3', '5', '7'],
        correcta: ([{ estado }]) => ['2', '3', '5', '7'].indexOf(String(sinMemoria(estado))),
        explicacion: ([{ estado }]) =>
          `En ${sinMemoria(estado)}. La memoria trabaja en los cuatro ciclos de buscar, en los dos que traen un dato y en el que guarda el resultado. De los demás, en dos trabaja la ALU y en tres nadie hace nada.`,
      },
      fotogramas: [0, 1, 2, 3],
    },
    {
      id: 'siete-por-tres',
      titulo: 'Multiplicar sin saber multiplicar',
      invitacion:
        'El programa suma 7 tantas veces como diga la celda 15. Busca la orden que decide si se da otra vuelta.',
      configuracion: { memoria: SIETE_POR_TRES },
      horizonte: 100,
      fotogramas: [0, 21, 24],
    },
    {
      id: 'sumar-una-lista',
      titulo: 'Un programa que se cambia a sí mismo',
      invitacion: 'Suma los números que hay desde la celda 10 hasta un cero. No pierdas de vista la celda 0.',
      configuracion: { memoria: SUMAR_LISTA },
      horizonte: 200,
      prediccion: {
        segun: 'esta-historia',
        pregunta: '¿Qué orden hay en la celda 0 cuando la máquina se para?',
        opciones: PRIMERA_ORDEN,
        correcta: ([{ estado }]) => PRIMERA_ORDEN.findIndex((orden) => orden === primeraOrden(estado)),
        explicacion: ([{ estado }]) =>
          `Queda ${primeraOrden(estado)}, y la suma, ${estado.maquina.memoria[9] ?? 0}, está en la celda 9. En cada vuelta el programa trae su primera orden como si fuera un dato, le suma 1 y la vuelve a guardar, y con eso la siguiente vuelta mira una celda más allá.`,
      },
      fotogramas: [0, 21, 24],
    },
    {
      id: 'sin-el-cero',
      titulo: 'La lista no acaba en cero',
      invitacion:
        'Es el mismo programa, con un 7 en la celda 15 en lugar del 0. Mira qué le pasa a la celda 0 al acabar la lista.',
      configuracion: { memoria: SUMAR_LISTA.with(15, 7) },
      comparar: {
        rotulos: ['Con un 7 al final', 'Con un 0 al final'],
        configuracion: { memoria: SUMAR_LISTA },
      },
      horizonte: 600,
      prediccion: {
        segun: 'las-dos-historias',
        hastaElHorizonte: true,
        pregunta: '¿Qué hace la máquina si no encuentra el cero?',
        opciones: [
          'Suma también el 7 y se para',
          'Se para al llegar a una orden que no existe',
          'Se escribe encima de su propio programa y no se para',
        ],
        correcta: ([sinCero]) => {
          if (!sinCero.terminada) return 2;
          return sinCero.estado.maquina.motivo === 'codigo' ? 1 : 0;
        },
        explicacion: ([sinCero, conCero]) =>
          `Con el cero acaba en ${conCero.estado.maquina.ciclo} ciclos. Sin él, la orden de la celda 0 pasa de LOAD 15 a STORE 0, porque 31 más 1 son 32. Desde ahí el programa va guardando números encima de sus órdenes, y después de ${sinCero.estado.maquina.ciclo} ciclos en la celda 0 hay ${primeraOrden(sinCero.estado)}. No se parará nunca: desde la orden 92 da vueltas a las mismas ocho, y cada vuelta la deja exactamente como estaba.`,
      },
      fotogramas: [0, 141, 180],
    },
  ],
};

export default registrar(mesaDeLaCpuMinima);
