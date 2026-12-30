import { definirTermino } from '#dominio/ontologia/termino.ts';

export default definirTermino({
  id: 'herencia',
  nombre: 'herencia',
  ingles: 'inheritance',
  variantes: ['hereda', 'heredar', 'heredan', 'inheritance'],
  necesidad:
    'Un camión y un autobús se parecen en casi todo. Si cada uno se escribe entero, lo común está dos veces, y el día que cambie habrá que acordarse de los dos sitios.',
  definicion:
    'Mecanismo por el que una [[clase]] empieza teniendo todo lo que tiene otra, y añade o cambia lo que necesite.',
  frontera:
    'Ahorra escribir, y no garantiza nada sobre el comportamiento. La clase nueva puede cambiar un método y dejar de cumplir lo que prometía la primera. También se pueden cumplir las promesas de un tipo sin heredar una sola línea de él.',
  falsosAmigos: [
    {
      palabra: 'herencia de un proceso',
      idioma: 'es',
      aclaracion:
        'Lo que un proceso recibe del que lo ha creado, como los archivos abiertos. No tiene que ver con las clases.',
    },
  ],
  lenguajes: null,
  vecinos: [
    { termino: 'clase', vinculo: 'presupone', explicacion: 'Se hereda de una.' },
    {
      termino: 'principio-de-sustitucion',
      vinculo: 'se-distingue-de',
      explicacion: 'Uno es una manera de escribir código. El otro, una promesa sobre lo que hace.',
    },
  ],
  citas: [
    { recurso: '05-1978-nygaard-dahl-hopl1-development-of-simula', lugar: '§3.1, pp. 258 y 259' },
    { recurso: '05-1992-liskov-hopl2-history-of-clu', lugar: 'p. 18' },
  ],
});
