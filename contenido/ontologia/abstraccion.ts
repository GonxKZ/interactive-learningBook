import { definirTermino } from '#dominio/ontologia/termino.ts';

export default definirTermino({
  id: 'abstraccion',
  nombre: 'abstracción',
  ingles: 'abstraction',
  variantes: ['abstracciones', 'abstraction', 'abstractions'],
  necesidad:
    'Un programa de cien mil líneas no cabe en la cabeza de nadie. Para trabajar en un trozo hay que poder usar los demás sin saber cómo están hechos.',
  definicion:
    'Descripción de lo que hace algo que se puede usar sin saber cómo lo hace. Deja de contar los detalles que quien la usa no necesita.',
  frontera:
    'No es una cosa menos precisa. Un conjunto de números es una idea exacta, y lo que se calla es si por dentro hay una lista o unos bits. Lo callado se nota a veces, en lo que tarda, en lo que ocupa y en lo que no puede hacer.',
  falsosAmigos: [
    {
      palabra: 'arte abstracto',
      idioma: 'es',
      aclaracion:
        'El que no representa cosas reconocibles. Una abstracción de un programa sí representa algo, y dice con exactitud qué.',
    },
  ],
  lenguajes: null,
  vecinos: [
    {
      termino: 'interfaz',
      vinculo: 'se-implementa-con',
      explicacion: 'Es lo que se ve de ella en el programa.',
    },
    {
      termino: 'encapsulacion',
      vinculo: 'se-implementa-con',
      explicacion: 'Impide usar lo que no se ha prometido.',
    },
  ],
  citas: [
    { recurso: '05-1992-liskov-hopl2-history-of-clu', lugar: 'pp. 1 a 3' },
    { recurso: '05-1972-parnas-criteria-decomposing-systems-into-modules', lugar: 'p. 1056' },
  ],
});
