import type { TablaExplicada } from '#dominio/explicaciones/tabla.ts';

const ABRASH = '15_lib_1997_abrash_graphics_programming_black_book_complete';

const tabla: TablaExplicada = {
  id: 'tab-que-queda-de-cada-tecnica',
  filas: [
    {
      id: 'color',
      rotulo: 'Color indexado',
      causa: 'Cada píxel guarda un número y el color está aparte, en una tabla de 256.',
      relaciones: [
        {
          con: 'mosaicos',
          explicacion: 'Hacen lo mismo a dos escalas. Un número elige un color aquí y un dibujo entero allí.',
        },
      ],
      celdas: [
        {
          columna: 'Qué faltaba',
          causa:
            'Con tres bytes por píxel, una pantalla de 320 × 200 son 192 000, y por la ventana de un PC solo se ven 65 536. Además, escribirlos lleva el doble de lo que dura una imagen.',
          citas: [{ recurso: ABRASH, lugar: 'caps. 31 y 33' }],
        },
        {
          columna: 'Qué queda hoy',
          causa: 'Cambiar un dato de una tabla en lugar de todos los que lo usan. La memoria ya no obliga.',
          casos: [
            {
              cuando: 'Se rota la paleta',
              pasa: 'El dibujo corre y ninguno de sus 200 píxeles se ha escrito.',
              visto: {
                ejemplo: 'maquinas-de-8-y-16-bits/rio',
                linea: '#.,:-=+*#.,:-=+*#.,:-=+*#.,:-=+*#.,:-=+*',
              },
            },
          ],
        },
      ],
    },
    {
      id: 'modo-x',
      rotulo: 'Modo X',
      causa: 'Los cuatro planos del VGA se tratan por separado, y una escritura puede pintar cuatro píxeles.',
      relaciones: [
        {
          con: 'cambio',
          explicacion:
            'El modo X deja ver los 256 KiB de la tarjeta, y por eso caben las dos páginas que hacen falta.',
        },
      ],
      celdas: [
        {
          columna: 'Qué faltaba',
          causa: 'Cada escritura en la tarjeta tardaba al menos 300 ns, dejara un píxel o cuatro.',
          citas: [{ recurso: ABRASH, lugar: 'caps. 45 y 47' }],
        },
        {
          columna: 'Qué queda hoy',
          causa:
            'Dependía de cómo estaba hecho un circuito. Sin él no hay planos entre los que repartir nada.',
          casos: [
            {
              cuando: 'Se pinta un cuadrado de 64 × 64',
              pasa: 'Bastan 1024 escrituras en lugar de 4096.',
              visto: {
                ejemplo: 'maquinas-de-8-y-16-bits/planos',
                linea: 'los cuatro a la vez 4096 píxeles,    1 OUT, 1024 escrituras',
              },
            },
          ],
        },
      ],
    },
    {
      id: 'mosaicos',
      rotulo: 'Mapa de mosaicos',
      causa: 'El nivel es una tabla de números y un juego de bloques.',
      relaciones: [
        {
          con: 'color',
          explicacion:
            'Los bloques pueden llevar a su vez números de una paleta, y entonces hay dos tablas seguidas.',
        },
      ],
      celdas: [
        {
          columna: 'Qué faltaba',
          causa:
            'Un nivel de veinte pantallas dibujado entero ocupa más de un megabyte. En un Commodore 64 hay 64 KiB para todo.',
        },
        {
          columna: 'Qué queda hoy',
          causa:
            'Si algo se repite, se guarda una vez y se apunta dónde va. Los bosques y las ciudades de un juego de hoy se dibujan así.',
          casos: [
            {
              cuando: 'El nivel mide 80 × 8 casillas',
              pasa: 'Se queda en 112 bytes en lugar de 640.',
              visto: {
                ejemplo: 'maquinas-de-8-y-16-bits/mosaicos',
                linea: 'mapa: 80 bytes. teselas: 32. nivel dibujado: 640',
              },
            },
          ],
        },
      ],
    },
    {
      id: 'cambio',
      rotulo: 'Cambio de página',
      causa: 'Hay dos imágenes en la tarjeta y se cambia cuál se enseña.',
      relaciones: [
        {
          con: 'sucios',
          explicacion:
            'Con rectángulos sucios sobra la segunda página, y a cambio se puede ver un rectángulo a medio copiar.',
        },
      ],
      celdas: [
        {
          columna: 'Qué faltaba',
          causa: 'Que la tarjeta dejara de leer mientras el programa dibuja.',
          citas: [{ recurso: ABRASH, lugar: 'cap. 23' }],
        },
        {
          columna: 'Qué queda hoy',
          causa: 'La pantalla se sigue leyendo línea a línea, sin preguntar si la imagen está acabada.',
          casos: [
            {
              cuando: 'Se espera al sincronismo y se cambia después',
              pasa: 'El programa dibuja encima de lo que se está viendo.',
              visto: {
                ejemplo: 'maquinas-de-8-y-16-bits/pagina',
                linea: 'se ve la 1 y se dibuja en la 1  <- a la vista',
              },
            },
          ],
        },
      ],
    },
    {
      id: 'sucios',
      rotulo: 'Rectángulos sucios',
      causa: 'Se apunta lo que ha cambiado y se copia solo eso.',
      relaciones: [
        {
          con: 'cambio',
          explicacion: 'Las dos quitan el parpadeo. El cambio de página quita también el desgarro.',
        },
      ],
      celdas: [
        {
          columna: 'Qué faltaba',
          causa:
            'Copiar 64 000 bytes a la tarjeta se llevaba dos tercios del fotograma en la mejor y el fotograma entero en una corriente.',
          citas: [{ recurso: ABRASH, lugar: 'cap. 45' }],
        },
        {
          columna: 'Qué queda hoy',
          causa: 'Sigue compensando siempre que de una imagen a la siguiente cambie poco y copiar cueste.',
          casos: [
            {
              cuando: 'Hay veinte sprites',
              pasa: 'Se copia el 9 % de la pantalla.',
              visto: {
                ejemplo: 'maquinas-de-8-y-16-bits/sucios',
                linea: '20 sprites:   5760 bytes por fotograma,  5760 distintos',
              },
            },
            {
              cuando: 'Hay cuatrocientos',
              pasa: 'Se copia más que con la pantalla entera.',
              visto: {
                ejemplo: 'maquinas-de-8-y-16-bits/sucios',
                linea: '400 sprites: 115200 bytes por fotograma, 21960 distintos',
              },
            },
          ],
        },
      ],
    },
    {
      id: 'fija',
      rotulo: 'Coma fija 16.16',
      causa: 'Los decimales se guardan en enteros con la coma siempre en el mismo sitio.',
      relaciones: [
        {
          con: 'modo-x',
          explicacion:
            'Las dos dependían de una pieza del ordenador. Con la coma fija, la pieza que faltaba acabó llegando.',
        },
      ],
      celdas: [
        {
          columna: 'Qué faltaba',
          causa:
            'Un 386 no trae unidad de coma flotante, y hacer un producto con decimales por programa podía tardar cien veces más que con enteros.',
          citas: [{ recurso: ABRASH, lugar: 'cap. 52' }],
        },
        {
          columna: 'Qué queda hoy',
          causa:
            'Hay procesadores pequeños que siguen sin esa unidad. Y con enteros es más fácil conseguir los mismos bits en todas partes.',
          casos: [
            {
              cuando: 'Se compila la misma cuenta para un procesador de hoy',
              pasa: 'La función de los enteros tiene 32 instrucciones que trabajan con ocho números a la vez, y la de los decimales, 6.',
              visto: { ejemplo: 'maquinas-de-8-y-16-bits/hoy', linea: 'en_fija: 32' },
            },
          ],
        },
      ],
    },
  ],
};

export default tabla;
