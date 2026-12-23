import { definirTermino } from '#dominio/ontologia/termino.ts';

export default definirTermino({
  id: 'contexto-no-deducido',
  nombre: 'contexto no deducido',
  ingles: 'non-deduced context',
  variantes: ['contextos no deducidos'],
  necesidad: 'Un parámetro puede nombrar a `T` de una manera que no permite volver atrás desde el argumento.',
  definicion:
    'Un sitio del tipo de un parámetro en el que el compilador no intenta averiguar los argumentos de la plantilla. Usa los que se hayan sacado de otros parámetros, o los que se hayan escrito.',
  frontera:
    'La plantilla se puede usar igual. Solo falla si ese era el único sitio del que se podía sacar el argumento y nadie lo ha dicho.',
  falsosAmigos: [],
  lenguajes: {
    c: { noExiste: 'No hay plantillas.' },
    cpp: {
      como: 'Lo que va a la izquierda de `::`, una cuenta con el parámetro o un argumento por defecto, entre otros.',
      codigo: 'template <typename L>\nvoid f(typename L::value_type);',
    },
    java: { noExiste: 'No se puede preguntar por un tipo que haya dentro de otro.' },
    python: { noExiste: 'No hay deducción al llamar.' },
    rust: { como: 'Pasa algo parecido con los tipos asociados, y se pide que se escriba el tipo.' },
    cuda: { como: 'Igual que en C++.' },
  },
  vecinos: [
    {
      termino: 'deduccion-de-argumentos-de-plantilla',
      vinculo: 'parte-de',
      explicacion: 'Son los sitios en los que no se mira.',
    },
  ],
  citas: [{ recurso: '07-spec-2023-wg21-cpp23-n4950', lugar: '§13.10.3.6, párrs. 4 y 5' }],
});
