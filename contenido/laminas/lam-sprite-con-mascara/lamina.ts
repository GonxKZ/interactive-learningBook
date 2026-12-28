import type { Lamina } from '#dominio/anatomia/lamina.ts';

const abrash = (lugar: string) => ({
  recurso: '15_lib_1997_abrash_graphics_programming_black_book_complete',
  lugar,
});

const lamina: Lamina = {
  id: 'lam-sprite-con-mascara',
  titulo: 'Una nave sobre un fondo, píxel a píxel',
  pregunta: '¿Por qué se ve el fondo por las esquinas de la nave si se ha copiado un rectángulo?',
  omite: [
    'La nave y el fondo están hechos para este dibujo. No son de ningún juego.',
    'El programa trabaja siempre con el rectángulo entero. Uno que tenga prisa guarda solo los tramos que se pintan, y entonces no hay máscara que mirar.',
    'No se ve qué pasa si dos sprites se tapan. Gana el que se pinta el último.',
  ],
  fuentes: [
    abrash('cap. 46, «Masked Images»'),
    { recurso: 'id-software-1997-linuxdoom-1-10', lugar: 'v_video.c, V_DrawPatch' },
  ],
  piezas: [
    {
      id: 'fondo',
      padre: null,
      nombre: 'El fondo',
      categoria: 'ilustracion',
      queEs: 'La imagen sobre la que se va a pintar, con lo que ya hubiera en ella.',
      porQue: 'Se ve por los huecos del sprite.',
      sinElla: 'Los huecos enseñarían basura.',
      casos: [{ cuando: 'El sprite se mueve', pasa: 'Hay que volver a pintar el trozo que tapaba.' }],
      cita: abrash('cap. 46'),
    },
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
      porQue: 'El rectángulo tiene que ser rectangular, y las esquinas sobran.',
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
        'En lugar de una segunda rejilla se puede reservar un color. Ocupa la mitad, y ese color deja de servir para dibujar.',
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
      queEs: 'Dos números que dicen dónde cae la esquina de arriba a la izquierda.',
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
      id: 'resultado',
      padre: null,
      nombre: 'La imagen',
      categoria: 'ilustracion',
      queEs: 'El fondo con la nave encima.',
      porQue: 'Es lo que se va a enseñar.',
      sinElla: 'El trabajo no quedaría en ningún sitio.',
    },
    {
      id: 'pintado',
      padre: 'resultado',
      nombre: 'Un píxel pintado',
      categoria: 'ilustracion',
      queEs: 'Aquí ha quedado el número de color de la nave.',
      porQue: 'La máscara tenía un 1.',
      sinElla: 'No se vería la nave.',
    },
    {
      id: 'respetado',
      padre: 'resultado',
      nombre: 'Un píxel respetado',
      categoria: 'ilustracion',
      queEs: 'Aquí sigue el número que había en el fondo. No se ha escrito nada.',
      porQue: 'La máscara tenía un 0.',
      sinElla: 'El fondo desaparecería alrededor de la nave.',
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
      tipo: 'controla',
      desde: 'posicion',
      hacia: 'resultado',
      explicacion: 'Decide sobre qué parte del fondo cae cada píxel del sprite.',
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
      explicacion: 'Lo que había debajo se pierde. Para mover la nave habrá que volver a pintarlo.',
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
        { pieza: 'opaco', texto: 'Es el número 14.' },
        { pieza: 'mascara', texto: 'En su sitio hay un 1.' },
        {
          pieza: 'posicion',
          texto: 'Con la esquina en (40, 24), el píxel (8, 5) de la nave cae en el (48, 29).',
        },
        { pieza: 'pintado', texto: 'Se escribe el 14 encima de lo que hubiera.' },
        { pieza: 'paleta', texto: 'La casilla 14 dice que es amarillo.' },
      ],
    },
    {
      id: 'uno-que-se-salta',
      titulo: 'Un píxel de la esquina',
      pasos: [
        { pieza: 'hueco', texto: 'En el sprite hay un 0, que no quiere decir negro.' },
        { pieza: 'mascara', texto: 'En su sitio hay otro 0.' },
        { pieza: 'respetado', texto: 'No se escribe. En la imagen sigue el número del cielo.' },
      ],
    },
  ],
};

export default lamina;
