import { registrar } from '../../laboratorios/nucleo/motor.ts';
import type { Final, Mesa } from '../../laboratorios/nucleo/motor.ts';
import { balanceDe, legible, recuperadoDe } from './lectura.ts';
import { motor } from './motor.ts';
import type { Accion, Configuracion, Estado, Suceso } from './motor.ts';

const CON_UN_ENORME = '0,5; 0,031; 0,0042; 0,27; 9000; 0,12; 0,018; 0,66';
/** Del tamaño de los gradientes de una red ya entrenada: todos caben en un `float` y ninguno en E4M3. */
const DIMINUTOS = '0,0002; 0,00031; 0,00007; 0,00054';
/** Los mismos que usa `formatos.c`, el programa del capítulo. */
const DEL_PROGRAMA = '0,1; 1000,5; 70000; 0,00000001';

const ceros = ({ estado }: Final<Estado>): number => balanceDe(estado).ceros;
const loQueQueda = ({ estado }: Final<Estado>, lugar: number): string => {
  const valor = recuperadoDe(estado, lugar);
  return valor === null ? '+∞' : legible(valor);
};

export const mesaDeLaPrecision: Mesa<Configuracion, Estado, Accion, Suceso> = {
  ficha: {
    id: 'ins-precision-reducida',
    titulo: 'Guardar con pocos bits',
    resumen:
      'Guarda una lista de valores en un formato de 8 o de 16 bits, con una escala para cada grupo, y mira cuáles se pierden.',
    representa: [
      'Los formatos binary16, bfloat16, E5M2 y E4M3, con su redondeo al más cercano, sus subnormales y su mayor número.',
      'Una escala por grupo que lleva el mayor de sus valores al límite del formato, como en el entrenamiento de DeepSeek-V3.',
      'Lo que pasa sin escala cuando un valor no cabe: un infinito, o un `NaN` en E4M3.',
    ],
    omite: [
      'El redondeo de la escala. Aquí es exacta, y en una GPU es un número de coma flotante más.',
      'El entrenamiento. Que una red aguante estos errores se ha comprobado con experimentos y no sale de esta cuenta.',
      'Las sumas de los productos, que se hacen en un formato más ancho.',
    ],
    fuentes: [
      { recurso: '17-2024-deepseek-v3-fp8-ptx-codesign', lugar: '§3.3, p. 15 a 17' },
      { recurso: '17-2026-nvidia-ptx-isa-9-5', lugar: '§5.2.3' },
      { recurso: '17-2020-nvidia-ampere-a100-whitepaper', lugar: 'p. 26' },
    ],
  },
  motor,
  escenarios: [
    {
      id: 'un-valor-enorme',
      titulo: 'Un valor enorme en la lista',
      invitacion:
        'Hay un 9000 entre siete valores que no llegan a 1. Mira qué les pasa cuando comparten escala con él y después haz grupos más pequeños.',
      configuracion: { valores: CON_UN_ENORME, formato: 'e4m3', escalar: true, deCuantos: 8 },
      horizonte: 10,
      fotogramas: [0, 1, 4, 10],
    },
    {
      id: 'dos-grupos',
      titulo: 'Un grupo o dos',
      invitacion: 'Los mismos ocho valores. A la derecha, los cuatro primeros tienen su propia escala.',
      configuracion: { valores: CON_UN_ENORME, formato: 'e4m3', escalar: true, deCuantos: 8 },
      comparar: {
        rotulos: ['Un grupo de ocho', 'Dos grupos de cuatro'],
        configuracion: { valores: CON_UN_ENORME, formato: 'e4m3', escalar: true, deCuantos: 4 },
      },
      horizonte: 10,
      fotogramas: [0, 5, 10],
      prediccion: {
        segun: 'las-dos-historias',
        pregunta: '¿Cuántos valores se convierten en 0 con un grupo y cuántos con dos?',
        opciones: ['Dos con un grupo y uno con dos', 'Dos en los dos casos', 'Ninguno en ningún caso'],
        correcta: ([uno, dos]) => (ceros(uno) === 0 ? 2 : ceros(uno) === ceros(dos) ? 1 : 0),
        explicacion: ([uno, dos]) =>
          `Con un grupo son ${String(ceros(uno))} y con dos, ${String(ceros(dos))}. El 9000 ya solo estropea a los que van con él. Los otros cuatro tienen una escala que se ajusta a su tamaño.`,
      },
    },
    {
      id: 'sin-escala',
      titulo: 'Valores diminutos, con escala y sin ella',
      invitacion: 'El menor número que hay en E4M3 después del 0 es 0,001953125.',
      configuracion: { valores: DIMINUTOS, formato: 'e4m3', escalar: false, deCuantos: 4 },
      comparar: {
        rotulos: ['Sin escala', 'Con escala'],
        configuracion: { valores: DIMINUTOS, formato: 'e4m3', escalar: true, deCuantos: 4 },
      },
      horizonte: 6,
      fotogramas: [0, 3, 6],
      prediccion: {
        segun: 'las-dos-historias',
        pregunta: '¿Cuántos de los cuatro se convierten en 0 si no hay escala?',
        opciones: ['Ninguno', 'Solo el menor', 'Los cuatro'],
        correcta: ([sin]) => [0, 1, 4].indexOf(ceros(sin)),
        explicacion: ([sin, con]) =>
          `Se pierden ${String(ceros(sin))}, porque ninguno llega a la mitad de ese número. Con escala se convierten en 0 ${String(ceros(con))}, y los bits son los mismos ocho.`,
      },
    },
    {
      id: 'dieciseis-bits',
      titulo: 'Dos maneras de repartir dieciséis bits',
      invitacion:
        'Los cuatro números del programa del capítulo, sin escala. A la izquierda, en binary16. A la derecha, en bfloat16.',
      configuracion: { valores: DEL_PROGRAMA, formato: 'binary16', escalar: false, deCuantos: 4 },
      comparar: {
        rotulos: ['En binary16', 'En bfloat16'],
        configuracion: { valores: DEL_PROGRAMA, formato: 'bfloat16', escalar: false, deCuantos: 4 },
      },
      horizonte: 6,
      fotogramas: [0, 4, 6],
      prediccion: {
        segun: 'las-dos-historias',
        pregunta: '¿Qué queda del 70 000 en cada uno?',
        opciones: ['70 000 en los dos', 'Un infinito y 70 144', '65 504 y 70 144'],
        correcta: ([medio, bf]) => {
          const [uno, otro] = [loQueQueda(medio, 2), loQueQueda(bf, 2)];
          return uno === '+∞' ? 1 : uno === otro ? 0 : 2;
        },
        explicacion: ([medio, bf]) =>
          `En binary16, ${loQueQueda(medio, 2)}, porque su mayor número es el 65\u202f504. En bfloat16 cabe de sobra, pero allí los números van de 512 en 512 y el más cercano es ${loQueQueda(bf, 2)}.`,
      },
    },
    {
      id: 'libre',
      titulo: 'A tu aire',
      invitacion: 'Escribe la lista que quieras y prueba los cuatro formatos, con escala y sin ella.',
      configuracion: { valores: '3,14; −0,002; 120; 0,75', formato: 'e5m2', escalar: true, deCuantos: 2 },
      horizonte: 18,
      fotogramas: [0, 3],
    },
  ],
};

export default registrar(mesaDeLaPrecision);
