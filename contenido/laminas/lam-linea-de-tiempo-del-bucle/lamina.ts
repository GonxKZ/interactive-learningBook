import type { Lamina } from '#dominio/anatomia/lamina.ts';

const fiedler = (lugar: string) => ({ recurso: '15_gui_2004_fiedler_fix_your_timestep', lugar });
const REGLA = '1/2100 de segundo';

const lamina: Lamina = {
  id: 'lam-linea-de-tiempo-del-bucle',
  titulo: 'Una décima de segundo de DOOM a 60 imágenes',
  pregunta: '¿Qué momento del juego se ve en cada imagen, si el mundo cambia 35 veces por segundo?',
  omite: [
    'Todos los fotogramas duran lo mismo. En un ordenador de verdad bailan un poco, y el acumulador baila con ellos.',
    'Calcular un tic y dibujar no cuestan tiempo aquí. Cuando cuestan demasiado empieza la espiral de la muerte.',
    'La imagen tarda además en salir por la pantalla. Ese retraso se suma al que se ve en el dibujo.',
    'El programa no guarda ninguna cinta. Del tiempo que sobra solo guarda cuánto es.',
  ],
  fuentes: [
    fiedler('«Free the physics» y «The final touch»'),
    { recurso: 'id-software-1997-linuxdoom-1-10', lugar: 'doomdef.h, TICRATE' },
  ],
  piezas: [
    {
      id: 'pantalla',
      padre: null,
      nombre: 'La pantalla',
      categoria: 'ilustracion',
      queEs: 'Enseña una imagen cada 1/60 de segundo. De aquí sale el tiempo que se reparte.',
      porQue: 'El ritmo de la pantalla no lo elige el juego. Cambia de un monitor a otro.',
      sinElla: 'No habría nada que dibujar, y el mundo podría avanzar tan deprisa como se calculase.',
      cabida: [{ cuantos: 6, de: 'imágenes' }],
      cifras: [
        { nombre: 'Imágenes por segundo', valor: '60', categoria: 'ilustracion' },
        { nombre: 'Lo que dura una', valor: '35', categoria: 'ilustracion', matiz: 'en 1/2100 de segundo' },
      ],
    },
    {
      id: 'imagen-1',
      padre: 'pantalla',
      nombre: 'Imagen 1',
      categoria: 'ilustracion',
      queEs: 'Mete 35 en el acumulador, y no llega para un tic.',
      porQue: 'Un tic cuesta 60. En la primera imagen el mundo sigue como empezó.',
      ocupa: { regla: REGLA, desde: 0, hasta: 34 },
    },
    {
      id: 'imagen-2',
      padre: 'pantalla',
      nombre: 'Imagen 2',
      categoria: 'ilustracion',
      queEs: 'Con 35 más hay 70. Se da el tic 1 y sobran 10.',
      porQue: 'Es la primera con dos estados entre los que mezclar.',
      sinElla: 'El tic 1 se daría una imagen más tarde.',
      cifras: [{ nombre: 'Fracción de tic', valor: '0,167', categoria: 'ilustracion' }],
      ocupa: { regla: REGLA, desde: 35, hasta: 69 },
    },
    {
      id: 'imagen-3',
      padre: 'pantalla',
      nombre: 'Imagen 3',
      categoria: 'ilustracion',
      queEs: 'Hay 45 y no se da ningún tic. Los dos últimos estados son los mismos que en la anterior.',
      porQue: 'Sin mezclar, repetiría la imagen 2. Como la fracción ha crecido, enseña un momento posterior.',
      cifras: [{ nombre: 'Fracción de tic', valor: '0,75', categoria: 'ilustracion' }],
      ocupa: { regla: REGLA, desde: 70, hasta: 104 },
    },
    {
      id: 'imagen-4',
      padre: 'pantalla',
      nombre: 'Imagen 4',
      categoria: 'ilustracion',
      queEs: 'Hay 80. Se da el tic 2 y sobran 20.',
      porQue: 'El estado del tic 1 pasa a ser el previo.',
      cifras: [{ nombre: 'Fracción de tic', valor: '0,333', categoria: 'ilustracion' }],
      ocupa: { regla: REGLA, desde: 105, hasta: 139 },
    },
    {
      id: 'imagen-5',
      padre: 'pantalla',
      nombre: 'Imagen 5',
      categoria: 'ilustracion',
      queEs: 'Hay 55. Faltan 5 para otro tic, y no se da.',
      porQue: 'Aquí la mezcla casi ha llegado al último estado, con una fracción de 0,917.',
      cifras: [{ nombre: 'Fracción de tic', valor: '0,917', categoria: 'ilustracion' }],
      ocupa: { regla: REGLA, desde: 140, hasta: 174 },
    },
    {
      id: 'imagen-6',
      padre: 'pantalla',
      nombre: 'Imagen 6',
      categoria: 'ilustracion',
      queEs: 'Hay 90. Se da el tic 3 y sobran 30, medio tic.',
      porQue: 'Se dibuja justo a mitad de camino entre el tic 2 y el 3.',
      cifras: [{ nombre: 'Fracción de tic', valor: '0,5', categoria: 'ilustracion' }],
      ocupa: { regla: REGLA, desde: 175, hasta: 209 },
    },
    {
      id: 'acumulador',
      padre: null,
      nombre: 'El acumulador',
      ingles: 'accumulator',
      categoria: 'ilustracion',
      queEs:
        'Guarda el tiempo que ha pasado y que el mundo aún no ha vivido. Aquí es cinta: cada imagen trae 35 y un tic cuesta 60.',
      porQue:
        '35 no cabe un número entero de veces en 60, ni al revés. Lo que sobra tiene que esperar en algún sitio.',
      sinElla: 'Se perdería el resto de cada imagen, y el mundo no llegaría a 35 tics por segundo.',
      cifras: [
        {
          nombre: 'Después de cada imagen',
          valor: '35, 10, 45, 20, 55 y 30',
          categoria: 'ilustracion',
          matiz: 'nunca llega a 60',
        },
      ],
      termino: 'paso-de-tiempo-fijo',
      cita: fiedler('«Free the physics»'),
    },
    {
      id: 'mundo',
      padre: null,
      nombre: 'El mundo',
      categoria: 'ilustracion',
      queEs: 'Cambia 35 veces por segundo, siempre a la misma distancia una vez de otra.',
      porQue: 'Con los pasos iguales, el resultado no depende de la pantalla ni del procesador.',
      sinElla: 'No habría nada que enseñar.',
      cifras: [
        { nombre: 'Tics por segundo', valor: '35', categoria: 'implementacion' },
        { nombre: 'Lo que dura uno', valor: '60', categoria: 'ilustracion', matiz: 'en 1/2100 de segundo' },
      ],
      cita: { recurso: 'id-software-1997-linuxdoom-1-10', lugar: 'doomdef.h, TICRATE' },
    },
    {
      id: 'tic-0',
      padre: 'mundo',
      nombre: 'Al empezar',
      categoria: 'ilustracion',
      queEs: 'El estado del que parte todo. La bola de fuego está en el 0.',
      porQue: 'Hace de estado previo del tic 1.',
      sinElla: 'En las imágenes 2 y 3 no habría con qué mezclar el tic 1.',
    },
    {
      id: 'tic-1',
      padre: 'mundo',
      nombre: 'Tic 1',
      categoria: 'ilustracion',
      queEs: 'El mundo en el momento 60. La bola de fuego está en el 10.',
      porQue: 'Se calcula durante la imagen 2, en cuanto en el acumulador hay 60.',
      sinElla: 'Las imágenes de la 2 a la 5 perderían uno de sus dos estados.',
    },
    {
      id: 'tic-2',
      padre: 'mundo',
      nombre: 'Tic 2',
      categoria: 'ilustracion',
      queEs: 'El mundo en el momento 120. La bola de fuego está en el 20.',
      porQue: 'Se calcula durante la imagen 4.',
      sinElla: 'Desde la imagen 4 se seguiría viendo el tic 1.',
    },
    {
      id: 'tic-3',
      padre: 'mundo',
      nombre: 'Tic 3',
      categoria: 'ilustracion',
      queEs: 'El mundo en el momento 180. La bola de fuego está en el 30.',
      porQue: 'Se calcula durante la imagen 6.',
      sinElla: 'La imagen 6 enseñaría el tic 2 sin mezclar.',
    },
    {
      id: 'lo-que-se-ve',
      padre: null,
      nombre: 'Lo que se ve',
      categoria: 'ilustracion',
      queEs:
        'El momento del juego que enseña cada imagen. Va siempre un tic por detrás del reloj: la bola cae 60 a la izquierda del borde de su monitor.',
      porQue: 'Con un tic de retraso, el momento que toca cae entre dos estados que ya se han calculado.',
      sinElla: 'Se vería el último tic, y la bola tropezaría.',
      cifras: [
        {
          nombre: 'Dónde está la bola',
          valor: '1,67; 7,5; 13,33; 19,17 y 25',
          categoria: 'observacion',
          matiz: 'de la imagen 2 a la 6',
        },
        { nombre: 'Lo que avanza en cada imagen', valor: '5,83', categoria: 'observacion' },
        { nombre: 'Retraso', valor: '28,6 ms', categoria: 'ilustracion' },
      ],
      termino: 'interpolacion-de-estado',
      cita: fiedler('«The final touch»'),
    },
  ],
  relaciones: [
    {
      tipo: 'alimenta',
      desde: 'pantalla',
      hacia: 'acumulador',
      explicacion: 'Cada imagen mete lo que ha durado, 35.',
    },
    {
      tipo: 'alimenta',
      desde: 'acumulador',
      hacia: 'mundo',
      explicacion: 'Cada vez que hay 60 se gastan en un tic.',
    },
    {
      tipo: 'precede',
      desde: 'imagen-1',
      hacia: 'imagen-2',
      explicacion: 'Deja 35 guardados, y sin ellos la imagen 2 no llegaría a 60.',
    },
    {
      tipo: 'controla',
      desde: 'imagen-2',
      hacia: 'tic-1',
      explicacion: 'Con ella se juntan 70 y se da el tic.',
    },
    {
      tipo: 'controla',
      desde: 'imagen-4',
      hacia: 'tic-2',
      explicacion: 'Con ella se juntan 80 y se da el tic.',
    },
    {
      tipo: 'controla',
      desde: 'imagen-6',
      hacia: 'tic-3',
      explicacion: 'Con ella se juntan 90 y se da el tic.',
    },
    {
      tipo: 'precede',
      desde: 'tic-0',
      hacia: 'tic-1',
      explicacion: 'El tic 1 se calcula a partir del estado inicial, que se guarda antes de cambiarlo.',
    },
    {
      tipo: 'precede',
      desde: 'tic-1',
      hacia: 'tic-2',
      explicacion:
        'Cuando se calcula el tic 2, el 1 pasa a ser el estado previo y el inicial ya no hace falta.',
    },
    {
      tipo: 'precede',
      desde: 'tic-2',
      hacia: 'tic-3',
      explicacion: 'Lo mismo otra vez. Nunca se guardan más de dos estados.',
    },
    {
      tipo: 'alimenta',
      desde: 'tic-1',
      hacia: 'imagen-3',
      explicacion:
        'Con una fracción de 0,75, tres cuartas partes de lo que enseña esta imagen son del tic 1.',
    },
    {
      tipo: 'alimenta',
      desde: 'tic-2',
      hacia: 'imagen-5',
      explicacion: 'La mezcla es del 1 y del 2, y está casi entera en el 2.',
    },
    {
      tipo: 'alimenta',
      desde: 'mundo',
      hacia: 'lo-que-se-ve',
      explicacion: 'De él salen los dos estados que se mezclan.',
    },
    {
      tipo: 'controla',
      desde: 'acumulador',
      hacia: 'lo-que-se-ve',
      explicacion: 'Lo que queda, partido entre 60, dice cuánto hay de cada estado.',
    },
  ],
  recorridos: [
    {
      id: 'imagen-sin-tic',
      titulo: 'Una imagen que no estrena tic',
      pasos: [
        {
          pieza: 'acumulador',
          texto: 'En la imagen 2 se juntaron 70. Con 60 se pagó el tic 1, y sobraron 10.',
        },
        { pieza: 'imagen-3', texto: 'La imagen 3 trae otros 35.' },
        { pieza: 'acumulador', texto: 'Hay 45. No llegan a los 60 que cuesta el tic 2.' },
        {
          pieza: 'tic-1',
          texto: 'Los dos últimos estados siguen siendo el del principio y el del tic 1.',
        },
        {
          pieza: 'lo-que-se-ve',
          texto:
            'Los 45 se copian desde el estado previo, y la bola se dibuja donde acaban. Ha pasado de 1,67 a 7,5 sin que el mundo haya cambiado.',
        },
      ],
    },
    {
      id: 'imagen-con-tic',
      titulo: 'Una imagen que estrena tic',
      pasos: [
        { pieza: 'imagen-4', texto: 'La imagen 4 encuentra 45 guardados y trae 35.' },
        { pieza: 'acumulador', texto: 'Son 80. Se cortan 60 para pagar el tic 2 y sobran 20.' },
        { pieza: 'tic-1', texto: 'Antes de calcularlo, el estado del tic 1 se guarda como previo.' },
        { pieza: 'tic-2', texto: 'A partir de él se calcula el tic 2.' },
        {
          pieza: 'lo-que-se-ve',
          texto:
            'Con 20 de 60, la bola queda a un tercio del camino entre los dos, en el 13,33. Son 5,83 más que en la imagen 3, como siempre.',
        },
      ],
    },
  ],
};

export default lamina;
