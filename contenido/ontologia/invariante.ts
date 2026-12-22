import { definirTermino } from '#dominio/ontologia/termino.ts';

export default definirTermino({
  id: 'invariante',
  nombre: 'invariante',
  ingles: 'invariant',
  variantes: ['invariant', 'invariantes', 'loop invariant'],
  necesidad:
    'Un bucle cambia sus variables en cada vuelta y nadie sabe de antemano cuántas dará. Para asegurar algo del final hace falta una afirmación que siga siendo cierta mientras todo lo demás cambia.',
  definicion:
    'Afirmación sobre el [[estado]] que es cierta al empezar y que cada paso conserva, y que por eso es cierta siempre. En un bucle se comprueba al principio y al final de cada vuelta.',
  frontera:
    'A mitad de una vuelta puede dejar de cumplirse un momento. Y que una afirmación sea cierta en todos los estados por los que pasa un programa no basta para demostrarla paso a paso, porque puede haber otros estados, a los que no se llega nunca, que la cumplen y la pierden. En esos casos hay que buscar una afirmación más fuerte de la que salga la primera.',
  falsosAmigos: [
    {
      palabra: 'constante',
      idioma: 'es',
      aclaracion:
        'Una constante es un valor que no cambia. Un invariante es una frase que sigue siendo cierta aunque cambien los valores de los que habla.',
    },
    {
      palabra: 'invariante',
      idioma: 'es',
      aclaracion:
        'En los tipos genéricos de Java, *invariante* quiere decir que una `List<Gato>` no se puede usar donde se pide una `List<Animal>`, ni al revés. Es otra idea con el mismo nombre.',
    },
  ],
  lenguajes: null,
  vecinos: [
    {
      termino: 'terminacion',
      vinculo: 'se-distingue-de',
      explicacion:
        'El invariante no cambia y no dice nada de si el bucle acaba. De eso se encarga una cantidad que baja en cada vuelta.',
    },
  ],
  citas: [
    { recurso: 'cornell-cs2112-2021-loop-invariants', lugar: '«Loop invariants»' },
    { recurso: '06-1969-hoare-axiomatic-basis-computer-programming', lugar: '§3.4, p. 578' },
  ],
});
