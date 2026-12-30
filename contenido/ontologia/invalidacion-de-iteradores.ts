import { definirTermino } from '#dominio/ontologia/termino.ts';

export default definirTermino({
  id: 'invalidacion-de-iteradores',
  nombre: 'invalidación de iteradores',
  ingles: 'iterator invalidation',
  variantes: ['invalidación'],
  necesidad:
    'Una función guarda una referencia al primer elemento de un vector y sigue añadiendo. Después de una inserción cualquiera la referencia lleva a memoria liberada, y en el programa no hay ninguna línea que lo diga.',
  definicion:
    'Efecto por el que una operación sobre un contenedor deja sin valor los iteradores, punteros y referencias a sus elementos que se habían obtenido antes. La norma de C++ lo especifica operación por operación.',
  frontera:
    'Una operación puede invalidar sin liberar memoria. Al meter en medio de un vector con sitio, los elementos se corren y la dirección guardada sigue siendo del vector, con otro elemento dentro. Ahí un detector de memoria no encuentra nada raro.',
  falsosAmigos: [
    {
      palabra: 'invalidar',
      idioma: 'es',
      aclaracion:
        'Una caché invalida una línea para que nadie la lea atrasada, y lo hace el hardware. Con los iteradores nadie marca nada. El valor guardado es el mismo de antes y lo que falta es el permiso para usarlo.',
    },
  ],
  lenguajes: {
    c: {
      como: 'No hay iteradores, y pasa lo mismo con los punteros. Si `realloc` mueve el trozo, los que apuntaban al viejo ya no se pueden usar.',
    },
    cpp: {
      como: 'Cada contenedor tiene sus reglas. Con `-D_GLIBCXX_DEBUG`, libstdc++ comprueba muchos usos de iteradores inválidos y para el programa.',
      codigo: 'auto it = v.begin();\nv.push_back(1);\n// si hubo mudanza, it ya no vale',
    },
    java: {
      como: 'Un iterador de `ArrayList` detecta que la lista ha cambiado sin contar con él y lanza `ConcurrentModificationException`. La documentación avisa de que no lo asegura en todos los casos.',
    },
    python: {
      noExiste:
        'Un iterador de lista guarda la lista y una posición, así que no lleva a memoria liberada. Quitar elementos mientras se recorre hace que se salte algunos.',
    },
    rust: {
      como: 'No compila. Mientras exista una referencia a un elemento, el préstamo impide modificar el vector.',
      codigo: 'let primera = &notas[0];\nnotas.push(8); // error[E0502]\nprintln!("{primera}");',
    },
    cuda: {
      como: 'Las mismas reglas de C++. Además, si un `thrust::device_vector` se muda, los punteros que ya se habían pasado a un kernel llevan al trozo viejo.',
    },
  },
  vecinos: [
    {
      termino: 'uso-tras-liberar',
      vinculo: 'se-distingue-de',
      explicacion:
        'La invalidación avisa de que no se puede usar. El uso tras liberar es usarlo de todas formas, cuando el trozo ya se había liberado.',
    },
    {
      termino: 'puntero-colgante',
      vinculo: 'se-distingue-de',
      explicacion:
        'Un puntero colgante apunta a un objeto que ya no existe. Un iterador inválido puede apuntar a uno que existe y no es el suyo.',
    },
  ],
  citas: [
    { recurso: '07-spec-2026-wg21-cpp26-n5050', lugar: '§23.3.13.3 y §23.3.13.5' },
    { recurso: '07-spec-2026-wg21-cpp26-n5050', lugar: '§23.3.5.4 y §23.3.11.4' },
  ],
});
