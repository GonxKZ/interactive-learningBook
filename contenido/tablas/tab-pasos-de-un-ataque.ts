import type { TablaExplicada, Visto } from '#dominio/explicaciones/tabla.ts';

const SOK = '04-paper-2013-szekeres-sok-2013';
const QUIEN = 'Quién lo estorba';

const tres = (linea: string): Visto => ({ ejemplo: 'dificultar-el-ataque/tres-finales', linea });
const puesto = (linea: string): Visto => ({ ejemplo: 'dificultar-el-ataque/por-puestos', linea });

const tabla: TablaExplicada = {
  id: 'tab-pasos-de-un-ataque',
  filas: [
    {
      id: 'escribir',
      rotulo: 'Un índice o un puntero se sale de su objeto y el programa escribe con él',
      nombre: 'Escribir fuera de sitio',
      causa: 'Es el error del programador. Los demás pasos son lo que alguien puede hacer con él.',
      cuando:
        'El tamaño, el índice o el momento de liberar dependen de algo que manda otro y nadie lo ha mirado.',
      relaciones: [
        {
          con: 'destino',
          explicacion: 'Muchas escrituras de estas caen en un dato cualquiera, y no pasan de ahí.',
        },
      ],
      citas: [{ recurso: SOK, lugar: 'pág. 3, figura 1' }],
      celdas: [
        {
          columna: QUIEN,
          causa:
            'Es el único sitio en el que el error todavía no ha ocurrido. Si se comprueba aquí, no hace falta nada de lo de abajo.',
          casos: [
            {
              cuando: 'El compilador sabe cuánto mide el destino de una copia',
              pasa: 'El programa se para antes de copiar.',
              visto: tres('*** buffer overflow detected ***: terminated'),
            },
            {
              cuando: 'Se escribe con un índice en un array',
              pasa: 'C no lo mira. Este uno ha caído entre las variables de la función que la había llamado.',
              visto: puesto('casillas[8] = 1   vuelve'),
            },
          ],
        },
      ],
    },
    {
      id: 'destino',
      rotulo: 'Lo escrito cae sobre una dirección a la que el programa va a saltar',
      nombre: 'Llegar a una dirección de salto',
      causa:
        'Valen la dirección de vuelta de una función, un puntero a función y la casilla de una función de biblioteca.',
      relaciones: [
        {
          con: 'salto',
          explicacion:
            'Lo que no se puede dejar de solo lectura se comprueba después, en el momento de saltar.',
        },
      ],
      citas: [{ recurso: SOK, lugar: 'pág. 3, figura 1' }],
      celdas: [
        {
          columna: QUIEN,
          causa:
            'El código no se puede escribir, y la tabla de funciones de biblioteca tampoco una vez que el programa ha arrancado. La pila y los datos tienen que poder escribirse.',
          casos: [
            {
              cuando: 'Se escribe en el puesto 7, que es la dirección de vuelta',
              pasa: 'Nada lo impide. La función muere al usarla, porque ahí ya no hay una dirección buena.',
              visto: puesto('casillas[7] = 1   SEGV'),
            },
          ],
        },
      ],
    },
    {
      id: 'valor',
      rotulo: 'El valor que queda es la dirección que le conviene',
      nombre: 'Saber qué dirección escribir',
      causa:
        'Con una dirección cualquiera el programa muere. Para dirigirlo hay que saber dónde está lo que se quiere ejecutar.',
      relaciones: [
        {
          con: 'escribir',
          explicacion:
            'Un error que deje leer de más enseña direcciones, y con una basta para estropear esta defensa.',
        },
      ],
      citas: [{ recurso: SOK, lugar: 'págs. 6 y 8' }],
      celdas: [
        {
          columna: QUIEN,
          causa:
            'Linux coloca la pila, el montón, las bibliotecas y el programa en un sitio distinto cada vez que arranca.',
          casos: [
            {
              cuando: 'Se busca una función de la biblioteca de C',
              pasa: 'Cambian 23 bits de su dirección, así que hay como mucho unos ocho millones de sitios.',
              visto: { ejemplo: 'dificultar-el-ataque/bits', linea: 'puts    00000fffffe00000  23 bits' },
            },
          ],
        },
      ],
    },
    {
      id: 'salto',
      rotulo: 'El programa salta con esa dirección',
      nombre: 'Saltar',
      causa:
        'Pasa cuando la función vuelve o cuando se usa el puntero, que puede ser mucho después de la escritura.',
      relaciones: [
        {
          con: 'valor',
          explicacion:
            'El canario también es un número secreto. Quien puede leer una dirección puede leerlo a él.',
        },
      ],
      citas: [{ recurso: SOK, lugar: 'pág. 12, §VIII.B' }],
      celdas: [
        {
          columna: QUIEN,
          causa:
            'Las tres miran antes de saltar. El canario busca huellas de una escritura, la pila sombra compara con una copia y la vigilancia de destinos pregunta si se puede ir ahí.',
          casos: [
            {
              cuando: 'Un texto largo pasa por encima del canario',
              pasa: 'La función lo nota al terminar y el programa se para.',
              visto: tres('*** stack smashing detected ***: terminated'),
            },
            {
              cuando: 'La escritura salta por encima del canario',
              pasa: 'El canario no ve nada. La copia de la dirección, sí.',
              visto: {
                ejemplo: 'dificultar-el-ataque/pila-aparte',
                linea: 'la dirección de vuelta ha cambiado',
              },
            },
          ],
        },
      ],
    },
    {
      id: 'ejecutar',
      rotulo: 'Lo que hay allí se ejecuta',
      nombre: 'Ejecutar lo que hay allí',
      causa: 'Puede ser código que ha traído quien ataca o código que ya estaba en el programa.',
      relaciones: [
        {
          con: 'valor',
          explicacion:
            'Para usar el código que ya estaba hay que saber dónde está, y eso vuelve a depender del azar.',
        },
      ],
      citas: [{ recurso: SOK, lugar: 'págs. 3 y 6' }],
      celdas: [
        {
          columna: QUIEN,
          causa:
            'Las páginas en las que se puede escribir no tienen permiso para ejecutarse, y lo hace cumplir el procesador.',
          casos: [
            {
              cuando: 'Se miran las zonas de memoria de un programa corriente',
              pasa: 'No hay ninguna en la que se pueda escribir y ejecutar.',
              visto: {
                ejemplo: 'dificultar-el-ataque/codigo-nuevo',
                linea: 'ninguna zona con las dos cosas',
              },
            },
          ],
        },
      ],
    },
  ],
};

export default tabla;
