import { definirTermino } from '#dominio/ontologia/termino.ts';

export default definirTermino({
  id: 'tipo-afin',
  nombre: 'tipo afín',
  ingles: 'affine type',
  variantes: ['tipos afines'],
  necesidad:
    'Dos dueños de la misma memoria acaban liberándola dos veces. Si el valor no se puede duplicar, solo hay un dueño.',
  definicion:
    'El tipo de los valores que se pueden usar como mucho una vez. No se pueden duplicar, y sí se pueden dejar sin usar.',
  frontera:
    'Un `std::unique_ptr` se parece y no llega. No se puede copiar, pero después de moverlo se sigue pudiendo nombrar, y el compilador no dice nada.',
  falsosAmigos: [],
  lenguajes: {
    c: { noExiste: 'Todo se puede copiar.' },
    cpp: { noExiste: 'Hay tipos que no se copian, y usarlos después de moverlos compila.' },
    java: { noExiste: 'Las referencias se copian siempre.' },
    python: { noExiste: 'Los nombres se pueden repetir tanto como se quiera.' },
    rust: {
      como: 'Los de todo valor que no sea `Copy`. Usarlo después de moverlo no compila.',
      codigo: 'let b = a;  // a ya no se puede usar',
    },
    cuda: { noExiste: 'Como en C++.' },
  },
  vecinos: [
    {
      termino: 'tipo-lineal',
      vinculo: 'se-distingue-de',
      explicacion: 'El lineal, además, no se puede tirar.',
    },
  ],
  citas: [
    { recurso: '08-paper-1987-girard-linear-logic', lugar: '§II.1 y §II.2, págs. 4 y 5' },
    { recurso: '10-2026-the-rust-reference-print', lugar: '[expr.move]' },
  ],
});
