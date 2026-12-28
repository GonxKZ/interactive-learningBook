import { definirTermino } from '#dominio/ontologia/termino.ts';

export default definirTermino({
  id: 'invariante-de-validez',
  nombre: 'invariante de validez',
  ingles: 'validity invariant',
  variantes: ['válido', 'válidos', 'válida', 'válidas', 'validez'],
  necesidad:
    'El compilador aprovecha lo que sabe de cada tipo. Si un `bool` pudiera valer 2, el código que ha generado para los `bool` no serviría.',
  definicion:
    'Lo que un valor de un tipo tiene que cumplir en todo momento, aunque nadie lo mire. Producir uno que no lo cumple ya es comportamiento indefinido.',
  frontera:
    'No dice que el valor esté bien para el resto del programa. Un `Vec` con la longitud equivocada es válido para el compilador y sirve para leer lo que no se debe.',
  falsosAmigos: [
    {
      palabra: 'válido',
      idioma: 'es',
      aclaracion: 'Aquí no es «aceptable» ni «correcto». Es lo que el compilador da por hecho al traducir.',
    },
  ],
  lenguajes: {
    c: { como: 'La norma habla de representaciones que no son un valor del tipo.' },
    cpp: { como: 'Como en C.' },
    java: { noExiste: 'No se puede fabricar un valor que no sea de su tipo.' },
    python: { noExiste: 'Los objetos los crea el intérprete, siempre bien hechos.' },
    rust: { como: 'La lista está en la referencia del lenguaje.' },
    cuda: { como: 'Como en C++.' },
  },
  vecinos: [
    {
      termino: 'invariante',
      vinculo: 'es-un',
      explicacion: 'Es de los que no se pueden romper ni un momento.',
    },
    {
      termino: 'invariante-de-seguridad',
      vinculo: 'se-distingue-de',
      explicacion: 'El de seguridad se puede romper un rato dentro de un `unsafe`.',
    },
  ],
  citas: [
    {
      recurso: '10-2018-jung-two-kinds-of-invariants',
      lugar: '«An Invariant for the Compiler» y «Validity Invariants»',
    },
  ],
});
