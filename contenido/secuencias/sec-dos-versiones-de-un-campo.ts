import type { Secuencia } from '#dominio/explicaciones/secuencia.ts';

const secuencia: Secuencia = {
  id: 'sec-dos-versiones-de-un-campo',
  titulo: 'Cambiar una fuerza y arrepentirse',
  unidadDeTiempo: null,
  participantes: [
    {
      id: 'editor',
      nombre: 'El editor',
      queEs: 'Tiene el historial, que es un vector de campos. El último es el que se está viendo.',
    },
    {
      id: 'antes',
      nombre: 'La versión de antes',
      queEs: 'Un vector con veinte punteros.',
    },
    {
      id: 'ahora',
      nombre: 'La versión de ahora',
      queEs: 'Otro vector con veinte punteros.',
    },
    {
      id: 'mapa',
      nombre: 'El mapa de la fuerza 7',
      queEs:
        'Las fuerzas van de la 0 a la 19, y esta lleva 32 KB de flechas. Está una sola vez en la memoria.',
    },
  ],
  intercambios: [
    {
      id: 'apunta',
      de: 'editor',
      a: 'ahora',
      sale: 1,
      llega: 2,
      texto: 'apunta',
      explicacion: 'Se copia el vector de punteros. Son 336 bytes.',
    },
    {
      id: 'uno-mas',
      de: 'ahora',
      a: 'mapa',
      sale: 2,
      llega: 3,
      texto: 'un dueño más',
      explicacion: 'La copia de cada puntero suma uno a la cuenta de su mapa. Ahora tiene dos dueños.',
    },
    {
      id: 'cambia',
      de: 'editor',
      a: 'ahora',
      sale: 4,
      llega: 5,
      texto: 'h.back()[7] = Peso{}',
      explicacion:
        'Se crea una fuerza nueva, de 48 bytes con sus cuentas, y el puntero de la casilla 7 pasa a ella.',
    },
    {
      id: 'uno-menos',
      de: 'ahora',
      a: 'mapa',
      sale: 5,
      llega: 6,
      texto: 'un dueño menos',
      explicacion: 'Queda uno, que es la versión de antes, y por eso el mapa no se borra.',
    },
    {
      id: 'mira',
      de: 'antes',
      a: 'mapa',
      sale: 7,
      llega: 8,
      texto: 'en({3, 3})',
      explicacion: 'La versión de antes sigue preguntando a su mapa, y contesta lo mismo que siempre.',
    },
    {
      id: 'deshaz',
      de: 'editor',
      a: 'ahora',
      sale: 9,
      llega: 10,
      texto: 'deshaz',
      explicacion:
        'Se tira el último campo. Con él se van el vector y la fuerza que solo tenía él, 384 bytes.',
    },
  ],
  actividades: [
    {
      id: 'vive-ahora',
      de: 'ahora',
      desde: 2,
      hasta: 10,
      texto: 'Existe',
      explicacion: 'Desde que se apunta hasta que se deshace. Las otras diecinueve fuerzas no se han tocado.',
      espera: false,
    },
    {
      id: 'con-dos',
      de: 'mapa',
      desde: 3,
      hasta: 6,
      texto: 'Lo comparten dos',
      explicacion: 'Nadie lo puede cambiar, así que ninguna de las dos versiones nota que existe la otra.',
      espera: false,
    },
  ],
  citas: [{ recurso: '07-paper-2017-sean-parent-runtime-polymorphism', lugar: 'pp. 298 a 303' }],
};

export default secuencia;
