import { definirTermino } from '#dominio/ontologia/termino.ts';

export default definirTermino({
  id: 'vista',
  nombre: 'vista',
  ingles: 'view',
  variantes: ['vistas'],
  necesidad:
    'Para recorrer solo los pares de un vector hay que hacer otro vector con ellos, o escribir la condición dentro de cada bucle.',
  definicion:
    'Un [[rango]] barato de mover y de copiar, tenga los elementos que tenga. Lo normal es que no los guarde, y que apunte a los de otro o los calcule.',
  frontera:
    'Barata no quiere decir segura. Si apunta a los elementos de otro, ese otro tiene que seguir vivo mientras se use.',
  falsosAmigos: [
    {
      palabra: 'vista',
      idioma: 'es',
      aclaracion:
        'En una base de datos, una vista es una consulta con nombre. Se parece en que tampoco guarda las filas.',
    },
  ],
  lenguajes: {
    c: { noExiste: 'Se pasa un puntero al sitio donde empieza el trozo.' },
    cpp: { como: 'Lo que cumple `std::ranges::view`.', codigo: 'auto pares = v | std::views::filter(par);' },
    java: {
      como: 'Un `Stream` no guarda elementos, y se puede recorrer una vez. `lista.subList(0, 3)` sí se puede recorrer varias.',
    },
    python: {
      como: '`map`, `filter` y los generadores, que se agotan al recorrerlos. `memoryview` apunta a los bytes de otro.',
    },
    rust: {
      como: 'Los adaptadores de `Iterator`, como `filter` y `map`. El compilador comprueba que lo de abajo siga vivo.',
    },
    cuda: { noExiste: 'Se pasan punteros al kernel.' },
  },
  vecinos: [
    { termino: 'rango', vinculo: 'es-un', explicacion: 'Tiene principio y final.' },
    {
      termino: 'contenedor',
      vinculo: 'se-distingue-de',
      explicacion: 'El contenedor es dueño de los elementos, y copiarlo es copiarlos.',
    },
  ],
  citas: [{ recurso: '07-spec-2023-wg21-cpp23-n4950', lugar: '§26.4.4, párrs. 1 a 4' }],
});
