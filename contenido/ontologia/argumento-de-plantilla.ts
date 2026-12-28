import { definirTermino } from '#dominio/ontologia/termino.ts';

export default definirTermino({
  id: 'argumento-de-plantilla',
  nombre: 'argumento de plantilla',
  ingles: 'template argument',
  variantes: ['argumentos de plantilla'],
  necesidad: 'La plantilla deja un hueco, y para tener una función de verdad hay que decir qué va en él.',
  definicion:
    'Lo que se pone en el hueco de un [[parametro-de-plantilla|parámetro de plantilla]]. En `maximo<double>` es `double`. En una llamada a función casi nunca se escribe, porque el compilador lo saca de los demás argumentos.',
  frontera:
    'Tiene que saberse al compilar. Un número leído del teclado puede ser un argumento de la función, y no puede ser uno de plantilla.',
  falsosAmigos: [],
  lenguajes: null,
  vecinos: [
    {
      termino: 'argumento',
      vinculo: 'se-distingue-de',
      explicacion: 'El de la función va entre paréntesis y es un valor que se calcula al ejecutar.',
    },
  ],
  citas: [{ recurso: '07-spec-2023-wg21-cpp23-n4950', lugar: '§13.10.2' }],
});
