import { definirTermino } from '#dominio/ontologia/termino.ts';

export default definirTermino({
  id: 'analisis-de-alias',
  nombre: 'análisis de alias',
  ingles: 'alias analysis',
  variantes: ['alias analysis'],
  necesidad:
    'Después de escribir por un puntero, lo que se sabía de la memoria solo sigue valiendo si se puede asegurar que esa escritura no ha caído encima.',
  definicion:
    'El que contesta si dos accesos a memoria pueden tocar el mismo sitio. En LLVM hay cuatro respuestas, que son nunca, quizá, en parte y siempre.',
  frontera:
    'No se puede acertar siempre, y «quizá» es una respuesta tan correcta como las demás. Quien la recibe tiene que contar con los dos casos. En un lenguaje sin punteros casi no hace falta, aunque dos funciones que compartan una variable capturada plantean la misma pregunta.',
  falsosAmigos: [
    {
      palabra: 'análisis de punteros',
      idioma: 'es',
      aclaracion:
        'Averigua a qué objetos puede apuntar cada puntero. Es una de las maneras de contestar a la pregunta de los alias, y hay otras que solo miran los tipos o las distancias.',
    },
  ],
  lenguajes: null,
  vecinos: [
    {
      termino: 'aliasing',
      vinculo: 'presupone',
      explicacion: 'Es lo que se intenta descartar.',
    },
    {
      termino: 'analisis-estatico',
      vinculo: 'es-un',
      explicacion: 'Se hace sin ejecutar el programa.',
    },
  ],
  citas: [
    { recurso: '06-2026-llvm-alias-analysis-infrastructure', lugar: '«Must, May, and No Alias Responses»' },
    {
      recurso: '06-2020-cornell-cs6120-lesson-09-interprocedural-analysis',
      lugar: '«Stating the Alias Analysis Problem»',
    },
  ],
});
