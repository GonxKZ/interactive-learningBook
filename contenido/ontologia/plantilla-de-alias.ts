import { definirTermino } from '#dominio/ontologia/termino.ts';

export default definirTermino({
  id: 'plantilla-de-alias',
  nombre: 'plantilla de alias',
  ingles: 'alias template',
  variantes: ['plantillas de alias', 'alias template'],
  necesidad:
    'Un tipo con cuatro argumentos se escribe veinte veces y tres de ellos son siempre los mismos. Se quiere un nombre corto que deje un hueco para el que cambia.',
  definicion:
    'Un nombre para una familia de tipos, escrito con `using` y con huecos delante. Al rellenarlos, equivale al tipo que hay detrás del `=`.',
  frontera:
    'No crea ningún tipo. `PorNombre<int>` y `std::map<std::string, int>` son el mismo, y por eso no se puede especializar.',
  falsosAmigos: [],
  lenguajes: {
    c: { noExiste: 'Con `typedef` se nombra un tipo, y no una familia.' },
    cpp: {
      como: '`using` detrás de `template`, desde C++11.',
      codigo: 'template <typename T>\nusing PorNombre = std::map<std::string, T>;',
    },
    java: { noExiste: 'No hay alias de tipos.' },
    python: { como: 'La palabra `type`, desde Python 3.12.', codigo: 'type PorNombre[T] = dict[str, T]' },
    rust: { como: '`type`, con parámetros.', codigo: 'type PorNombre<T> = HashMap<String, T>;' },
    cuda: { como: 'Igual que en C++.' },
  },
  vecinos: [
    { termino: 'plantilla', vinculo: 'es-un', explicacion: 'De esta salen nombres de tipos.' },
    {
      termino: 'plantilla-de-clase',
      vinculo: 'se-distingue-de',
      explicacion: 'La de clase crea un tipo nuevo cada vez, y se puede especializar.',
    },
  ],
  citas: [
    { recurso: '07-spec-2023-wg21-cpp23-n4950', lugar: '§13.7.8, párrs. 1 y 2' },
    { recurso: '05-2020-stroustrup-hopl4-thriving-cpp-2006-2020', lugar: '§4.3.3, pág. 57' },
  ],
});
