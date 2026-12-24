import { definirTermino } from '#dominio/ontologia/termino.ts';

export default definirTermino({
  id: 'puntero-de-peligro',
  nombre: 'puntero de peligro',
  ingles: 'hazard pointer',
  variantes: ['punteros de peligro', 'hazard pointer', 'hazard pointers'],
  necesidad:
    'Un hilo quiere liberar un nodo que acaba de desenganchar y no sabe si otro guardó antes la dirección y la va a usar. El otro tiene que poder decirlo sin pararse a escribir donde escriben todos.',
  definicion:
    'Sitio en el que un solo [[hilo|hilo]] apunta la dirección del objeto que está usando, y que pueden leer todos los demás. Mientras siga ahí, quien haya retirado ese objeto no lo libera.',
  frontera:
    'Protege si estaba puesto antes de que se retirase el objeto. Por eso, después de escribirlo hay que comprobar que el objeto sigue enganchado, y entre las dos cosas tiene que haber una [[valla-de-memoria|valla]].',
  falsosAmigos: [
    {
      palabra: 'puntero colgante',
      idioma: 'es',
      aclaracion:
        'Ese señala a algo que ya no existe. El de peligro es un aviso, y lo que señala sigue existiendo mientras el aviso esté puesto.',
    },
    {
      palabra: 'hazard',
      idioma: 'en',
      aclaracion:
        'En un procesador segmentado es el riesgo de que una instrucción estorbe a otra. Se escribe igual y no tiene nada que ver.',
    },
  ],
  lenguajes: {
    c: {
      como: 'La biblioteca de C no los trae. Están en bibliotecas aparte, como Concurrency Kit, desde 2011.',
    },
    cpp: {
      como: 'C++26 los trae en `<hazard_pointer>`. El objeto hereda de `hazard_pointer_obj_base`, y quien lee lo coge con `protect`.',
      codigo: 'std::hazard_pointer mira = std::make_hazard_pointer();\nTarifas* t = mira.protect(vigente);',
    },
    java: {
      noExiste:
        'No hacen falta, porque el recolector mira las variables de todos los hilos antes de liberar.',
    },
    python: {
      noExiste:
        'El contador de cada objeto ya dice si alguien lo tiene. Lo que no lleva contador, como la tabla de un diccionario, se libera cuando todos los hilos han pasado por un estado de reposo.',
    },
    rust: {
      como: 'No están en la biblioteca estándar. Los llevan dentro bibliotecas como `arc-swap`.',
    },
    cuda: { noExiste: 'Las bibliotecas de CUDA 13.4 no los traen.' },
  },
  vecinos: [
    {
      termino: 'objeto-retirado',
      vinculo: 'presupone',
      explicacion: 'Es lo que se guarda en una lista hasta que nadie lo tenga anunciado.',
    },
    {
      termino: 'conteo-de-referencias',
      vinculo: 'alternativa-a',
      explicacion:
        'Con un contador se sabe cuántos lo tienen y todos escriben en el mismo sitio. Aquí cada uno escribe en el suyo, y quien libera los recorre.',
    },
    {
      termino: 'uso-tras-liberar',
      vinculo: 'se-distingue-de',
      explicacion: 'Es el fallo que evitan.',
    },
  ],
  citas: [
    { recurso: 'wg21-2023-p2530r3', lugar: '§2, p. 4' },
    { recurso: '07-spec-2026-wg21-cpp26-n5050', lugar: '§32.11.3.1' },
    { recurso: 'mckenney-2026-perfbook', lugar: '§9.6.3.1, p. 208 del PDF' },
    { recurso: '09-2026-cpython-qsbr', lugar: '«Introduction»' },
  ],
});
