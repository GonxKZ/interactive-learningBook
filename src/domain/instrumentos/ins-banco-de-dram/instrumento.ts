import { registrar } from '../../laboratorios/nucleo/motor.ts';
import type { Mesa } from '../../laboratorios/nucleo/motor.ts';
import { escenas } from './escenas.ts';
import { iniciar, reducir, siguiente } from './motor.ts';
import { examinar, invariantes, piezas } from './piezas.ts';
import { comoSeLee, describir, narrar } from './textos.ts';
import type { Accion, Configuracion, Estado, Suceso } from './tipos.ts';

export const mesaDelBanco: Mesa<Configuracion, Estado, Accion, Suceso> = {
  ficha: {
    id: 'ins-banco-de-dram',
    titulo: 'Un banco de DRAM',
    resumen: 'Peticiones que quieren filas del mismo banco, y el búfer en el que solo cabe una.',
    representa: [
      'Abrir una fila, leer una columna y cerrar cuestan cada uno unos 15 ns, los de una DDR3.',
      'Una fila tiene que seguir abierta unos 35 ns para que sus celdas se rellenen. Hasta entonces no se cierra.',
      'Con un búfer por subarray, dos filas de subarrays distintos pueden estar abiertas a la vez.',
      'Cada apertura de una fila golpea a las dos de al lado. A los 139\u202f000 golpes sin que nadie las rellene, pierden un bit.',
    ],
    omite: [
      'Cada petición espera a que termine la anterior. Un banco de verdad encadena las columnas de una misma fila cada 5 ns, sin esperar al dato de la primera, y entonces acertar compensa aún más.',
      'Con un búfer por subarray, pasar de una fila abierta a otra que también lo está cuesta una orden más, que elige cuál manda en las líneas del banco. Aquí no se cuenta.',
      'No cuenta los 5 ns que tardan los 64 bytes en salir del chip, ni el viaje hasta el procesador.',
      'Repasa todas las filas de una vez. Un controlador reparte ese trabajo en 8192 órdenes, para no parar la memoria más de un milisegundo seguido.',
      'El umbral de los golpes es el menor que midieron los autores en los módulos que estudiaron a fondo. En otros hacen falta más, y muchas celdas no fallan nunca.',
      'Los subarrays independientes son la propuesta de un artículo. Una DDR3 corriente tiene los amplificadores, pero solo deja abrir una fila por banco.',
    ],
    fuentes: [
      { recurso: 'kim-mutlu-2012-salp-dram', lugar: '§1, §2.1 y tabla 1, pp. 1-3' },
      { recurso: 'kim-mutlu-2014-rowhammer', lugar: '§2.3, §2.4, §3 y §6.2, pp. 2-3 y 7' },
    ],
  },
  motor: {
    id: 'ins-banco-de-dram',
    iniciar,
    reducir,
    siguiente,
    describir,
    reloj: { momento: ({ momento }) => momento, describir: comoSeLee },
    narrar,
    piezas,
    examinar,
    invariantes,
  },
  escenarios: escenas,
};

export default registrar(mesaDelBanco);
