import { definirTermino } from '#dominio/ontologia/termino.ts';

export default definirTermino({
  id: 'triple-de-hoare',
  nombre: 'triple de Hoare',
  ingles: 'Hoare triple',
  variantes: ['triples de Hoare', 'Hoare triples'],
  necesidad:
    'Decir que un programa está bien no quiere decir nada si no se dice también con qué datos y qué se espera de él.',
  definicion:
    'Un trozo de programa entre dos afirmaciones, `{P} s {Q}`. Dice que, si `P` es verdad antes de ejecutar `s` y `s` llega a su final, `Q` es verdad después.',
  frontera:
    'No dice que `s` llegue a su final. Si no llega, el triple es verdad igualmente. Y si `P` es falsa, no promete nada.',
  falsosAmigos: [
    {
      palabra: 'llaves',
      idioma: 'es',
      aclaracion:
        'Las de un triple encierran afirmaciones. No tienen que ver con las de un bloque de código.',
    },
  ],
  lenguajes: {
    c: {
      como: 'No hay manera de escribirlos. `assert` comprueba una afirmación al ejecutar, con los datos de esa vez.',
      codigo: 'assert(b >= 1);',
    },
    cpp: {
      como: '`assert`, como en C. En C++26 hay contratos, `pre` y `post`, que también se comprueban al ejecutar.',
    },
    java: { como: 'La instrucción `assert`, que se comprueba al ejecutar si se pide con `-ea`.' },
    python: { como: 'La instrucción `assert`.' },
    rust: { como: '`assert!` y `debug_assert!`. Hay herramientas aparte que demuestran triples de verdad.' },
    cuda: { como: '`assert` en la GPU, solo para depurar.' },
  },
  vecinos: [
    {
      termino: 'invariante-de-bucle',
      vinculo: 'se-distingue-de',
      explicacion: 'Es la afirmación que, en un bucle, sirve a la vez de antes y de después.',
    },
  ],
  citas: [{ recurso: '06-1969-hoare-axiomatic-basis-computer-programming', lugar: '§3, pág. 577' }],
});
