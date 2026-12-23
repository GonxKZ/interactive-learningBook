import { definirTermino } from '#dominio/ontologia/termino.ts';

export default definirTermino({
  id: 'azucar-sintactico',
  nombre: 'azúcar sintáctico',
  ingles: 'syntactic sugar',
  variantes: ['azúcar', 'syntactic sugar'],
  necesidad:
    'Dos construcciones de un lenguaje pueden hacer lo mismo. Para aprenderlo, y para hacer su compilador, conviene saber cuáles son otra forma de escribir algo que ya estaba.',
  definicion:
    'Una construcción que se puede quitar de un programa escribiendo en su sitio otras del mismo lenguaje, sin que cambie lo que hace.',
  frontera:
    'Que se pueda quitar no quiere decir que sobre, porque lo que cambia es lo que cuesta leer el programa. Y si para quitarla hay que mirar lo que tiene dentro o cambiar el resto del programa, ya es algo más que azúcar.',
  falsosAmigos: [],
  lenguajes: {
    c: { como: '`a[i]` es otra forma de escribir `*(a + i)`.', codigo: 'int masa = *(masas + 3);' },
    cpp: {
      como: 'El `for` que recorre un contenedor equivale a otro con iteradores.',
      codigo: 'for (int masa : masas) { }',
    },
    java: {
      como: 'El `for` que recorre una colección se escribe por debajo con un iterador.',
      codigo: 'for (String nota : notas) { }',
    },
    rust: {
      como: 'El `for` equivale a un `loop` que pide el siguiente elemento hasta que no hay más.',
      codigo: 'for masa in &masas { }',
    },
    cuda: {
      como: 'El compilador cambia la llamada a un kernel por llamadas a su biblioteca.',
      codigo: 'suma<<<4, 256>>>(v);',
    },
    python: { como: '`a + b` acaba llamando a un método de `a`.', codigo: 'a.__add__(b)' },
  },
  vecinos: [],
  citas: [
    { recurso: '05-1973-hoare-hints-on-programming-language-design', lugar: 'p. 12' },
    { recurso: '05-2007-ierusalimschy-et-al-hopl3-evolution-of-lua', lugar: 'p. 2' },
  ],
});
