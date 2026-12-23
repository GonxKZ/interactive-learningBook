import { definirTermino } from '#dominio/ontologia/termino.ts';

export default definirTermino({
  id: 'puntero-debil',
  nombre: 'puntero débil',
  ingles: 'weak pointer',
  variantes: [
    'punteros débiles',
    'referencia débil',
    'referencias débiles',
    'weak pointer',
    'weak reference',
  ],
  necesidad:
    'Una cámara sigue a una partícula que puede morir en cualquier momento. Si la tuviera como dueña, no moriría. Si guardara su dirección, un día miraría donde ya no hay nada.',
  definicion:
    'Puntero que no cuenta como dueño y al que se le puede preguntar si el objeto sigue vivo. En C++ es `std::weak_ptr`, y para usar el objeto hay que pedirle un `std::shared_ptr` con `lock()`.',
  frontera:
    'No se puede usar directamente, y es a propósito. Entre preguntar y usar, otro hilo podría liberar el objeto. `lock()` hace las dos cosas a la vez, y mientras se tenga lo que devuelve, el objeto no se muere.',
  falsosAmigos: [
    {
      palabra: 'símbolo débil',
      idioma: 'es',
      aclaracion: 'Es cosa del enlazador, una definición que otra puede sustituir.',
    },
  ],
  lenguajes: {
    c: { noExiste: 'No hay nadie que lleve la cuenta.' },
    cpp: {
      como: 'Se crea a partir de un `std::shared_ptr`.',
      codigo: 'if (auto p = sigue.lock()) usar(*p);',
    },
    java: {
      como: '`WeakReference`, que deja de dar el objeto cuando el recolector se lo lleva.',
      codigo: 'WeakReference<Textura> r',
    },
    python: { como: 'En el módulo `weakref`.', codigo: 'r = weakref.ref(x)' },
    rust: { como: '`Weak`, de `Rc` y de `Arc`.', codigo: 'if let Some(p) = sigue.upgrade()' },
    cuda: { noExiste: 'No lo hay.' },
  },
  vecinos: [
    { termino: 'bloque-de-control', vinculo: 'presupone', explicacion: 'Ahí es donde pregunta.' },
    {
      termino: 'puntero-colgante',
      vinculo: 'se-distingue-de',
      explicacion: 'El que cuelga no sabe que cuelga. Este lo dice.',
    },
  ],
  citas: [
    { recurso: '07-spec-2023-wg21-cpp23-n4950', lugar: '§20.3.2.3.1, párr. 1, y §20.3.2.3.6' },
    { recurso: '07-paper-2003-dimov-n1450-shared-weak-ptr', lugar: '«I.C»' },
  ],
});
