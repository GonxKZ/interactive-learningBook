import { definirTermino } from '#dominio/ontologia/termino.ts';

export default definirTermino({
  id: 'referencia-fantasma',
  nombre: 'referencia fantasma',
  ingles: 'phantom reference',
  variantes: ['referencias fantasma', 'phantom reference', 'phantom references', 'PhantomReference'],
  necesidad:
    'Hay que cerrar un archivo cuando el objeto que lo usaba se haya ido, y quien lo cierre no debe poder tocar ese objeto.',
  definicion:
    'Referencia que nunca da el objeto. El recolector la deja en una cola cuando ya no se llega a él, y sirve para enterarse.',
  frontera:
    'No sirve para usar nada. `get()` devuelve `null` desde el principio. Lo que haga falta para limpiar tiene que estar guardado en otro sitio.',
  falsosAmigos: [
    {
      palabra: 'phantom type',
      idioma: 'en',
      aclaracion: 'Es un parámetro de tipo que no aparece en los datos. Se parece solo en el nombre.',
    },
  ],
  lenguajes: {
    c: { noExiste: 'No hay recolector.' },
    cpp: { noExiste: 'El destructor hace ese trabajo.' },
    java: {
      como: '`PhantomReference`, siempre con una cola. `Cleaner` está hecho con ellas.',
      codigo: 'new PhantomReference<>(objeto, cola)',
    },
    python: { como: 'Se parece `weakref.finalize`, que llama a una función cuando el objeto se ha ido.' },
    rust: { noExiste: '`Drop` hace ese trabajo.' },
    cuda: { noExiste: 'No hay recolector.' },
  },
  vecinos: [
    {
      termino: 'referencia-debil',
      vinculo: 'se-distingue-de',
      explicacion: 'La débil da el objeto mientras existe. Esta no lo da nunca.',
    },
    {
      termino: 'finalizador',
      vinculo: 'alternativa-a',
      explicacion: 'Avisa de lo mismo sin entregar el objeto, y así no puede volver.',
    },
  ],
  citas: [{ recurso: '09-2026-java-lang-ref-package-javadoc', lugar: '«Reachability» y «Notification»' }],
});
