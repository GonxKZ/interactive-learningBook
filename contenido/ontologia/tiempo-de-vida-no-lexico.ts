import { definirTermino } from '#dominio/ontologia/termino.ts';

export default definirTermino({
  id: 'tiempo-de-vida-no-lexico',
  nombre: 'tiempo de vida no léxico',
  ingles: 'non-lexical lifetime',
  variantes: ['tiempos de vida no léxicos', 'non-lexical lifetimes', 'NLL'],
  necesidad:
    'Si un préstamo durase hasta la llave del bloque donde está su variable, un programa que mira un vector, acaba de mirarlo y después lo cambia no compilaría. Y no tiene nada de malo.',
  definicion:
    'Forma de calcular cuánto dura un [[prestamo]] siguiendo los caminos que puede tomar el programa. Dura en los puntos desde los que aún se puede llegar a un uso de la referencia, y en ninguno más.',
  frontera:
    'Solo cambia la cuenta que hace el compilador. Las variables se siguen destruyendo en la llave, y si al destruirse usan la referencia, ese es su último uso.',
  falsosAmigos: [
    {
      palabra: 'lifetime',
      idioma: 'en',
      aclaracion:
        'Es el de una referencia, que son puntos del programa. El de un valor es otra cosa, y acaba cuando se destruye.',
    },
  ],
  lenguajes: {
    c: { noExiste: 'Nadie calcula cuánto se usa un puntero.' },
    cpp: { noExiste: 'Nadie calcula cuánto se usa una referencia.' },
    java: { noExiste: 'No hay préstamos.' },
    python: { noExiste: 'No hay préstamos.' },
    rust: {
      como: 'Es lo que hace el compilador desde la edición 2018.',
      codigo:
        'let primera = &notas[0];\nprintln!("{primera}"); // último uso\nnotas.push(10);        // ya se puede',
    },
    cuda: { noExiste: 'No hay préstamos.' },
  },
  vecinos: [
    { termino: 'prestamo', vinculo: 'presupone', explicacion: 'Dice cuánto dura.' },
    {
      termino: 'grafo-de-flujo-de-control',
      vinculo: 'presupone',
      explicacion: 'Los puntos se cuentan sobre él. Un préstamo puede durar en una rama y en la otra no.',
    },
  ],
  citas: [{ recurso: '10-2017-rfc-2094-nll', lugar: '«Summary» y «Liveness»' }],
});
