import { definirTermino } from '#dominio/ontologia/termino.ts';

export default definirTermino({
  id: 'interfaz',
  nombre: 'interfaz',
  ingles: 'interface',
  variantes: ['interfaces'],
  necesidad:
    'Dos personas escriben a la vez dos partes de un programa que se van a llamar. Tienen que ponerse de acuerdo en algo antes de empezar, y cuanto menos sea, menos tendrán que rehacer.',
  definicion:
    'Lo que una parte de un programa deja ver a las demás. Son las operaciones que se le pueden pedir, con lo que recibe y lo que devuelve cada una.',
  frontera:
    'El compilador comprueba los nombres y los tipos, que es solo una parte. Que `saca` devuelva lo último que se metió también es de la interfaz, porque quien la usa cuenta con ello, y casi ningún lenguaje deja escribirlo donde se compruebe.',
  falsosAmigos: [
    {
      palabra: 'interfaz de usuario',
      idioma: 'es',
      aclaracion:
        'Lo que ve y toca una persona, con sus botones y sus ventanas. Aquí quien está al otro lado es otro programa.',
    },
  ],
  lenguajes: null,
  vecinos: [
    {
      termino: 'abstraccion',
      vinculo: 'parte-de',
      explicacion: 'Es la parte que se escribe y se puede comprobar.',
    },
    {
      termino: 'encapsulacion',
      vinculo: 'presupone',
      explicacion: 'Si se puede llegar a lo demás por otro camino, alguien lo usará.',
    },
  ],
  citas: [
    { recurso: '05-1972-parnas-criteria-decomposing-systems-into-modules', lugar: 'p. 1056' },
    { recurso: '05-1983-goldberg-robson-smalltalk80-blue-book', lugar: 'p. 6' },
  ],
});
