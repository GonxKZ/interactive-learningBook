import { definirTermino } from '#dominio/ontologia/termino.ts';

export default definirTermino({
  id: 'argumento',
  nombre: 'argumento',
  ingles: 'argument',
  variantes: ['argument'],
  necesidad:
    'Una misma función se llama muchas veces con datos distintos. Para contar qué pasa en una llamada hay que poder nombrar lo que se le dio en esa y no en otra.',
  definicion:
    'Expresión que se escribe entre los paréntesis de una llamada. Se calcula antes de entrar en la función, y su valor es el que recibe el parámetro correspondiente.',
  frontera:
    'También se llama argumentos a lo que se escribe en la terminal detrás del nombre de un programa. Llegan a `main` como textos, en `argv`.',
  falsosAmigos: [
    {
      palabra: 'parámetro',
      idioma: 'es',
      aclaracion:
        'Mucha gente usa las dos palabras como si fueran una. Aquí, parámetro es el nombre que hay en la función, y argumento, lo que se le da.',
    },
    {
      palabra: 'argumento',
      idioma: 'es',
      aclaracion: 'No es una razón para convencer a nadie.',
    },
  ],
  lenguajes: null,
  vecinos: [
    {
      termino: 'parametro',
      vinculo: 'se-distingue-de',
      explicacion: 'El argumento da su valor al parámetro cuando se hace la llamada.',
    },
    {
      termino: 'expresion',
      vinculo: 'es-un',
      explicacion: 'Vale cualquier expresión del tipo adecuado, como `suma % n`.',
    },
  ],
  citas: [
    {
      recurso: '04-especificacion-2024-wg14-c23-n3220',
      lugar: '§3.3 y §6.5.3.3, párr. 4',
    },
  ],
});
