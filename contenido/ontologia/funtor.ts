import { definirTermino } from '#dominio/ontologia/termino.ts';

export default definirTermino({
  id: 'funtor',
  nombre: 'funtor',
  ingles: 'functor',
  variantes: ['funtores', 'functor', 'functors'],
  necesidad:
    'Un valor está dentro de una lista, de un opcional o de un resultado que puede ser un error, y hay que hacerle algo. Sacarlo, mirar si estaba y volver a guardarlo es lo mismo en todos los casos, y se escribe una y otra vez.',
  definicion:
    'Tipo que contiene valores de otro y sobre el que se puede aplicar una función a lo de dentro sin sacarlo. La forma no cambia, y aplicar dos funciones seguidas da lo mismo que aplicar una vez las dos juntas.',
  frontera:
    'La función que se aplica da siempre un valor. Si puede no darlo, al aplicarla sale un opcional dentro de otro, y para que quede uno solo hace falta la operación que ata de una mónada.',
  falsosAmigos: [
    {
      palabra: 'functor',
      idioma: 'en',
      aclaracion:
        'En C++ se ha llamado así durante años a los objetos con `operator()`, que se pueden llamar como una función. No tiene que ver.',
    },
  ],
  lenguajes: {
    c: { como: 'No hay nada parecido. Se escribe el `if` o el bucle.' },
    cpp: {
      como: 'Los opcionales y `std::expected` tienen `transform` desde C++23. Para los rangos es `std::views::transform`.',
      codigo: 'marca.transform([](int s) { return s / 42; })',
    },
    java: {
      como: '`Optional` y `Stream` tienen `map`.',
      codigo: 'marca.map(s -> s / 42)',
    },
    python: { como: 'Para las listas se usa una comprensión. Con `None` se escribe el `if`.' },
    rust: {
      como: 'La función se llama `map` en `Option`, en `Result` y en los iteradores. No hay un rasgo que los reúna.',
      codigo: 'marca.map(|s| s / 42)',
    },
    cuda: { como: 'No hay nada parecido en la biblioteca para la GPU.' },
  },
  vecinos: [
    {
      termino: 'funtor-aplicativo',
      vinculo: 'se-distingue-de',
      explicacion: 'Un aplicativo sabe además juntar varios. Un funtor solo trabaja con uno.',
    },
    {
      termino: 'funcion-de-orden-superior',
      vinculo: 'se-implementa-con',
      explicacion: 'La que aplica recibe como argumento lo que hay que hacer.',
    },
  ],
  citas: [{ recurso: '08-book-2019-milewski-ctfp', lugar: '§7.1' }],
});
