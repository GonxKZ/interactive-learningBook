import { registrar } from '#dominio/laboratorios/nucleo/motor.ts';
import type { Mesa } from '#dominio/laboratorios/nucleo/motor.ts';
import { motor } from './motor.ts';
import type { Accion, Configuracion, Estado, Suceso } from './motor.ts';
import { aCero, enHexadecimal, marcados } from './trucos.ts';

const ultimo = ({ renglones }: Estado): number => renglones.at(-1) ?? 0;

/** Los bytes de «año» en UTF-8, como los lee un procesador que pone el primero abajo. */
const ANO = 0x6fb1c361;

export const mesaDelTruco: Mesa<Configuracion, Estado, Accion, Suceso> = {
  ficha: {
    id: 'ins-truco-de-bits',
    titulo: 'Un truco, bit a bit',
    resumen:
      'Una palabra de 32 bits y las operaciones de un truco, una debajo de otra. En cada renglón se ven los bits que han cambiado.',
    representa: [
      'Las restas, los desplazamientos y las operaciones lógicas de 32 bits sin signo, que dan la vuelta al pasarse de largo.',
      'Que una resta a los cuatro bytes a la vez pide prestado de un byte al siguiente.',
    ],
    omite: [
      'Las instrucciones que hacen el truco entero, como `blsr`, `blsi` y `lzcnt`. Con ellas, varios de estos renglones son uno.',
      'Lo que tarda cada operación. Casi todas son de un ciclo, y algunas se pueden hacer a la vez.',
    ],
    fuentes: [
      {
        recurso: 'seander-2005-bithacks',
        lugar:
          '«Counting bits set, Brian Kernighan’s way», «Round up to the next highest power of 2» y «Determine if a word has a zero byte»',
      },
      { recurso: 'mit-6172-2018-lec03', lugar: 'pp. 44 y 63' },
    ],
  },
  motor,
  escenarios: [
    {
      id: 'quitar-el-mas-bajo',
      titulo: 'Quitar un 1 o quedarse con él',
      invitacion:
        'Las dos historias empiezan con la misma palabra. Una le quita el 1 de más a la derecha y la otra se queda solo con él.',
      configuracion: { truco: 'quitar', palabra: 0xb40 },
      comparar: {
        rotulos: ['Quitarlo', 'Quedarse con él'],
        configuracion: { truco: 'aislar', palabra: 0xb40 },
      },
      horizonte: 3,
      prediccion: {
        segun: 'las-dos-historias',
        pregunta: '¿Habrá algún bit que sea 1 en los dos resultados?',
        opciones: ['Sí', 'No'],
        correcta: ([{ estado: quitado }, { estado: suelto }]) =>
          (ultimo(quitado) & ultimo(suelto)) === 0 ? 1 : 0,
        explicacion: ([{ estado: quitado }, { estado: suelto }]) =>
          `Salen \`${enHexadecimal(ultimo(quitado))}\` y \`${enHexadecimal(ultimo(suelto))}\`. Lo que le falta a uno es justo lo que tiene el otro, y juntos vuelven a ser \`${enHexadecimal(quitado.palabra)}\`.`,
      },
      fotogramas: [0, 1, 2],
    },
    {
      id: 'siguiente-potencia',
      titulo: 'La siguiente potencia de dos',
      invitacion:
        'La palabra vale 64, que ya es una potencia de dos. Mira cómo el 1 más alto se va copiando hacia la derecha.',
      configuracion: { truco: 'potencia', palabra: 64 },
      horizonte: 7,
      prediccion: {
        segun: 'esta-historia',
        pregunta: '¿En qué número acabará?',
        opciones: ['64', '128', '65'],
        correcta: ([{ estado }]) => ['64', '128', '65'].indexOf(String(ultimo(estado))),
        explicacion: ([{ estado }]) =>
          `Acaba en ${ultimo(estado)}. Al restar 1 al principio, el 1 más alto baja un sitio, y la suma del final lo devuelve al suyo.`,
      },
      fotogramas: [0, 1, 2, 4, 7],
    },
    {
      id: 'un-byte-a-cero',
      titulo: 'Con `~x` y sin él',
      invitacion:
        'Son los cuatro bytes de la palabra «año» en UTF-8, y ninguno vale cero. A un lado, la fórmula entera. Al otro, sin el `~x`.',
      configuracion: { truco: 'byte-a-cero', palabra: ANO },
      comparar: {
        rotulos: ['Con `~x`', 'Sin él'],
        configuracion: { truco: 'sin-el-no', palabra: ANO },
      },
      horizonte: 4,
      prediccion: {
        segun: 'las-dos-historias',
        pregunta: '¿Cuál de las dos dirá que hay un byte a cero?',
        opciones: ['Ninguna', 'Solo la que no lleva `~x`', 'Las dos'],
        correcta: (finales) => finales.filter(({ estado }) => ultimo(estado) !== 0).length,
        explicacion: ([, { estado: sin }]) =>
          `Sin el \`~x\` quedan marcados ${marcados(ultimo(sin)).length} bytes, los dos de la eñe. En UTF-8 valen más de \`80\`, y al restarles 1 siguen teniendo el bit de arriba a 1.`,
      },
      fotogramas: [0, 1, 2, 3, 4],
    },
    {
      id: 'la-marca-de-mas',
      titulo: 'Una marca de más',
      invitacion:
        'En esta palabra hay dos bytes a cero, el 0 y el 3. Al lado del primero hay uno que vale 1. Fíjate en lo que le hace la resta.',
      configuracion: { truco: 'byte-a-cero', palabra: 0x00610100 },
      horizonte: 4,
      prediccion: {
        segun: 'esta-historia',
        pregunta: '¿Cuántos bytes quedarán marcados?',
        opciones: ['Uno', 'Dos', 'Tres'],
        correcta: ([{ estado }]) => marcados(ultimo(estado)).length - 1,
        explicacion: ([{ estado }]) =>
          `Quedan marcados ${marcados(ultimo(estado)).length}, y a cero hay ${aCero(estado.palabra).length}. El byte 0 pidió prestado al 1, que se quedó en \`ff\`. El primero que está marcado, desde la derecha, sí vale cero.`,
      },
      fotogramas: [0, 1, 2, 3, 4],
    },
    {
      id: 'libre',
      titulo: 'Tu palabra',
      invitacion: 'Escribe una palabra de hasta ocho cifras hexadecimales, elige un truco y ve paso a paso.',
      configuracion: { truco: 'potencia', palabra: 37 },
      horizonte: 7,
      fotogramas: [0, 1, 4, 7],
    },
  ],
};

export default registrar(mesaDelTruco);
