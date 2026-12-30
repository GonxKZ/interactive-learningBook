import { definirTermino } from '#dominio/ontologia/termino.ts';

export default definirTermino({
  id: 'comprobacion-de-modelos',
  nombre: 'comprobación de modelos',
  ingles: 'model checking',
  variantes: ['comprobar un modelo', 'comprobador de modelos', 'model checking', 'model checker'],
  necesidad:
    'Hay errores que solo salen si las cosas pasan en cierto orden, y hay demasiados órdenes para imaginarlos todos.',
  definicion:
    'Escribir una versión pequeña del sistema y recorrer todos los estados a los que puede llegar, comprobando en cada uno que se cumple una regla.',
  frontera:
    'Lo que dice vale para ese modelo y hasta el tamaño que se ha recorrido. Con un elemento más puede dejar de cumplirse.',
  falsosAmigos: [
    {
      palabra: 'modelo',
      idioma: 'es',
      aclaracion:
        'Aquí es un programa pequeño que imita a otro. No es un modelo de datos ni uno de aprendizaje automático.',
    },
  ],
  lenguajes: null,
  vecinos: [
    {
      termino: 'ejecucion-simbolica',
      vinculo: 'se-distingue-de',
      explicacion: 'Esa trabaja con el programa de verdad y con incógnitas.',
    },
  ],
  citas: [
    {
      recurso: 'lee-seshia-2025-embedded-systems-2ed',
      lugar: '§15.2.2, pp. 405 y 406',
    },
  ],
});
