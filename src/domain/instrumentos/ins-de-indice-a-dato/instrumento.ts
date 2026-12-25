import { registrar } from '#dominio/laboratorios/nucleo/motor.ts';
import type { Mesa } from '#dominio/laboratorios/nucleo/motor.ts';
import { cuentaDe, motor } from './motor.ts';
import type { Accion, Configuracion, Estado, Suceso } from './motor.ts';

const guia = (lugar: string) => ({ recurso: '17-2026-nvidia-cuda-programming-guide-13-5', lugar });

/** La tabla del ejemplo del capítulo. Se sigue la última casilla. */
export const TABLA: Configuracion = {
  datos: [10, 6],
  bloque: [4, 4],
  redondea: true,
  casilla: [9, 5],
  semilla: 2026,
};
const LISTA: Configuracion = {
  datos: [1000, 1],
  bloque: [256, 1],
  redondea: false,
  casilla: null,
  semilla: 2026,
};
export const IMAGEN: Configuracion = { ...TABLA, datos: [100, 50], bloque: [16, 16], casilla: [70, 24] };

export const mesaDeLosIndices: Mesa<Configuracion, Estado, Accion, Suceso> = {
  ficha: {
    id: 'ins-de-indice-a-dato',
    titulo: 'Qué dato le toca a cada hilo',
    resumen:
      'Una rejilla de bloques encima de una tabla, los hilos que se quedan fuera y el sitio de la memoria de cada casilla.',
    representa: [
      'Que cada hilo sabe su bloque y su número dentro de él, y que con los dos calcula su casilla.',
      'Que se lanzan bloques enteros, y que los hilos que caen fuera de la tabla tienen que retirarse solos.',
      'Que los bloques pueden entrar en cualquier orden. El de aquí está barajado.',
      'Que la tabla se guarda por filas, una detrás de otra.',
    ],
    omite: [
      'Cuántos bloques caben a la vez en la tarjeta. Aquí entran de uno en uno, y en una de verdad, muchos a la vez.',
      'Lo que tarda cada cosa.',
      'La tercera dimensión, `.z`, con la que se hace lo mismo.',
    ],
    fuentes: [guia('§1.2.2.1'), guia('§2.1.2.3')],
  },
  motor,
  escenarios: [
    {
      id: 'tabla-de-10-por-6',
      titulo: 'Una tabla con bloques encima',
      invitacion:
        'Es la del ejemplo, 10 columnas y 6 filas con bloques de 4 por 4. Cambia los tamaños y mira cuántos hilos se quedan sin casilla.',
      configuracion: TABLA,
      horizonte: 64,
      fotogramas: [0, 3, 6],
    },
    {
      id: 'mil-numeros',
      titulo: 'Mil números de 256 en 256',
      invitacion:
        'A la izquierda, los bloques salen de dividir sin más. A la derecha se suma 255 antes, para redondear hacia arriba.',
      configuracion: LISTA,
      comparar: { rotulos: ['Sin redondear', 'Redondeando'], configuracion: { ...LISTA, redondea: true } },
      horizonte: 4,
      fotogramas: [0, 2, 3],
      prediccion: {
        segun: 'las-dos-historias',
        pregunta: '¿Cuántos hilos se quedan sin número cuando se redondea hacia arriba?',
        opciones: ['Ninguno', '24', '232'],
        correcta: ([, { estado }]) => [0, 24, 232].indexOf(cuentaDe(estado).sobran),
        explicacion: ([primera, { estado }]) =>
          `Entran ${String(estado.orden.length)} bloques, que son 1024 hilos para 1000 números, y sobran ${String(cuentaDe(estado).sobran)}. En la otra no sobra ninguno, y son ${String(1000 - cuentaDe(primera.estado).escritas)} los números que se quedan sin hilo.`,
      },
    },
    {
      id: 'imagen-de-100-por-50',
      titulo: 'Una imagen de 100 por 50',
      invitacion:
        'Cada hilo calcula un punto de la imagen. Elige una columna y una fila, y mira quién la escribe y en qué sitio de la memoria.',
      configuracion: IMAGEN,
      horizonte: 28,
      fotogramas: [0, 12, 28],
    },
  ],
};

export default registrar(mesaDeLosIndices);
