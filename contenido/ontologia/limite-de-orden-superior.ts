import { definirTermino } from '#dominio/ontologia/termino.ts';

export default definirTermino({
  id: 'limite-de-orden-superior',
  nombre: 'límite de orden superior',
  ingles: 'higher-ranked trait bound',
  variantes: ['límites de orden superior', 'higher-ranked trait bounds', 'HRTB', "for<'a>"],
  necesidad:
    'Una función recibe una clausura y la llama con una referencia a una variable suya. Quien pasa la clausura no puede nombrar ese tiempo de vida, porque ocurre dentro de una función que aún no ha empezado.',
  definicion:
    "Una condición sobre un tipo que tiene que cumplirse con todos los [[tiempo-de-vida|tiempos de vida]], y no con uno elegido. Se escribe `for<'a>` delante, como en `F: for<'a> Fn(&'a str) -> &'a str`.",
  frontera:
    'Solo vale para tiempos de vida. En Rust estable no se puede pedir que algo se cumpla con todos los tipos.',
  falsosAmigos: [
    {
      palabra: 'for',
      idioma: 'en',
      aclaracion: 'No es un bucle. Se lee «para todo», como el símbolo ∀ de las matemáticas.',
    },
  ],
  lenguajes: {
    c: { noExiste: 'No hay tiempos de vida.' },
    cpp: { noExiste: 'No hay tiempos de vida.' },
    java: { noExiste: 'No hay tiempos de vida.' },
    python: { noExiste: 'No hay tiempos de vida.' },
    rust: {
      como: 'Es lo que significa un límite como `Fn(&str) -> &str`, en el que no se ha escrito ninguno.',
      codigo: "where\n    F: for<'a> Fn(&'a str) -> &'a str,",
    },
    cuda: { noExiste: 'No hay tiempos de vida.' },
  },
  vecinos: [
    {
      termino: 'tiempo-de-vida',
      vinculo: 'presupone',
      explicacion: 'Habla de todos ellos a la vez.',
    },
    {
      termino: 'elision-de-tiempos-de-vida',
      vinculo: 'presupone',
      explicacion: 'Gracias a ella casi nunca se escribe.',
    },
  ],
  citas: [{ recurso: '10-2026-the-rust-reference-print', lugar: '«Higher-ranked trait bounds»' }],
});
