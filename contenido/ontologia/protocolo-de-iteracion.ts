import { definirTermino } from '#dominio/ontologia/termino.ts';

export default definirTermino({
  id: 'protocolo-de-iteracion',
  nombre: 'protocolo de iteración',
  ingles: 'iterator protocol',
  variantes: ['iterator protocol'],
  necesidad:
    'Una lista se recorre por casillas, un árbol por ramas y un archivo por líneas. Si el bucle tuviera que conocerlos a todos, no se podría recorrer nada que no estuviera previsto.',
  definicion:
    'Acuerdo entre un bucle y lo que recorre. Quien se deja recorrer da un *iterador*, y el iterador da los elementos de uno en uno hasta avisar de que no quedan.',
  frontera:
    'El acuerdo no promete que se pueda empezar otra vez. Una lista da un iterador nuevo a cada bucle. Un iterador se da a sí mismo, y cuando se acaba, acabado se queda.',
  falsosAmigos: [
    {
      palabra: 'iteración',
      idioma: 'es',
      aclaracion:
        'También se llama así a cada vuelta de un bucle, o a cada paso de un método numérico que se va acercando a la solución.',
    },
  ],
  lenguajes: {
    c: {
      noExiste: 'Cada estructura se recorre a su manera, con un índice o siguiendo punteros.',
    },
    cpp: {
      como: 'El `for` por rango pide dos iteradores, el del principio y el del final. Avanza el primero con `++` y para cuando los dos son iguales.',
      codigo: 'for (int x : caja) { … }',
    },
    java: {
      como: '`Iterable` da un `Iterator`, que tiene `hasNext` para preguntar si queda algo y `next` para darlo.',
    },
    python: {
      como: '`__iter__` da el iterador y `__next__`, el elemento siguiente. El final se avisa con la excepción `StopIteration`.',
      codigo: 'it = iter([0, 3])\nnext(it)   # 0\nnext(it)   # 3\nnext(it)   # StopIteration',
    },
    rust: {
      como: 'El rasgo `Iterator` pide un método, `next`, que devuelve un `Option`. `Some(x)` trae un elemento y `None` dice que no hay más.',
    },
    cuda: {
      noExiste:
        'En un kernel no se recorre una colección. A cada hilo le toca un índice y trabaja con su elemento.',
    },
  },
  vecinos: [
    {
      termino: 'bucle',
      vinculo: 'se-distingue-de',
      explicacion: 'El bucle repite. El protocolo dice cómo se consigue el elemento de cada vuelta.',
    },
  ],
  citas: [
    { recurso: '09-2026-python-library-stdtypes', lugar: '«Iterators»' },
    { recurso: '09-2026-python-glossary', lugar: '«iterator»' },
  ],
});
