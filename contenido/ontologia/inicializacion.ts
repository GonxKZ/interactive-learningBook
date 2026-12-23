import { definirTermino } from '#dominio/ontologia/termino.ts';

export default definirTermino({
  id: 'inicializacion',
  nombre: 'inicialización',
  ingles: 'initialization',
  variantes: ['inicializar', 'valor inicial'],
  necesidad:
    'Un objeto recién creado ocupa unos bytes que ya tenían algo de antes. Alguien tiene que poner los que le tocan antes de que nadie lo lea.',
  definicion:
    'Dar a un objeto su primer valor, en el momento en que nace. Cada manera de escribirlo sigue unas reglas distintas, y las clases lo hacen llamando a un constructor.',
  frontera:
    'El `=` de `int x = 5;` es de aquí, y el de `x = 5;` no. En el segundo `x` ya tenía un valor. Pasar un argumento a una función y devolver un resultado también son inicializaciones.',
  falsosAmigos: [],
  lenguajes: {
    c: {
      como: 'Solo se escribe con `=`, y desde C23 las llaves pueden ir vacías.',
      codigo: 'int notas[3] = {4, 6, 8};',
    },
    cpp: {
      como: 'Con `=`, con paréntesis, con llaves o sin nada, y no siempre hacen lo mismo.',
      codigo: 'std::vector<int> a(3, 7), b{3, 7};',
    },
    java: {
      como: 'Una variable local no se puede leer hasta que tiene un valor. Los campos de una clase empiezan a cero o a `null`.',
    },
    python: { como: 'Un nombre aparece con su primer valor. Antes de esa línea no existe.' },
    rust: {
      como: 'El compilador rechaza el programa si algún camino lee la variable antes de darle un valor.',
      codigo: 'let puntos = 0;',
    },
    cuda: { como: 'Como en C++, y las variables `__shared__` no admiten ningún valor inicial.' },
  },
  vecinos: [
    {
      termino: 'declaracion',
      vinculo: 'se-distingue-de',
      explicacion:
        'La declaración presenta el nombre. La inicialización pone el primer valor, y suele ir en la misma línea.',
    },
  ],
  citas: [{ recurso: '07-spec-2023-wg21-cpp23-n4950', lugar: '§9.4.1, párrs. 1 y 14 a 16' }],
});
