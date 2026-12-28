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
    'En el modo 13h la tarjeta elige el plano ella sola, y desde el programa no se ven ni los planos ni el Map Mask.',
    'Faltan la paleta de 16 colores, que aquí no se usa, y los registros que fijan cuántas líneas hay y cuánto dura cada una.',
  ],
  fuentes: [abrash('caps. 23, 33, 47 y 48')],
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
          pasa: 'Tarda unos 300 ns en el bus de un PC de entonces, aunque el procesador sea rápido.',
          cita: abrash('cap. 45, «VGA Access Times»'),
        },
        {
          cuando: 'Lee un byte',
          pasa: 'Tarda más, alrededor de un microsegundo, y los cuatro bytes de esa dirección se quedan en los latches.',
          cita: abrash('cap. 48'),
          recorrido: 'copiar-cuatro',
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
      cita: abrash('cap. 23'),
    },
    {
      id: 'registros',
      padre: null,
      nombre: 'Los registros',
      categoria: 'implementacion',
      queEs: 'Bytes que dan órdenes a la tarjeta. Se escriben con `OUT` y no con una escritura corriente.',
      porQue: 'Hace falta decirle qué hacer con lo que se escribe, y desde dónde leer la imagen.',
      sinElla: 'La tarjeta trabajaría siempre de la misma manera.',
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
        { cuando: 'Vale 1111', pasa: 'Un byte pinta cuatro píxeles seguidos del mismo color.' },
      ],
      cita: abrash('cap. 47, «Hardware Assist from an Unexpected Quarter»'),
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
      cita: abrash('cap. 48'),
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
          cuando: 'Cambia a media imagen',
          pasa: 'No pasa nada hasta la siguiente. La tarjeta la copia una vez por imagen.',
        },
        {
          cuando: 'El sincronismo cae entre los dos bytes',
          pasa: 'La tarjeta coge medio número viejo y medio nuevo, y la imagen pega un salto.',
        },
      ],
      cita: abrash('cap. 23, «Page Flipping»'),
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
      cita: abrash('cap. 23'),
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
      cita: abrash('cap. 47'),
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
      cita: abrash('cap. 47'),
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
        },
      ],
      cita: abrash('cap. 48'),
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
        },
      ],
      termino: 'bufer-de-fotograma',
      cita: abrash('cap. 23'),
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
      cita: abrash('cap. 34'),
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
        { pieza: 'map-mask', texto: 'Un `OUT` pone 0100, un 1 en el bit del plano 2.' },
        { pieza: 'ventana', texto: 'Se escribe el byte en la dirección 1 de la ventana.' },
        { pieza: 'direccion', texto: 'De los cuatro bytes que hay en esa dirección cambia uno.' },
        {
          pieza: 'lector',
          texto:
            'Cuando la lectura llega a la dirección 1 saca los píxeles del 4 al 7, y el tercero es el nuevo.',
        },
      ],
    },
    {
      id: 'copiar-cuatro',
      titulo: 'Copiar cuatro píxeles de un sitio a otro',
      pasos: [
        { pieza: 'bit-mask', texto: 'Se pone a 0 una vez, antes de empezar.' },
        {
          pieza: 'procesador',
          texto: 'Lee un byte en la dirección de origen. El valor que le llega no le sirve para nada.',
        },
        { pieza: 'latches', texto: 'Se han quedado los cuatro bytes de esa dirección.' },
        { pieza: 'procesador', texto: 'Escribe cualquier cosa en la dirección de destino.' },
        {
          pieza: 'plano',
          texto:
            'Cada plano guarda lo que había en su latch. Los cuatro píxeles se han movido sin salir de la tarjeta.',
        },
      ],
    },
    {
      id: 'hasta-el-color',
      titulo: 'De un número a un color',
      pasos: [
        { pieza: 'lector', texto: 'Saca un 4 de la memoria.' },
        { pieza: 'dac', texto: 'El 4 es un número de casilla.' },
        { pieza: 'casilla', texto: 'En la casilla 4 hay 63 de rojo, 0 de verde y 0 de azul.' },
        { pieza: 'monitor', texto: 'Se ve un punto rojo. Con otra paleta, ese mismo 4 sería verde.' },
      ],
    },
  ],
};

export default lamina;
