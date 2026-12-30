import { definirTermino } from '#dominio/ontologia/termino.ts';

export default definirTermino({
  id: 'tipado-semantico',
  nombre: 'tipado semántico',
  ingles: 'semantic typing',
  variantes: ['semantic typing', 'semantic type soundness'],
  necesidad:
    'El compilador comprueba los tipos con unas reglas sobre el texto. Dentro de un bloque `unsafe` esas reglas no alcanzan, y aun así `Vec` está bien hecho. Hace falta otra manera de decir que lo está.',
  definicion:
    'Decir qué significa un tipo por lo que se puede hacer con sus valores, y no por las reglas con las que se comprueba. Un código tiene ese tipo si se comporta como el tipo dice, aunque el compilador no sepa verlo.',
  frontera:
    'No lo comprueba ningún compilador, porque en general no se puede. Lo demuestra una persona para cada código que lo necesita.',
  falsosAmigos: [],
  lenguajes: null,
  vecinos: [
    {
      termino: 'invariante-de-seguridad',
      vinculo: 'se-distingue-de',
      explicacion:
        'El invariante es lo que se puede dar por hecho de un tipo concreto. El tipado semántico es escribirlo para todos en la misma lógica, y demostrar que cada código lo respeta.',
    },
    {
      termino: 'logica-de-separacion',
      vinculo: 'se-implementa-con',
      explicacion: 'En RustBelt, el significado de cada tipo es una afirmación de esa lógica.',
    },
  ],
  citas: [
    {
      recurso: '10-2021-jung-jourdan-krebbers-dreyer-safe-systems-programming-in-rust-ca',
      lugar: '«The key solution: Semantic type soundness»',
    },
    { recurso: '10-2018-jung-et-al-rustbelt-popl18', lugar: '§1.2' },
  ],
});
