import type { Lamina } from '#dominio/anatomia/lamina.ts';

const lo = (lugar: string) => ({ recurso: '15_lib_2020_de_vries_learnopengl_complete_book', lugar });
const ab = (lugar: string) => ({
  recurso: '15_lib_1997_abrash_graphics_programming_black_book_complete',
  lugar,
});

const lamina: Lamina = {
  id: 'lam-triangulo-rasterizado',
  titulo: 'Un triángulo encima de una rejilla',
  pregunta: '¿Cómo se sabe qué píxeles son suyos y de qué color es cada uno?',
  omite: [
    'Los circuitos no miran los píxeles de uno en uno. Prueban bloques, y los que se quedan fuera se saltan enteros.',
    'La regla para los puntos que caen justo encima de una arista. En este triángulo no hay ninguno.',
  ],
  fuentes: [lo('cap. 5, p. 27'), ab('cap. 38, «How Do You Fit Polygons Together?»')],
  piezas: [
    {
      id: 'triangulo',
      padre: null,
      nombre: 'El triángulo',
      categoria: 'observacion',
      queEs:
        'Los tres vértices, ya en la pantalla. El rojo está en (8, 14,4), el verde en (2,62, 1,5) y el azul en (11,15, 4,19).',
      porQue: 'Es lo que sale de dividir entre `w`. A partir de aquí todo pasa en un plano.',
      sinElla: 'No habría nada que rellenar.',
      cifras: [
        { nombre: 'Superficie', valor: '47,8 píxeles', categoria: 'observacion' },
        { nombre: 'Píxeles que tapa', valor: '48', categoria: 'observacion' },
      ],
    },
    {
      id: 'enfrente-del-rojo',
      padre: 'triangulo',
      nombre: 'La arista de enfrente del rojo',
      categoria: 'observacion',
      queEs: 'Va del vértice verde al azul.',
      porQue: 'Cuanto más lejos de ella está un punto, más rojo es.',
      sinElla: 'El triángulo quedaría abierto por debajo.',
    },
    {
      id: 'enfrente-del-verde',
      padre: 'triangulo',
      nombre: 'La arista de enfrente del verde',
      categoria: 'observacion',
      queEs: 'Va del vértice azul al rojo.',
      porQue: 'Cuanto más lejos de ella está un punto, más verde es.',
      sinElla: 'Quedaría abierto por la derecha.',
    },
    {
      id: 'enfrente-del-azul',
      padre: 'triangulo',
      nombre: 'La arista de enfrente del azul',
      categoria: 'observacion',
      queEs: 'Va del vértice rojo al verde.',
      porQue: 'Cuanto más lejos de ella está un punto, más azul es.',
      sinElla: 'Quedaría abierto por la izquierda.',
    },
    {
      id: 'rejilla',
      padre: null,
      nombre: 'La rejilla',
      categoria: 'observacion',
      queEs: 'Dieciséis por dieciséis píxeles. De cada uno se mira solo el centro.',
      porQue: 'Un píxel tiene un color, así que está dentro o está fuera.',
      sinElla: 'Habría que decidir qué hacer con medio píxel.',
      casos: [
        {
          cuando: 'Se miran varios puntos de cada píxel',
          pasa: 'Los bordes salen más suaves, y cada punto cuesta su comparación.',
        },
      ],
    },
    {
      id: 'dentro',
      padre: 'rejilla',
      nombre: 'Un píxel de dentro',
      categoria: 'observacion',
      queEs: 'El de la columna 7 y la fila 7. Las tres cuentas dan positivo, 38,06, 26,87 y 30,69.',
      porQue: 'Está a la izquierda de las tres flechas.',
      sinElla: 'No se pintaría.',
      cifras: [
        { nombre: 'Pesos en la pantalla', valor: '0,40, 0,28 y 0,32', categoria: 'observacion' },
        { nombre: 'Con la perspectiva', valor: '0,39, 0,37 y 0,25', categoria: 'observacion' },
      ],
    },
    {
      id: 'fuera',
      padre: 'rejilla',
      nombre: 'Un píxel de fuera',
      categoria: 'observacion',
      queEs: 'El de la columna 10 y la fila 9. La cuenta de enfrente del verde da −10,05.',
      porQue: 'Basta una negativa para saber que no está.',
      sinElla: 'Se pintaría la caja entera que rodea al triángulo.',
    },
    {
      id: 'justo',
      padre: 'rejilla',
      nombre: 'Un píxel por los pelos',
      categoria: 'observacion',
      queEs: 'El de la columna 8 y la fila 11. La cuenta de enfrente del verde da 4,05.',
      porQue: 'Su centro está dentro, aunque casi medio píxel se quede fuera.',
      sinElla: 'Saldría un diente en el borde.',
    },
    {
      id: 'pesos',
      padre: null,
      nombre: 'Los tres pesos',
      categoria: 'observacion',
      queEs: 'Las tres cuentas partidas por el doble de la superficie. Suman 1.',
      porQue: 'Dicen cuánto cuenta cada vértice en ese punto, para el color y para cualquier otra cosa.',
      sinElla: 'Solo se sabría si el píxel está dentro.',
      termino: 'coordenadas-baricentricas',
      cita: lo('cap. 6, pp. 49 y 50'),
    },
    {
      id: 'profundidad',
      padre: 'pesos',
      nombre: 'La profundidad',
      categoria: 'ilustracion',
      queEs: 'Lo que sale de mezclar la de los tres vértices, 0,74, 0,61 y 0,82.',
      porQue: 'Se compara con la guardada en ese píxel. Se puede mezclar sin corregir, porque ya va con 1/z.',
      sinElla: 'No se sabría si hay algo delante.',
      termino: 'bufer-de-profundidad',
    },
    {
      id: 'color',
      padre: 'pesos',
      nombre: 'El color',
      categoria: 'observacion',
      queEs:
        'Lo que sale de mezclar rojo, verde y azul, dividiendo antes cada peso entre la `w` de su vértice.',
      porQue: 'El vértice verde está más cerca, a 2,22 metros, y su peso sube.',
      sinElla: 'El color se repartiría como si el triángulo estuviera pegado al cristal.',
      casos: [{ cuando: 'Se compara con OpenGL', pasa: 'Ningún canal se aparta más de 1 sobre 255.' }],
    },
  ],
  relaciones: [
    { tipo: 'controla', desde: 'enfrente-del-rojo', hacia: 'dentro', explicacion: 'Da 38,06.' },
    { tipo: 'controla', desde: 'enfrente-del-verde', hacia: 'dentro', explicacion: 'Da 26,87.' },
    { tipo: 'controla', desde: 'enfrente-del-azul', hacia: 'dentro', explicacion: 'Da 30,69.' },
    {
      tipo: 'controla',
      desde: 'enfrente-del-verde',
      hacia: 'fuera',
      explicacion: 'Da −10,05, y con eso basta.',
    },
    {
      tipo: 'controla',
      desde: 'enfrente-del-verde',
      hacia: 'justo',
      explicacion: 'Da 4,05. Un poco más arriba sería negativa.',
    },
    { tipo: 'alimenta', desde: 'dentro', hacia: 'pesos', explicacion: '38,06, 26,87 y 30,69 entre 95,62.' },
    { tipo: 'alimenta', desde: 'pesos', hacia: 'profundidad', explicacion: 'Una media con pesos.' },
    { tipo: 'alimenta', desde: 'pesos', hacia: 'color', explicacion: 'Otra media, corregida con la `w`.' },
  ],
  recorridos: [
    {
      id: 'un-pixel-de-dentro',
      titulo: 'El píxel (7, 7)',
      pasos: [
        { pieza: 'enfrente-del-rojo', texto: 'Está a su izquierda.' },
        { pieza: 'enfrente-del-verde', texto: 'También.' },
        { pieza: 'enfrente-del-azul', texto: 'Y también. Es suyo.' },
        { pieza: 'pesos', texto: 'Entre 95,62 salen 0,40, 0,28 y 0,32.' },
        { pieza: 'profundidad', texto: 'Se mezclan 0,74, 0,61 y 0,82.' },
        { pieza: 'color', texto: 'Con la `w`, el verde sube a 0,37 y el azul baja a 0,25.' },
      ],
    },
    {
      id: 'un-pixel-de-fuera',
      titulo: 'El píxel (10, 9)',
      pasos: [
        { pieza: 'enfrente-del-rojo', texto: 'Da positivo.' },
        { pieza: 'enfrente-del-verde', texto: 'Da negativo.' },
        { pieza: 'fuera', texto: 'Ya no hace falta mirar la tercera.' },
      ],
    },
  ],
};

export default lamina;
