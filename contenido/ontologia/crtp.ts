import { definirTermino } from '#dominio/ontologia/termino.ts';

export default definirTermino({
  id: 'crtp',
  nombre: 'CRTP',
  ingles: 'curiously recurring template pattern',
  variantes: ['patrón de la plantilla curiosamente recurrente'],
  necesidad:
    'Se quiere dar a varias clases las mismas funciones ya hechas, y esas funciones necesitan llamar a otras que solo tiene la clase que hereda.',
  definicion:
    'Heredar de una plantilla a la que se le pasa como argumento la propia clase que hereda. La base sabe así de quién es base, y puede llamar a sus funciones sin ninguna tabla.',
  frontera:
    'No da una base común. `Figura<Cuadrado>` y `Figura<Circulo>` son dos clases sin nada que ver, y no se pueden meter en la misma lista.',
  falsosAmigos: [],
  lenguajes: {
    c: { noExiste: 'No hay herencia ni plantillas.' },
    cpp: {
      como: 'La clase se nombra a sí misma en su lista de bases.',
      codigo: 'struct Cuadrado : Figura<Cuadrado> {};',
    },
    java: {
      como: 'Se escribe parecido, como en `enum`, que hereda de `Enum<E>`. Sirve para los tipos, y las llamadas siguen pasando por la clase.',
    },
    python: { noExiste: 'No hace falta, porque `self` es siempre el objeto de verdad.' },
    rust: { noExiste: 'Las funciones ya hechas van en el rasgo, y dentro `Self` es el tipo que lo cumple.' },
    cuda: { como: 'Igual que en C++.' },
  },
  vecinos: [
    { termino: 'clase-base', vinculo: 'presupone', explicacion: 'La base es una plantilla.' },
    {
      termino: 'polimorfismo-estatico',
      vinculo: 'se-implementa-con',
      explicacion: 'Es una manera de tenerlo con herencia.',
    },
  ],
  citas: [
    { recurso: '07-paper-2021-azman-revzin-p0847r7-deducing-this', lugar: '§5.2' },
    { recurso: '07-book-2016-wikibooks-more-cpp-idioms', lugar: 'cap. 21' },
  ],
});
