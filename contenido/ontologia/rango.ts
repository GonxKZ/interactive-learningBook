import { definirTermino } from '#dominio/ontologia/termino.ts';

export default definirTermino({
  id: 'rango',
  nombre: 'rango',
  ingles: 'range',
  variantes: ['rangos'],
  necesidad:
    'Casi siempre se quiere recorrer una cosa entera, y hay que escribir dos veces su nombre, en `v.begin()` y en `v.end()`. Nada impide que sean de dos vectores distintos.',
  definicion:
    'Cualquier cosa que tenga principio y final, de manera que se pueda recorrer. En C++20 es un concepto, y lo cumplen los contenedores, los arrays, las cadenas y las [[vista|vistas]].',
  frontera:
    'No dice cómo están guardados los elementos, ni siquiera que lo estén. Un rango puede calcularlos según se le piden, y puede no acabar nunca.',
  falsosAmigos: [
    {
      palabra: 'rango',
      idioma: 'es',
      aclaracion:
        'El rango de un tipo de número es otra cosa. Son los valores que caben entre el menor y el mayor.',
    },
  ],
  lenguajes: {
    c: { como: 'Un puntero y una longitud, que se pasan siempre juntos.' },
    cpp: { como: 'Lo que cumple `std::ranges::range`.', codigo: 'std::ranges::sort(v);' },
    java: { como: 'Lo que cumple `Iterable`.', codigo: 'for (int n : lista) {}' },
    python: { como: 'Lo que tiene `__iter__`. `range(5)` es uno que no guarda sus números.' },
    rust: { como: 'Lo que cumple `IntoIterator`. A `0..5` también se le llama rango.' },
    cuda: { como: 'Un puntero y una longitud, como en C.' },
  },
  vecinos: [
    { termino: 'iterador', vinculo: 'presupone', explicacion: 'Su principio es un iterador.' },
    {
      termino: 'rango-semiabierto',
      vinculo: 'se-distingue-de',
      explicacion: 'Ese es un trozo dado por dos posiciones. Un rango es el objeto que las da.',
    },
  ],
  citas: [
    { recurso: '07-spec-2023-wg21-cpp23-n4950', lugar: '§26.4.2, párr. 1' },
    { recurso: '08-paper-2018-niebler-p0896r4-ranges', lugar: '§23.5' },
  ],
});
