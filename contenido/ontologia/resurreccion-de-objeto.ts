import { definirTermino } from '#dominio/ontologia/termino.ts';

export default definirTermino({
  id: 'resurreccion-de-objeto',
  nombre: 'resurrección',
  ingles: 'object resurrection',
  variantes: ['resurrección de un objeto', 'resucitar', 'resurrection'],
  necesidad:
    'El recolector ha decidido que un objeto sobra y le deja ejecutar una última función. Esa función puede guardarlo en una variable global.',
  definicion:
    'Que un objeto dado por inalcanzable vuelva a serlo porque su propio [[finalizador]] deja una referencia a él en algún sitio.',
  frontera:
    'Nadie ha recuperado una memoria ya liberada. El objeto seguía entero, porque el finalizador se ejecuta antes. Lo que obliga es a volver a mirar si se llega a él antes de liberarlo.',
  falsosAmigos: [],
  lenguajes: {
    c: { noExiste: 'No hay finalizadores.' },
    cpp: {
      noExiste: 'Guardar `this` en un destructor deja un puntero colgante. El objeto se destruye igual.',
    },
    java: {
      como: 'Con `finalize`, que se llama una sola vez por objeto. Con `Cleaner` no se puede, porque la acción no ve el objeto.',
      codigo: 'protected void finalize() { salvado = this; }',
    },
    python: { como: 'Con `__del__`, que tampoco se llama dos veces.' },
    rust: { noExiste: '`drop` recibe un préstamo que acaba con la función.' },
    cuda: { noExiste: 'No hay finalizadores.' },
  },
  vecinos: [
    {
      termino: 'finalizador',
      vinculo: 'presupone',
      explicacion: 'Es el único código que se ejecuta en ese momento.',
    },
    {
      termino: 'puntero-colgante',
      vinculo: 'se-distingue-de',
      explicacion: 'Quien usa un objeto resucitado usa un objeto que existe.',
    },
  ],
  citas: [
    { recurso: '09-2022-jep-421-deprecate-finalization', lugar: '«Unconstrained behavior»' },
    { recurso: '09-2013-pep-0442-safe-object-finalization', lugar: '«Definitions»' },
  ],
});
