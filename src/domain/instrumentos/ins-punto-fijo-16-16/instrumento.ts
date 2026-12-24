import { registrar } from '#dominio/laboratorios/nucleo/motor.ts';
import type { Mesa } from '#dominio/laboratorios/nucleo/motor.ts';
import { leer } from './fijo.ts';
import { motor } from './motor.ts';
import type { Accion, Configuracion, Estado, Suceso } from './motor.ts';
import { conPunto, enDecimal } from './relato.ts';

const leido = ({ resultado }: Estado): string =>
  resultado === null ? 'nada' : enDecimal(leer(BigInt(resultado)));

const EN_32 = ['3,375, igual que con 64', '0,375', '−0,625', '0'] as const;
const CIEN_DECIMAS = ['10', '9,999…', '10,001…'] as const;

export const mesaDelPuntoFijo: Mesa<Configuracion, Estado, Accion, Suceso> = {
  ficha: {
    id: 'ins-punto-fijo-16-16',
    titulo: 'Decimales hechos con enteros',
    resumen:
      'Dos números 16.16 con sus 32 bits a la vista. Se suman, se multiplican o se dividen movimiento a movimiento, y se ve dónde está la coma y qué se pierde.',
    representa: [
      'Un número se guarda multiplicado por 65\u202F536, sin lo que no llega a un paso.',
      'El producto de dos lleva 32 bits de fracción, y hay que correrlo 16 lugares.',
      'Antes de dividir se corre el primero al revés, para que al cociente le queden 16.',
    ],
    omite: [
      'En C, si un producto con signo no cabe en 32 bits el resultado no está definido. Aquí se queda con los bits de abajo, que es lo que hacen las máquinas.',
      'No se cuentan los ciclos. En un 386, multiplicar y dividir cuestan mucho más que sumar.',
      'Los bits se enseñan de cuatro en cuatro.',
    ],
    fuentes: [
      { recurso: 'id-software-1997-linuxdoom-1-10', lugar: 'm_fixed.c, FixedMul' },
      { recurso: 'intel-1986-80386-programmers-reference-manual', lugar: 'cap. 17, IMUL, IDIV y SHRD' },
    ],
  },
  motor,
  escenarios: [
    {
      id: 'el-producto',
      titulo: 'Multiplicar y volver a poner la coma',
      invitacion:
        'Uno y medio por dos y cuarto. Sigue la línea gruesa, que es la coma, y mira a dónde se va al multiplicar y cómo vuelve.',
      configuracion: { operacion: 'producto', a: '1,5', b: '2,25', ancho: 64 },
      horizonte: 3,
      fotogramas: [0, 1, 2, 3],
    },
    {
      id: 'sin-sitio',
      titulo: 'Si en medio solo caben 32 bits',
      invitacion:
        'La misma cuenta dos veces. A la derecha, el producto de los dos enteros se guarda en 32 bits, como sale en C si nadie pone `int64_t`.',
      configuracion: { operacion: 'producto', a: '1,5', b: '2,25', ancho: 64 },
      comparar: {
        rotulos: ['Con 64 bits', 'Con 32 bits'],
        configuracion: { operacion: 'producto', a: '1,5', b: '2,25', ancho: 32 },
      },
      horizonte: 3,
      prediccion: {
        segun: 'las-dos-historias',
        pregunta: '¿Cuánto sale en la de la derecha?',
        opciones: EN_32,
        correcta: ([ancha, estrecha]) => {
          const sale = leido(estrecha.estado);
          return sale === leido(ancha.estado) ? 0 : EN_32.findIndex((una) => una === sale);
        },
        explicacion: ([ancha, estrecha]) =>
          `${leido(estrecha.estado)}. El producto lleva 32 bits de fracción, así que en 32 bits no queda sitio para la parte entera. Se ha ido el 3 de ${leido(ancha.estado)}, y nadie avisa.`,
      },
      fotogramas: [0, 1, 2, 3],
    },
    {
      id: 'cien-decimas',
      titulo: 'Cien veces una décima',
      invitacion: 'Se guarda 0,1, que no cae justo en ningún paso, y se multiplica por cien.',
      configuracion: { operacion: 'producto', a: '0,1', b: '100', ancho: 64 },
      horizonte: 3,
      prediccion: {
        segun: 'esta-historia',
        pregunta: '¿Cuánto da 0,1 por 100?',
        opciones: CIEN_DECIMAS,
        correcta: ([{ estado }]) => {
          const pasos = (estado.resultado ?? 0) - 655_360;
          return pasos === 0 ? 0 : pasos < 0 ? 1 : 2;
        },
        explicacion: ([{ estado }]) =>
          `${conPunto(leido(estado))} Al guardar 0,1 se perdieron seis décimas de paso, y multiplicar por cien las multiplica también.`,
      },
      fotogramas: [0, 1, 2, 3],
    },
    {
      id: 'la-division',
      titulo: 'Dividir al revés',
      invitacion:
        'Uno entre tres. Aquí primero se corren los bits y después se divide. Prueba a sumarle un paso a uno de los dos y mira si cambia el resultado.',
      configuracion: { operacion: 'division', a: '1', b: '3', ancho: 64 },
      horizonte: 3,
      fotogramas: [0, 1, 2, 3],
    },
    {
      id: 'libre',
      titulo: 'A tu manera',
      invitacion:
        'Escribe los dos números y elige la operación. Cabe cualquiera entre −32\u202F768 y 32\u202F767.',
      configuracion: { operacion: 'producto', a: '3,1416', b: '2', ancho: 64 },
      horizonte: 3,
      fotogramas: [0, 1, 2, 3],
    },
  ],
};

export default registrar(mesaDelPuntoFijo);
