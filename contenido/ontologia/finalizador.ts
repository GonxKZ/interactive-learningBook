import { definirTermino } from '#dominio/ontologia/termino.ts';

export default definirTermino({
  id: 'finalizador',
  nombre: 'finalizador',
  ingles: 'finalizer',
  variantes: ['finalizadores', 'finalización', 'finalizer', 'finalization', 'finalize'],
  necesidad:
    'Un objeto tiene abierto un archivo y nadie lo ha cerrado. Cuando el recolector se lleve el objeto, no quedará quien sepa qué archivo era.',
  definicion:
    'Código que el sistema ejecuta cuando descubre que un objeto ya no se puede alcanzar, y antes de recuperar su memoria.',
  frontera:
    'No es un [[destructor]]. No se sabe cuándo se ejecuta ni en qué hilo, y puede no ejecutarse. Vale de último recurso, y no para liberar algo a su hora.',
  falsosAmigos: [
    {
      palabra: 'final',
      idioma: 'en',
      aclaracion:
        'En Java, `final` impide cambiar una variable y `finally` acompaña a `try`. Ninguno tiene que ver.',
    },
    {
      palabra: 'destructor',
      idioma: 'en',
      aclaracion: 'La sintaxis `~Clase()` de C# parece un destructor de C++ y es un finalizador.',
    },
  ],
  lenguajes: {
    c: { noExiste: 'No hay quien descubra que un objeto sobra.' },
    cpp: { noExiste: 'Tiene destructores, que se ejecutan en un punto conocido.' },
    java: {
      como: 'El método `finalize`, obsoleto desde Java 18. Hoy se usa `try` con el recurso entre paréntesis y, si el objeto no se puede cerrar, `Cleaner`.',
      codigo: 'protected void finalize()',
    },
    python: {
      como: 'El método `__del__`. En CPython se ejecuta al llegar el contador a cero, o cuando pasa el recolector de ciclos.',
      codigo: 'def __del__(self): ...',
    },
    rust: { noExiste: '`Drop` es un destructor.' },
    cuda: { noExiste: 'No hay recolector.' },
  },
  vecinos: [
    {
      termino: 'destructor',
      vinculo: 'se-distingue-de',
      explicacion:
        'El destructor se ejecuta donde acaba la vida del objeto. El finalizador, cuando alguien se da cuenta.',
    },
    {
      termino: 'recoleccion-de-basura',
      vinculo: 'presupone',
      explicacion: 'Es quien descubre que no se llega al objeto.',
    },
  ],
  citas: [
    { recurso: '09-2022-jep-421-deprecate-finalization', lugar: '«Finalization — and its flaws»' },
    {
      recurso: '09-2003-boehm-destructors-finalizers-and-synchronization-slides',
      lugar: '«Object Cleanup (2)»',
    },
  ],
});
