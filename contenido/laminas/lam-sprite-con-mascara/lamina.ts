import type { Lamina } from '#dominio/anatomia/lamina.ts';

const abrash = (lugar: string) => ({
  recurso: '15_lib_1997_abrash_graphics_programming_black_book_complete',
  lugar,
});
const doom = (lugar: string) => ({ recurso: 'id-software-1997-linuxdoom-1-10', lugar });
const intel = (lugar: string) => ({ recurso: 'intel-1986-80386-programmers-reference-manual', lugar });

const lamina: Lamina = {
  id: 'lam-sprite-con-mascara',
  titulo: 'Una nave sobre un fondo, píxel a píxel',
  pregunta: '¿Por qué se ve el fondo por las esquinas de la nave si se ha copiado un rectángulo?',
  omite: [
    'La nave y el paisaje están hechos para este dibujo. No son de ningún juego.',
    'La imagen es de 30 por 18 para que quepa entera. En una de 320 por 240, las cuentas son las mismas.',
    'Los colores de la paleta son de este dibujo. Cada programa pone los suyos.',
    'La lista de tramos va por filas y con dos números. La de DOOM va por columnas y guarda además en qué fila empieza cada tramo.',
  ],
  fuentes: [
    abrash('cap. 46, «Masked Images»'),
    doom('v_video.c, V_DrawPatch'),
    intel('cap. 17, MOV, CMP, Jcc y REP'),
  ],
  piezas: [
    {
      id: 'sprite',
      padre: null,
      nombre: 'El sprite',
      categoria: 'ilustracion',
      queEs: 'Un rectángulo de 16 × 16 números de color, con una nave dibujada dentro.',
      porQue: 'Los rectángulos son fáciles de guardar y de recorrer, y casi ninguna figura lo es.',
      sinElla: 'No habría nada que pintar.',
      cabida: [
        { cuantos: 16, de: 'filas' },
        { cuantos: 16, de: 'columnas' },
      ],
      termino: 'sprite',
    },
    {
      id: 'opaco',
      padre: 'sprite',
      nombre: 'Un píxel de la nave',
      categoria: 'ilustracion',
      queEs: 'Un número de color que hay que copiar.',
      porQue: 'Es la figura de verdad.',
      sinElla: 'La nave tendría un agujero.',
    },
    {
      id: 'hueco',
      padre: 'sprite',
      nombre: 'Un píxel de fuera',
      categoria: 'ilustracion',
      queEs: 'Un sitio del rectángulo en el que no hay nave.',
      porQue: 'La nave tiene pico y alas, y el rectángulo que la contiene tiene esquinas.',
      sinElla: 'No habría esquinas, y el dibujo habría que guardarlo por tramos.',
      casos: [
        { cuando: 'Se copia sin mirar', pasa: 'Alrededor de la nave sale un marco que tapa el fondo.' },
      ],
    },
    {
      id: 'mascara',
      padre: null,
      nombre: 'La máscara',
      categoria: 'ilustracion',
      queEs: 'Una rejilla del mismo tamaño que el sprite, con un 1 donde se pinta y un 0 donde no.',
      porQue: 'El número de color no dice si el píxel es de la nave.',
      sinElla: 'Se copiaría el rectángulo entero.',
      ingles: 'mask',
      detalle: [
        'En lugar de una segunda rejilla se puede reservar un color. Ocupa menos, y ese color deja de servir para dibujar.',
      ],
      cifras: [
        { nombre: 'Con un bit por píxel', valor: '32 bytes', categoria: 'ilustracion' },
        { nombre: 'Con un byte', valor: '256 bytes', categoria: 'ilustracion' },
      ],
      cita: abrash('cap. 46, «Masked Images»'),
    },
    {
      id: 'posicion',
      padre: null,
      nombre: 'La posición',
      categoria: 'ilustracion',
      queEs: 'Dos números que dicen en qué columna y en qué fila cae la esquina del sprite.',
      porQue: 'El mismo dibujo vale para cualquier sitio.',
      sinElla: 'La nave no se podría mover.',
      casos: [
        {
          cuando: 'Se sale por un borde',
          pasa: 'Se calcula antes qué filas y qué columnas caen dentro, y solo se recorren esas.',
        },
      ],
    },
    {
      id: 'direccion',
      padre: null,
      nombre: 'La cuenta de la dirección',
      categoria: 'ilustracion',
      queEs: 'La fila por el ancho de la imagen, más la columna. Da el número de una casilla.',
      porQue: 'La memoria es una lista, y no tiene filas ni columnas.',
      sinElla: 'No se sabría en qué casilla escribir.',
      casos: [
        {
          cuando: 'La columna pasa del ancho',
          pasa: 'La cuenta sale igual, y da una casilla de la fila de abajo.',
        },
        {
          cuando: 'Se multiplica por otro ancho',
          pasa: 'Cada fila empieza donde no le toca, y el dibujo sale torcido.',
        },
      ],
    },
    {
      id: 'resultado',
      padre: null,
      nombre: 'La imagen',
      categoria: 'ilustracion',
      queEs: 'Una lista de 540 números, 30 por cada fila. Es lo que se va a enseñar.',
      porQue: 'Todo lo que se dibuja acaba siendo un número en una de estas casillas.',
      sinElla: 'El trabajo no quedaría en ningún sitio.',
      cabida: [
        { cuantos: 18, de: 'filas' },
        { cuantos: 30, de: 'columnas' },
      ],
    },
    {
      id: 'pintado',
      padre: 'resultado',
      nombre: 'Un píxel pintado',
      categoria: 'ilustracion',
      queEs: 'Una casilla en la que ha quedado el número de la nave.',
      porQue: 'La máscara tenía un 1.',
      sinElla: 'No se vería la nave.',
    },
    {
      id: 'respetado',
      padre: 'resultado',
      nombre: 'Un píxel respetado',
      categoria: 'ilustracion',
      queEs: 'Una casilla del rectángulo en la que no se ha escrito nada. Sigue el número que hubiera.',
      porQue: 'La máscara tenía un 0.',
      sinElla: 'El fondo desaparecería alrededor de la nave.',
    },
    {
      id: 'fondo',
      padre: 'resultado',
      nombre: 'El fondo',
      categoria: 'ilustracion',
      queEs: 'Lo que hay en la imagen antes de pintar: un cielo, una luna y dos lomas.',
      porQue: 'La nave va encima de algo, y ese algo se ve por los huecos.',
      sinElla: 'Los huecos enseñarían lo que hubiera quedado en la memoria.',
      casos: [{ cuando: 'El sprite se mueve', pasa: 'Hay que volver a pintar el trozo que tapaba.' }],
      cita: abrash('cap. 46'),
    },
    {
      id: 'guardado',
      padre: null,
      nombre: 'Lo que tapa la nave',
      categoria: 'ilustracion',
      queEs: 'Una copia del trozo de imagen que hay debajo del rectángulo, hecha antes de pintar.',
      porQue: 'Pintar borra lo que había, y al mover la nave hace falta.',
      sinElla: 'La nave dejaría un rastro.',
      cifras: [{ nombre: 'Ocupa', valor: '256 bytes', categoria: 'ilustracion' }],
    },
    {
      id: 'tramos',
      padre: null,
      nombre: 'La nave por tramos',
      categoria: 'implementacion',
      queEs: 'La misma nave sin los huecos. En cada fila, dónde empieza, cuántos píxeles son y cuáles.',
      porQue: 'Así no hay que preguntar en cada píxel si se pinta.',
      sinElla: 'Se miraría la máscara 256 veces por cada nave.',
      cabida: [{ cuantos: 16, de: 'tramos' }],
      cita: doom('v_video.c, V_DrawPatch'),
    },
    {
      id: 'paleta',
      padre: null,
      nombre: 'La paleta',
      categoria: 'implementacion',
      queEs: 'La tabla que convierte cada número en un color, camino del monitor.',
      porQue: 'El sprite y el fondo guardan números y no colores, y comparten la tabla.',
      sinElla: 'No se sabría de qué color es cada número.',
      cabida: [{ cuantos: 256, de: 'colores' }],
      termino: 'color-indexado',
      cita: abrash('cap. 33'),
    },
  ],
  relaciones: [
    {
      tipo: 'controla',
      desde: 'mascara',
      hacia: 'opaco',
      explicacion: 'Un 1 en su sitio deja que se copie.',
    },
    { tipo: 'controla', desde: 'mascara', hacia: 'hueco', explicacion: 'Un 0 hace que se salte.' },
    {
      tipo: 'alimenta',
      desde: 'posicion',
      hacia: 'direccion',
      explicacion: 'Se suman la columna y la fila del píxel dentro del sprite.',
    },
    {
      tipo: 'controla',
      desde: 'direccion',
      hacia: 'pintado',
      explicacion: 'Dice en qué casilla se escribe.',
    },
    {
      tipo: 'transforma',
      desde: 'opaco',
      hacia: 'pintado',
      explicacion: 'Se copia tal cual, el mismo número.',
    },
    {
      tipo: 'alimenta',
      desde: 'fondo',
      hacia: 'respetado',
      explicacion: 'El número que ya estaba se queda.',
    },
    {
      tipo: 'invalida',
      desde: 'pintado',
      hacia: 'fondo',
      explicacion: 'Lo que había debajo se pierde.',
    },
    {
      tipo: 'copia',
      desde: 'guardado',
      hacia: 'fondo',
      explicacion: 'Lo copia antes de que la nave lo tape, y luego se devuelve a su sitio.',
    },
    {
      tipo: 'transforma',
      desde: 'sprite',
      hacia: 'tramos',
      explicacion: 'Se hace una sola vez, cuando se prepara el dibujo.',
    },
    {
      tipo: 'traduce',
      desde: 'paleta',
      hacia: 'resultado',
      explicacion: 'Cambiarla cambia los colores de la nave y los del fondo a la vez.',
    },
  ],
  recorridos: [
    {
      id: 'uno-que-se-pinta',
      titulo: 'Un píxel de la nave',
      pasos: [
        { pieza: 'opaco', texto: 'La nave está a medio pintar. Le toca al píxel (8, 5), que es un 14.' },
        { pieza: 'mascara', texto: 'En el mismo sitio de la máscara hay un 1. Se pinta.' },
        {
          pieza: 'posicion',
          texto:
            'La nave está en la columna 6 y la fila 1. Con las suyas, el píxel cae en la columna 14, fila 6.',
        },
        { pieza: 'direccion', texto: 'Seis filas de 30 y 14 más. Es la casilla 194.' },
        { pieza: 'pintado', texto: 'Había un 8, que es cielo. Ahora hay un 14.' },
        { pieza: 'paleta', texto: 'La casilla 14 dice que es amarillo.' },
      ],
    },
    {
      id: 'uno-que-se-salta',
      titulo: 'Un píxel de la esquina',
      pasos: [
        { pieza: 'hueco', texto: 'El primero de todos es la esquina. Ahí el sprite tiene un 0.' },
        { pieza: 'mascara', texto: 'En la máscara hay otro 0, y ese quiere decir que no se toca.' },
        {
          pieza: 'respetado',
          texto: 'No se escribe. Sigue el 15 de la estrella, y la cuenta pasa a la casilla siguiente.',
        },
      ],
    },
    {
      id: 'sin-mascara',
      titulo: 'Copiar sin mirar',
      pasos: [
        { pieza: 'sprite', texto: 'Son 256 números, y 150 de ellos son los ceros de fuera.' },
        { pieza: 'mascara', texto: 'Se quita la máscara. Ahora se copia todo lo que haya.' },
        { pieza: 'resultado', texto: 'La nave sale metida en un cuadrado negro.' },
        {
          pieza: 'respetado',
          texto: 'El 0 de la esquina ha caído encima de la estrella. Donde había un 15 hay un 0.',
        },
        { pieza: 'mascara', texto: 'Con la máscara puesta, la misma copia deja en paz lo de alrededor.' },
      ],
    },
    {
      id: 'cabina-negra',
      titulo: 'Un negro que sí es de la nave',
      pasos: [
        {
          pieza: 'opaco',
          texto: 'Se pone negro el cristal de la cabina. Es un 0, igual que los de fuera.',
        },
        {
          pieza: 'mascara',
          texto: 'La máscara no mira el color. En la cabina tiene un 1, y el negro se pinta.',
        },
        {
          pieza: 'mascara',
          texto:
            'Se quita y se cambia por una regla: donde haya un 0 no se pinta. Para ella, los dos son iguales.',
        },
        { pieza: 'pintado', texto: 'La cabina no se ha pintado. Por el agujero se ve el cielo.' },
      ],
    },
    {
      id: 'rastro',
      titulo: 'Moverla sin borrarla',
      pasos: [
        { pieza: 'guardado', texto: 'Nadie ha guardado lo que hay debajo de la nave.' },
        { pieza: 'posicion', texto: 'Se mueve tres columnas a la derecha: del 6 al 9.' },
        {
          pieza: 'resultado',
          texto: 'Se pinta en el sitio nuevo. Por la izquierda asoma lo que queda de la vieja.',
        },
      ],
    },
    {
      id: 'guardar-y-reponer',
      titulo: 'Guardar lo que va a tapar',
      pasos: [
        { pieza: 'guardado', texto: 'Antes de pintar se copia el trozo de imagen que va a quedar debajo.' },
        { pieza: 'pintado', texto: 'Ahora se puede escribir encima. Lo de debajo está a salvo.' },
        { pieza: 'fondo', texto: 'Para moverla, primero se devuelve el trozo a su sitio.' },
        { pieza: 'guardado', texto: 'Se cambia la posición y se guarda lo que hay en el sitio nuevo.' },
        { pieza: 'resultado', texto: 'Se pinta otra vez. No queda rastro.' },
      ],
    },
    {
      id: 'dos-naves',
      titulo: 'Dos naves que se cruzan',
      pasos: [
        { pieza: 'posicion', texto: 'El mismo sprite en otro sitio: la columna 14 y la fila 2.' },
        { pieza: 'pintado', texto: 'La segunda se pinta después, y su ala tapa el ala de la primera.' },
        {
          pieza: 'respetado',
          texto: 'En su esquina no se escribe, y sigue el 15 que dejó la primera. Para ella, eso es fondo.',
        },
        { pieza: 'resultado', texto: 'Con el orden cambiado, la que queda por encima es la otra.' },
      ],
    },
    {
      id: 'en-mal-orden',
      titulo: 'Reponer en mal orden',
      pasos: [
        {
          pieza: 'guardado',
          texto: 'Lo que se guardó antes de pintar la segunda lleva dentro media nave de la primera.',
        },
        { pieza: 'fondo', texto: 'Se repone primero lo de la primera. En su sitio vuelve el cielo.' },
        {
          pieza: 'resultado',
          texto: 'Se repone lo de la segunda, y con el cielo vuelve la media nave.',
        },
        { pieza: 'guardado', texto: 'Al revés: primero lo de la segunda. La primera queda entera.' },
        { pieza: 'fondo', texto: 'Y después lo de la primera. El cielo queda limpio.' },
      ],
    },
    {
      id: 'por-la-derecha',
      titulo: 'Se sale por la derecha',
      pasos: [
        {
          pieza: 'posicion',
          texto: 'En la columna 20 no cabe. Hasta la columna 29 hay sitio para diez de las dieciséis.',
        },
        {
          pieza: 'direccion',
          texto: 'El píxel (12, 9) iría en la columna 32. La cuenta da 332, que es la fila 11, columna 2.',
        },
        { pieza: 'resultado', texto: 'La punta del ala ha salido por la izquierda, una fila más abajo.' },
        {
          pieza: 'posicion',
          texto: 'Se calcula antes cuántas columnas caben y se recorren solo esas diez.',
        },
      ],
    },
    {
      id: 'otro-ancho',
      titulo: 'Multiplicar por un ancho que no es',
      pasos: [
        {
          pieza: 'direccion',
          texto:
            'Alguien ha puesto un 31, y la imagen es de 30. El píxel de la cabina, que iba a la 194, va ahora a la 200.',
        },
        {
          pieza: 'pintado',
          texto:
            'La primera fila de la nave ha caído una casilla más allá, la segunda, dos, y la de la cabina, seis.',
        },
        {
          pieza: 'resultado',
          texto:
            'En cada fila hay una casilla más de error. La nave sale torcida, y lo que no cabe por la derecha sigue por la izquierda.',
        },
        {
          pieza: 'pintado',
          texto: 'Con el 30, cada fila vuelve a caer justo debajo de la anterior.',
        },
      ],
    },
    {
      id: 'sin-preguntar',
      titulo: 'Copiar por tramos',
      pasos: [
        { pieza: 'mascara', texto: 'La máscara ya no hace falta: los huecos no están en la lista.' },
        { pieza: 'tramos', texto: 'Fila 0: empieza en la columna 7 y son 2. Se copian de una vez.' },
        { pieza: 'tramos', texto: 'Fila 9: empieza en la 3 y son 10. Van diez copias.' },
        { pieza: 'resultado', texto: 'Con dieciséis está entera, y no se ha preguntado por ningún hueco.' },
      ],
    },
    {
      id: 'otro-ocho',
      titulo: 'Cambiar un color de la paleta',
      pasos: [
        { pieza: 'paleta', texto: 'El 8 es el gris del cielo.' },
        { pieza: 'fondo', texto: 'Se le pone naranja y atardece. En la imagen no se ha escrito nada.' },
        {
          pieza: 'sprite',
          texto: 'La nave tiene seis píxeles con un 8, y también se han puesto naranjas.',
        },
      ],
    },
  ],
};

export default lamina;
