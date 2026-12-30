import type { Lamina } from '#dominio/anatomia/lamina.ts';

const abrash = (lugar: string) => ({
  recurso: '15_lib_1997_abrash_graphics_programming_black_book_complete',
  lugar,
});

const lamina: Lamina = {
  id: 'lam-memoria-de-video-vga',
  titulo: 'Del byte que escribe el programa al color que se ve',
  pregunta: '¿Por dónde pasa un píxel desde que el programa lo escribe hasta que sale por el monitor?',
  omite: [
    'Es un VGA en modo X. En los modos de 16 colores, los cuatro planos guardan un bit cada uno de cada píxel, y en el de texto, letras.',
    'De los planos se dibujan cuatro direcciones, que son las 16 primeras columnas de una línea. La pantalla enseña una esquina de 16 por 10 puntos, y la de verdad tiene 320 por 240.',
    'Faltan la paleta de 16 colores, que aquí no se usa, y los registros que fijan cuántas líneas hay y cuánto dura cada una.',
  ],
  fuentes: [abrash('caps. 4, 23 a 25, 28, 31 a 34, 45 y 47 a 49')],
  piezas: [
    {
      id: 'procesador',
      padre: null,
      nombre: 'El procesador',
      categoria: 'implementacion',
      queEs:
        'Escribe y lee bytes en unas direcciones que no llevan a la memoria corriente, sino a la tarjeta.',
      porQue: 'Es el único que decide qué hay en la imagen.',
      sinElla: 'La pantalla enseñaría siempre lo mismo.',
      casos: [
        {
          cuando: 'Escribe un byte',
          pasa: 'Tarda como poco 300 ns en el bus de un PC de entonces, aunque el procesador sea rápido.',
          cita: abrash('cap. 45, «VGA Access Times»'),
          recorrido: 'un-pixel',
        },
        {
          cuando: 'Lee un byte',
          pasa: 'Tarda alrededor de un microsegundo, y los cuatro bytes de esa dirección se quedan en los latches.',
          cita: abrash('cap. 45, «VGA Access Times»'),
          recorrido: 'leer-un-pixel',
        },
        {
          cuando: 'La tarjeta está leyendo la imagen',
          pasa: 'Se queda parado hasta que le toca.',
          cita: abrash('cap. 4, «The Display Adapter Cycle-Eater»'),
          recorrido: 'esperar-turno',
        },
      ],
    },
    {
      id: 'ventana',
      padre: null,
      nombre: 'La ventana',
      categoria: 'implementacion',
      queEs: 'Las 65 536 direcciones por las que un programa del PC ve la memoria de la tarjeta.',
      porQue: 'El PC reservó un trozo pequeño de sus direcciones para la pantalla.',
      sinElla: 'El procesador no tendría por dónde llegar a la imagen.',
      ingles: 'display memory window',
      ocupa: { regla: 'direcciones del PC', desde: '0xa0000', hasta: '0xaffff' },
      cifras: [{ nombre: 'Tamaño', valor: '64 KiB', categoria: 'implementacion' }],
      cita: abrash('cap. 23, «Linear Planes and True VGA Modes»'),
    },
    {
      id: 'planos',
      padre: null,
      nombre: 'Los planos',
      categoria: 'implementacion',
      queEs: 'Los 256 KiB de la tarjeta, en cuatro trozos que tienen las mismas direcciones.',
      porQue: 'Son cuatro memorias que trabajan a la vez, y así una sola lectura trae cuatro píxeles.',
      sinElla: 'Con una memoria sola no habría escrituras ni copias de cuatro en cuatro.',
      cabida: [
        { cuantos: 4, de: 'planos' },
        { cuantos: 65536, de: 'bytes' },
      ],
      cifras: [{ nombre: 'En total', valor: '256 KiB', categoria: 'implementacion' }],
      casos: [
        {
          cuando: 'El programa dibuja en lo que se está viendo',
          pasa: 'Media pantalla sale con la imagen vieja y media con la nueva.',
          recorrido: 'dibujar-donde-se-ve',
        },
      ],
      cita: abrash('cap. 23, «Linear Planes and True VGA Modes»'),
    },
    {
      id: 'plano',
      padre: 'planos',
      nombre: 'Un plano',
      categoria: 'implementacion',
      queEs: 'Una memoria de 65 536 bytes. En el modo X guarda una de cada cuatro columnas de la pantalla.',
      porQue:
        'Los píxeles seguidos caen en planos distintos, y por eso se pueden leer o escribir cuatro a la vez.',
      sinElla: 'Faltaría una columna de cada cuatro.',
      familia: { cuantas: 4, seDistinguenPor: 'el resto de dividir la columna entre 4' },
      cita: abrash('cap. 31, «Display Memory Organization in 320x400 Mode»'),
    },
    {
      id: 'direccion',
      padre: 'planos',
      nombre: 'Una dirección',
      categoria: 'implementacion',
      queEs: 'Cuatro bytes, uno en cada plano. Son cuatro píxeles seguidos de la pantalla.',
      porQue: 'Todos responden al mismo número, que es la columna entre 4 más 80 por la línea.',
      sinElla: 'No habría dónde apuntar un grupo de cuatro.',
      cifras: [{ nombre: 'En una línea de 320', valor: '80', categoria: 'implementacion' }],
      casos: [
        {
          cuando: 'Se rellena de la columna 3 a la 13',
          pasa: 'Hacen falta cuatro direcciones, y en la primera y en la última no se escriben todos los planos.',
          recorrido: 'un-tramo',
        },
      ],
      cita: abrash('cap. 47, listado 47.3'),
    },
    {
      id: 'registros',
      padre: null,
      nombre: 'Los registros',
      categoria: 'implementacion',
      queEs: 'Bytes que dan órdenes a la tarjeta. Se escriben con `OUT` y no con una escritura corriente.',
      porQue: 'Hace falta decirle qué hacer con lo que se escribe, y desde dónde leer la imagen.',
      sinElla: 'La tarjeta trabajaría siempre de la misma manera.',
      cifras: [
        {
          nombre: 'Un OUT',
          valor: '0,78 a 2,5 µs',
          categoria: 'implementacion',
          matiz: 'en dos PC con un 486 a 33 MHz',
        },
      ],
      cita: abrash('cap. 45, tabla 45.1'),
    },
    {
      id: 'map-mask',
      padre: 'registros',
      nombre: 'Map Mask',
      categoria: 'implementacion',
      queEs:
        'Cuatro bits, uno por plano. Los que están a 1 dicen en qué planos se guarda la próxima escritura.',
      porQue: 'Los cuatro planos comparten direcciones, y la dirección sola no dice a cuál va el byte.',
      sinElla: 'Cada escritura iría a los cuatro planos, y no se podría pintar un píxel solo.',
      casos: [
        { cuando: 'Vale 0100', pasa: 'Se escribe solo en el plano 2.', recorrido: 'un-pixel' },
        {
          cuando: 'Vale 1111',
          pasa: 'Un byte pinta cuatro píxeles seguidos del mismo color.',
          recorrido: 'cuatro-de-golpe',
        },
        {
          cuando: 'Vale 0000',
          pasa: 'El byte se pierde, y la tarjeta no avisa.',
          recorrido: 'nadie-lo-guarda',
        },
      ],
      cita: abrash('cap. 47, «Hardware Assist from an Unexpected Quarter»'),
    },
    {
      id: 'latches',
      padre: null,
      nombre: 'Los latches',
      categoria: 'implementacion',
      queEs: 'Cuatro registros de un byte, uno por plano, que se llenan con cada lectura.',
      porQue: 'Los cuatro bytes de una dirección ya se han leído, y guardarlos no cuesta nada.',
      sinElla: 'Copiar dentro de la tarjeta sería cuatro veces más trabajo.',
      ingles: 'latch',
      cabida: [{ cuantos: 4, de: 'bytes' }],
      casos: [
        {
          cuando: 'El origen y el destino dan el mismo resto entre 4',
          pasa: 'Cuatro píxeles se copian con una lectura y una escritura.',
          recorrido: 'copiar-cuatro',
        },
        {
          cuando: 'Dan restos distintos',
          pasa: 'No sirven, porque cada latch solo puede escribir en su plano.',
          recorrido: 'restos-distintos',
        },
      ],
      cita: abrash('cap. 48, «Copying Pixel Blocks within Display Memory»'),
    },
    {
      id: 'read-map',
      padre: 'registros',
      nombre: 'Read Map',
      categoria: 'implementacion',
      queEs: 'Un número del 0 al 3. Dice de qué plano es el byte que recibe el procesador cuando lee.',
      porQue: 'Se leen cuatro bytes a la vez y al procesador solo le llega uno.',
      sinElla: 'Solo se podrían leer los píxeles de un plano, siempre el mismo.',
      casos: [
        {
          cuando: 'Vale 2',
          pasa: 'La lectura de la dirección 1 le da el píxel de la columna 6.',
          recorrido: 'leer-un-pixel',
        },
      ],
      cita: abrash('cap. 28, «Read Mode 0»'),
    },
    {
      id: 'bit-mask',
      padre: 'registros',
      nombre: 'Bit Mask',
      categoria: 'implementacion',
      queEs:
        'Ocho bits que dicen, bit a bit, si se guarda lo que manda el procesador o lo que hay en los latches.',
      porQue:
        'Con los ocho a 0, el byte del procesador no cuenta, y la escritura solo sirve para decir la dirección.',
      sinElla: 'No se podría copiar de un sitio a otro de la tarjeta sin traer los píxeles al procesador.',
      casos: [
        {
          cuando: 'Se queda a 0 después de una copia',
          pasa: 'Lo siguiente que se pinta sale con los colores de los latches.',
          recorrido: 'olvidar-el-bit-mask',
        },
      ],
      cita: abrash('cap. 25, «Bit Mask»'),
    },
    {
      id: 'lector',
      padre: null,
      nombre: 'La lectura',
      categoria: 'implementacion',
      queEs:
        'La parte de la tarjeta que recorre la imagen línea a línea, 60 o 70 veces por segundo, y nunca para.',
      porQue: 'El monitor necesita la imagen entera una y otra vez, haya cambiado o no.',
      sinElla: 'El monitor se quedaría sin señal.',
      casos: [
        {
          cuando: 'El programa escribe a la vez',
          pasa: 'Manda lo que encuentre, aunque la imagen esté a medias.',
          recorrido: 'dibujar-donde-se-ve',
        },
        {
          cuando: 'El procesador pide la memoria mientras ella lee',
          pasa: 'Le hace esperar. Un hueco en la imagen se ve, y un programa parado un momento, no.',
          cita: abrash('cap. 4, «The Display Adapter Cycle-Eater»'),
          recorrido: 'esperar-turno',
        },
      ],
      termino: 'bufer-de-fotograma',
      cita: abrash('cap. 23, «Page Flipping»'),
    },
    {
      id: 'inicio',
      padre: 'registros',
      nombre: 'Dirección de inicio',
      categoria: 'implementacion',
      queEs: 'La dirección de los planos en la que empieza la primera línea. Son dos registros de un byte.',
      porQue: 'Cambiarla mueve la imagen entera, o la cambia por otra, sin copiar un solo píxel.',
      sinElla: 'La imagen empezaría siempre en la dirección 0.',
      ingles: 'start address',
      casos: [
        {
          cuando: 'La imagen nueva está dibujada en otra parte de la memoria',
          pasa: 'Se cambia el número y sale entera, de una vez.',
          recorrido: 'cambiar-de-pagina',
        },
        {
          cuando: 'Cambia a media imagen',
          pasa: 'No pasa nada hasta la siguiente. La tarjeta la copia una vez por imagen.',
          recorrido: 'cambiar-el-inicio',
        },
        {
          cuando: 'El sincronismo cae entre los dos bytes',
          pasa: 'La tarjeta coge medio número viejo y medio nuevo, y la imagen pega un salto.',
          recorrido: 'medio-inicio',
        },
      ],
      cita: abrash('cap. 23, «Page Flipping»'),
    },
    {
      id: 'dac',
      padre: null,
      nombre: 'El DAC',
      categoria: 'implementacion',
      queEs:
        'Un chip aparte con una tabla de 256 colores. Recibe números de casilla y manda rojo, verde y azul al monitor.',
      porQue: 'Con un byte por píxel se puede elegir cada color entre 262 144.',
      sinElla: 'El número 7 no querría decir ningún color.',
      ingles: 'digital-to-analog converter',
      cabida: [
        { cuantos: 256, de: 'casillas' },
        { cuantos: 18, de: 'bits' },
      ],
      cifras: [{ nombre: 'Colores distintos', valor: '262 144', categoria: 'implementacion' }],
      casos: [
        {
          cuando: 'Le llega un 4',
          pasa: 'Busca la casilla 4 y manda al monitor lo que haya en ella.',
          recorrido: 'hasta-el-color',
        },
        {
          cuando: 'El programa escribe en él a media imagen',
          pasa: 'Salen puntos sueltos en la pantalla.',
          cita: abrash('cap. 34, «The Heart of the Problem»'),
          recorrido: 'nieve',
        },
      ],
      termino: 'color-indexado',
      cita: abrash('cap. 33, «The DAC»'),
    },
    {
      id: 'casilla',
      padre: 'dac',
      nombre: 'Una casilla',
      categoria: 'implementacion',
      queEs: 'Un color, con seis bits de rojo, seis de verde y seis de azul.',
      porQue: 'Cambiarla cambia a la vez todos los píxeles que llevan su número.',
      sinElla: 'Los píxeles con ese número no tendrían color.',
      familia: { cuantas: 256, seDistinguenPor: 'su número' },
      cifras: [
        {
          nombre: 'Para escribir una',
          valor: '3 OUT',
          categoria: 'implementacion',
          matiz: 'y uno más para decir cuál, si no van seguidas',
        },
      ],
      casos: [
        {
          cuando: 'Se cambia la 4',
          pasa: 'Toda la parte roja de la cometa se vuelve verde, y en los planos no cambia nada.',
          recorrido: 'cambiar-la-casilla',
        },
      ],
      cita: abrash('cap. 34, «Loading the DAC Directly»'),
    },
    {
      id: 'monitor',
      padre: null,
      nombre: 'El monitor',
      categoria: 'implementacion',
      queEs: 'Pinta lo que le llega, línea a línea, de arriba abajo.',
      porQue: 'Es donde se ve la imagen.',
      sinElla: 'No se vería nada.',
    },
  ],
  relaciones: [
    {
      tipo: 'alimenta',
      desde: 'procesador',
      hacia: 'ventana',
      explicacion:
        'Un byte y su dirección. Es un píxel, o cuatro si el Map Mask deja pasar a los cuatro planos.',
    },
    {
      tipo: 'controla',
      desde: 'procesador',
      hacia: 'registros',
      explicacion: 'Con `OUT`, que tarda más que una escritura corriente en la memoria del PC.',
    },
    {
      tipo: 'alimenta',
      desde: 'ventana',
      hacia: 'direccion',
      explicacion: 'Cada dirección de la ventana son cuatro bytes de la tarjeta.',
    },
    {
      tipo: 'controla',
      desde: 'map-mask',
      hacia: 'plano',
      explicacion: 'Un 0 en su bit y el plano no se entera de la escritura.',
    },
    {
      tipo: 'controla',
      desde: 'bit-mask',
      hacia: 'latches',
      explicacion: 'Con todos los bits a 0, lo que se guarda sale de los latches.',
    },
    {
      tipo: 'controla',
      desde: 'read-map',
      hacia: 'latches',
      explicacion: 'Elige cuál de los cuatro bytes le llega al procesador.',
    },
    {
      tipo: 'controla',
      desde: 'inicio',
      hacia: 'lector',
      explicacion: 'Le dice en qué dirección empieza la imagen. Se la copia una vez por imagen.',
    },
    {
      tipo: 'alimenta',
      desde: 'direccion',
      hacia: 'latches',
      explicacion: 'Cada lectura del procesador deja en ellos los cuatro bytes.',
    },
    {
      tipo: 'alimenta',
      desde: 'latches',
      hacia: 'plano',
      explicacion: 'En una escritura, cada latch deja su byte en su propio plano.',
    },
    {
      tipo: 'alimenta',
      desde: 'planos',
      hacia: 'lector',
      explicacion: 'Cuatro píxeles por lectura, uno de cada plano.',
    },
    {
      tipo: 'alimenta',
      desde: 'lector',
      hacia: 'dac',
      explicacion: 'Los números de casilla, uno por píxel, a la velocidad a la que los pide el monitor.',
    },
    {
      tipo: 'traduce',
      desde: 'casilla',
      hacia: 'monitor',
      explicacion: 'Un número de 8 bits sale convertido en tres intensidades.',
    },
    { tipo: 'alimenta', desde: 'dac', hacia: 'monitor', explicacion: 'La señal, ya en rojo, verde y azul.' },
  ],
  recorridos: [
    {
      id: 'un-pixel',
      titulo: 'Pintar el píxel de la columna 6',
      pasos: [
        {
          pieza: 'procesador',
          texto: '6 entre 4 son 1 y sobran 2. Hay que escribir en la dirección 1 y en el plano 2.',
        },
        {
          pieza: 'map-mask',
          texto: 'Un `OUT` pone 0100, con un 1 en el bit del plano 2. Las otras tres barreras se levantan.',
        },
        { pieza: 'ventana', texto: 'El byte, que es un 4, llega a la dirección 1 de la ventana.' },
        {
          pieza: 'direccion',
          texto:
            'De los cuatro bytes que hay en esa dirección cambia uno. En la columna 6 había un 5 y ahora hay un 4.',
        },
        {
          pieza: 'lector',
          texto:
            'Cuando la lectura vuelve a pasar por la dirección 1 saca los píxeles del 4 al 7, y el tercero es el nuevo. Hasta ahora no se veía.',
        },
      ],
    },
    {
      id: 'cuatro-de-golpe',
      titulo: 'Pintar cuatro píxeles con un byte',
      pasos: [
        {
          pieza: 'procesador',
          texto:
            'Las columnas de la 4 a la 7 van a ser rojas. Las cuatro están en la dirección 1, una en cada plano.',
        },
        { pieza: 'map-mask', texto: 'Con 1111 se bajan las cuatro barreras.' },
        { pieza: 'ventana', texto: 'Se escribe un solo byte, un 4, en la dirección 1.' },
        {
          pieza: 'planos',
          texto: 'Lo guardan los cuatro planos, y en la dirección 1 quedan cuatro cuatros.',
        },
        {
          pieza: 'monitor',
          texto:
            'En la imagen siguiente salen cuatro puntos rojos seguidos. De uno en uno habrían sido cuatro escrituras y cuatro cambios del Map Mask.',
        },
      ],
    },
    {
      id: 'nadie-lo-guarda',
      titulo: 'Escribir con las cuatro barreras levantadas',
      pasos: [
        { pieza: 'map-mask', texto: 'El Map Mask vale 0000. Ningún plano escucha.' },
        { pieza: 'ventana', texto: 'El programa escribe un 4 en la dirección 1, como siempre.' },
        {
          pieza: 'planos',
          texto:
            'El byte ha desaparecido y los planos siguen igual. La dirección era buena, y la tarjeta no avisa de nada.',
        },
      ],
    },
    {
      id: 'un-tramo',
      titulo: 'Rellenar de la columna 3 a la 13',
      pasos: [
        {
          pieza: 'procesador',
          texto:
            '3 entre 4 son 0 y sobran 3. 13 entre 4 son 3 y sobra 1. Hay que tocar las direcciones de la 0 a la 3.',
        },
        {
          pieza: 'map-mask',
          texto:
            'De la dirección 0 solo entra la columna 3, que está en el plano 3. La máscara es 1000, y se escribe una vez.',
        },
        {
          pieza: 'map-mask',
          texto: 'La 1 y la 2 entran enteras. Con 1111 son dos escrituras y ocho píxeles.',
        },
        {
          pieza: 'map-mask',
          texto: 'De la 3 entran la columna 12 y la 13, que están en los planos 0 y 1. La máscara es 0011.',
        },
        {
          pieza: 'monitor',
          texto: 'Son once píxeles con cuatro escrituras y tres cambios del Map Mask.',
        },
      ],
    },
    {
      id: 'leer-un-pixel',
      titulo: 'Leer el píxel de la columna 6',
      pasos: [
        {
          pieza: 'procesador',
          texto: 'La cuenta es la de antes: 6 entre 4 son 1 y sobran 2. Dirección 1, plano 2.',
        },
        {
          pieza: 'read-map',
          texto: 'Un `OUT` pone un 2, que es el número del plano. El brazo toca su latch.',
        },
        {
          pieza: 'latches',
          texto:
            'Se lee la dirección 1, y los cuatro latches se llenan a la vez, uno con el byte de cada plano.',
        },
        {
          pieza: 'procesador',
          texto: 'Por el bus llega el del latch 2, que es un 4. Los otros tres se quedan donde están.',
        },
      ],
    },
    {
      id: 'copiar-cuatro',
      titulo: 'Copiar cuatro píxeles de un sitio a otro',
      pasos: [
        {
          pieza: 'bit-mask',
          texto: 'Se ponen a 0 los ocho bits, una vez, antes de empezar. El Map Mask está a 1111.',
        },
        {
          pieza: 'procesador',
          texto: 'Lee un byte en la dirección 1. El valor que le llega no le sirve para nada.',
        },
        { pieza: 'latches', texto: 'Se han quedado los cuatro bytes de esa dirección.' },
        {
          pieza: 'procesador',
          texto: 'Escribe cualquier cosa en la dirección 3. Solo importa la dirección.',
        },
        {
          pieza: 'plano',
          texto:
            'Cada plano guarda lo que había en su latch. Los cuatro píxeles se han movido sin salir de la tarjeta.',
        },
        {
          pieza: 'monitor',
          texto: 'El trozo de la punta de la cometa sale dos veces, en las columnas 4 a 7 y en las 12 a 15.',
        },
      ],
    },
    {
      id: 'restos-distintos',
      titulo: 'Copiar a un sitio que no cuadra',
      pasos: [
        {
          pieza: 'procesador',
          texto:
            'Las columnas de la 4 a la 7 tienen que acabar en las de la 9 a la 12. El 4 no deja resto entre 4, y el 9 deja 1.',
        },
        { pieza: 'latches', texto: 'Se lee la dirección 1 y se llenan los latches, como en la otra copia.' },
        {
          pieza: 'plano',
          texto:
            'Se escribe en la dirección 2, y los cuatro píxeles caen en las columnas de la 8 a la 11, una antes de lo pedido. El latch 0 solo sabe escribir en el plano 0.',
        },
        {
          pieza: 'read-map',
          texto:
            'Empiezas otra vez, ahora de uno en uno. El Read Map dice que se lee del plano 0, y el Map Mask, que se escribe en el 1. La columna 4 ha llegado a la 9.',
        },
        {
          pieza: 'planos',
          texto:
            'Y así los otros tres. El último pasa del plano 3 al 0 de la dirección siguiente, que es la columna 12. Han hecho falta cuatro lecturas y cuatro escrituras.',
        },
      ],
    },
    {
      id: 'olvidar-el-bit-mask',
      titulo: 'Pintar sin devolver el Bit Mask a su sitio',
      pasos: [
        {
          pieza: 'procesador',
          texto:
            'Ha terminado una copia y ahora quiere un punto rojo en la columna 9: dirección 2, plano 1. El Bit Mask sigue a 0.',
        },
        {
          pieza: 'map-mask',
          texto: 'Pone 0010 para escribir solo en el plano 1. Hasta aquí todo está bien.',
        },
        { pieza: 'ventana', texto: 'Manda el 4 a la dirección 2.' },
        {
          pieza: 'latches',
          texto:
            'En la columna 9 aparece un 5, que es lo que quedaba en el latch 1 desde la copia. El 4 no ha contado para nada.',
        },
        {
          pieza: 'bit-mask',
          texto: 'Con los ocho bits a 1 y la misma escritura, en la columna 9 queda el 4 que pedías.',
        },
      ],
    },
    {
      id: 'esperar-turno',
      titulo: 'Escribir cuando la tarjeta está leyendo',
      pasos: [
        {
          pieza: 'ventana',
          texto:
            'El byte para la columna 6 ha llegado. La lectura va por la dirección 0, y la memoria está ocupada.',
        },
        {
          pieza: 'lector',
          texto:
            'La siguiente que le toca a la lectura es la 1, la misma que quiere el programa. Va ella primero, y se lleva los colores de antes.',
        },
        {
          pieza: 'direccion',
          texto: 'Cuando la lectura pasa a la 2 queda un hueco, el byte entra y el procesador sigue.',
        },
        {
          pieza: 'monitor',
          texto: 'El punto rojo no salió en esa imagen. Sale en la siguiente, 16,7 ms después.',
        },
      ],
    },
    {
      id: 'dibujar-donde-se-ve',
      titulo: 'Mover la cometa mientras se está pintando',
      pasos: [
        { pieza: 'monitor', texto: 'El haz ha pintado cinco filas y va a por la sexta.' },
        {
          pieza: 'planos',
          texto: 'En ese momento el programa borra la cometa y la dibuja cuatro columnas más a la derecha.',
        },
        {
          pieza: 'monitor',
          texto:
            'De la sexta fila para abajo la lectura encuentra la nueva. Arriba ya estaba pintada la vieja, y la cometa sale partida.',
        },
        {
          pieza: 'monitor',
          texto: 'La imagen siguiente sale bien. Si la cometa se mueve en todas, en todas hay un corte.',
        },
      ],
    },
    {
      id: 'cambiar-de-pagina',
      titulo: 'Dibujar donde no se ve, y cambiar',
      pasos: [
        {
          pieza: 'lector',
          texto:
            'La lectura va por la imagen que empieza en la 4b00, que no cabe en el dibujo. En la que empieza en la 0 queda una cometa de antes, y no la ve nadie.',
        },
        {
          pieza: 'planos',
          texto: 'El programa la borra y la dibuja en la memoria cuatro columnas más a la derecha.',
        },
        {
          pieza: 'inicio',
          texto:
            'En el monitor no ha cambiado nada. Al terminar, el programa pone un 00 en el byte de arriba. El de abajo ya era 00, así que basta un `OUT`.',
        },
        {
          pieza: 'lector',
          texto: 'El haz acaba la imagen de siempre. La lectura copia el 0000 y se viene a leer aquí.',
        },
        {
          pieza: 'monitor',
          texto: 'La cometa sale entera en su sitio nuevo. No se ha visto a medio borrar ni a medio dibujar.',
        },
      ],
    },
    {
      id: 'cambiar-el-inicio',
      titulo: 'Mover la imagen entera con un número',
      pasos: [
        {
          pieza: 'inicio',
          texto: 'El programa cambia el inicio de 0000 a 0001 cuando el haz va por la mitad de la pantalla.',
        },
        {
          pieza: 'monitor',
          texto:
            'La imagen termina donde siempre. La lectura usa la copia que hizo al empezar, que era 0000.',
        },
        {
          pieza: 'lector',
          texto: 'Al acabar vuelve a copiar el registro, y ahora empieza en la dirección 1.',
        },
        {
          pieza: 'monitor',
          texto:
            'Toda la imagen se ha corrido cuatro columnas a la izquierda, que es lo que hay en una dirección. En los planos no se ha movido ningún byte.',
        },
      ],
    },
    {
      id: 'medio-inicio',
      titulo: 'Un inicio copiado a medias',
      pasos: [
        {
          pieza: 'procesador',
          texto:
            'La imagen nueva está preparada en la dirección 4b00. El programa la quiere ver desde su segunda línea, 80 direcciones más allá: 4b50.',
        },
        { pieza: 'inicio', texto: 'Un `OUT` escribe el byte de arriba, y en los registros queda 4b00.' },
        {
          pieza: 'lector',
          texto: 'Justo ahora termina la imagen, y la lectura copia lo que hay. Se lleva 4b00.',
        },
        { pieza: 'inicio', texto: 'El segundo `OUT` escribe el 50. Llega tarde.' },
        {
          pieza: 'monitor',
          texto: 'La imagen nueva sale entera, pero una línea más abajo de donde tenía que estar.',
        },
        {
          pieza: 'monitor',
          texto: 'En la siguiente la copia ya es 4b50 y todo sube una línea. Lo que se ha visto es un tirón.',
        },
      ],
    },
    {
      id: 'hasta-el-color',
      titulo: 'De un número a un color',
      pasos: [
        {
          pieza: 'lector',
          texto:
            'Lee la dirección 1 y saca 5, 5, 4 y 5. El haz acaba de llegar a la columna 6, y le toca el 4.',
        },
        { pieza: 'dac', texto: 'El 4 es un número de casilla, y el DAC va a buscarla.' },
        { pieza: 'casilla', texto: 'En la casilla 4 hay 63 de rojo, 0 de verde y 0 de azul.' },
        {
          pieza: 'monitor',
          texto: 'Salen tres voltajes, y el punto de la columna 6 se enciende en rojo.',
        },
      ],
    },
    {
      id: 'cambiar-la-casilla',
      titulo: 'Cambiar un color sin tocar los píxeles',
      pasos: [
        { pieza: 'procesador', texto: 'Un `OUT` al puerto 3C8 dice qué casilla va a cambiar, la 4.' },
        {
          pieza: 'casilla',
          texto: 'Tres `OUT` al 3C9 dejan en ella 0 de rojo, 63 de verde y 0 de azul.',
        },
        {
          pieza: 'monitor',
          texto:
            'Desde la fila por la que iba el haz, los cuatros salen verdes. Lo de encima ya estaba pintado de rojo.',
        },
        {
          pieza: 'monitor',
          texto:
            'En la imagen siguiente es verde toda esa mitad de la cometa. En los planos sigue habiendo cuatros, y nadie los ha tocado.',
        },
      ],
    },
    {
      id: 'nieve',
      titulo: 'Escribir la paleta a media imagen',
      pasos: [
        {
          pieza: 'monitor',
          texto: 'El haz va por la séptima fila. El DAC busca un color por cada punto, sin parar.',
        },
        { pieza: 'casilla', texto: 'El programa escribe en la casilla 4 en ese mismo momento.' },
        {
          pieza: 'monitor',
          texto: 'En esa fila salen puntos que no están en los planos. A eso se le llamó nieve.',
        },
        {
          pieza: 'monitor',
          texto:
            'Si el programa espera a que el haz llegue abajo, nadie está usando la tabla. El color cambia y no sale ni un punto.',
        },
      ],
    },
  ],
};

export default lamina;
