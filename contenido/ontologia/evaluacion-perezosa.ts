import { definirTermino } from '#dominio/ontologia/termino.ts';

export default definirTermino({
  id: 'evaluacion-perezosa',
  nombre: 'evaluación perezosa',
  ingles: 'lazy evaluation',
  variantes: [
    'evaluación por necesidad',
    'perezosa',
    'perezoso',
    'perezosos',
    'perezosas',
    'pereza',
    'lazy',
    'call by need',
  ],
  necesidad:
    'Un argumento cuesta mucho de calcular y puede que la función no lo use, o que solo use el principio de una lista muy larga.',
  definicion:
    'Calcular un valor la primera vez que alguien lo usa, y guardar el resultado para las siguientes.',
  frontera:
    'Hacen falta las dos partes. Si se calcula tarde pero se repite en cada uso, es paso por nombre. Un generador de Python también calcula tarde, y no guarda nada de lo que ya ha dado.',
  falsosAmigos: [
    {
      palabra: 'carga perezosa',
      idioma: 'es',
      aclaracion:
        'Traer una imagen o una biblioteca cuando se va a usar. La idea es la misma, y ahí quien programa elige qué se retrasa. En un lenguaje perezoso se retrasa todo.',
    },
  ],
  lenguajes: null,
  vecinos: [
    {
      termino: 'thunk',
      vinculo: 'se-implementa-con',
      explicacion: 'Es lo que se guarda mientras nadie pide el valor.',
    },
    {
      termino: 'evaluacion-estricta',
      vinculo: 'alternativa-a',
      explicacion: 'Calcula los argumentos antes de llamar.',
    },
  ],
  citas: [
    { recurso: '09-1987-peyton-jones-implementation-of-functional-programming-languages', lugar: 'p. 194' },
    { recurso: '09-1989-hughes-why-functional-programming-matters', lugar: 'p. 9' },
  ],
});
