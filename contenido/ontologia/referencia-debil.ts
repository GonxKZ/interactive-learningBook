import { definirTermino } from '#dominio/ontologia/termino.ts';

export default definirTermino({
  id: 'referencia-debil',
  nombre: 'referencia débil',
  ingles: 'weak reference',
  variantes: ['referencias débiles', 'weak reference', 'weak references', 'WeakReference'],
  necesidad:
    'Un programa quiere apuntar algo sobre cada foto que tenga abierta, sin ser él quien obligue a tenerla abierta.',
  definicion:
    'Referencia que no cuenta como camino para el recolector. Mientras alguien más sujete el objeto, lo da. Después da `null`.',
  frontera:
    'No avisa a tiempo. Entre que el objeto deja de estar sujeto y que pasa el recolector, todavía lo da. Tampoco vale para guardar algo por si se vuelve a pedir, porque la primera recolección se lo lleva.',
  falsosAmigos: [
    {
      palabra: 'puntero débil',
      idioma: 'es',
      aclaracion: 'El de C++ pregunta a un contador, y sabe en el acto que el objeto ha muerto.',
    },
  ],
  lenguajes: {
    c: { noExiste: 'No hay recolector que la entienda.' },
    cpp: {
      como: '`std::weak_ptr` hace lo mismo con contadores.',
      codigo: 'if (auto p = w.lock()) usar(*p);',
    },
    java: { como: '`WeakReference`, y los mapas `WeakHashMap`.', codigo: 'Foto f = ref.get(); // o null' },
    python: {
      como: '`weakref.ref`, `WeakValueDictionary` y otros. En CPython se entera en cuanto el contador llega a cero.',
      codigo: 'r = weakref.ref(foto)',
    },
    rust: { como: '`Weak`, de `Rc` y de `Arc`, con contadores.', codigo: 'w.upgrade()' },
    cuda: { noExiste: 'No hay recolector.' },
  },
  vecinos: [
    {
      termino: 'puntero-debil',
      vinculo: 'se-distingue-de',
      explicacion: 'Es la misma idea con un contador en lugar de un recolector.',
    },
    {
      termino: 'alcanzabilidad',
      vinculo: 'presupone',
      explicacion: 'Es la flecha que no se sigue al marcar.',
    },
  ],
  citas: [
    { recurso: '09-2026-java-lang-ref-package-javadoc', lugar: '«Reachability»' },
    { recurso: '09-2026-python-library-weakref', lugar: 'introducción' },
  ],
});
