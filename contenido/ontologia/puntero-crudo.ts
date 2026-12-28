import { definirTermino } from '#dominio/ontologia/termino.ts';

export default definirTermino({
  id: 'puntero-crudo',
  nombre: 'puntero crudo',
  ingles: 'raw pointer',
  variantes: ['punteros crudos', '`*const T`', '`*mut T`'],
  necesidad:
    'Las referencias de Rust exigen que se sepa cuánto dura lo prestado y quién más lo mira, y hay estructuras y funciones de C en las que eso no se puede escribir.',
  definicion:
    'Un puntero de Rust, `*const T` o `*mut T`, del que el compilador no comprueba nada. Puede ser nulo, apuntar a memoria liberada o coincidir con otros. Crearlo se puede hacer en cualquier sitio, y para leer o escribir por él hace falta `unsafe`.',
  frontera:
    'No es una referencia sin comprobar. Una referencia tiene que apuntar bien desde que existe, y un puntero crudo solo cuando se usa.',
  falsosAmigos: [
    {
      palabra: 'raw',
      idioma: 'en',
      aclaracion:
        '«Crudo» quiere decir sin vigilancia. No dice nada de cómo está guardado, que es igual que una referencia.',
    },
  ],
  lenguajes: {
    c: { como: 'Cualquier puntero.', codigo: 'int *p;' },
    cpp: { como: 'Cualquier puntero que no vaya dentro de un puntero inteligente.', codigo: 'int* p;' },
    java: { noExiste: 'Las referencias no se pueden calcular ni quedar colgando.' },
    python: { como: 'Con `ctypes`.' },
    rust: {
      como: 'Con `&raw const`, `&raw mut` o a partir de una referencia.',
      codigo: 'let p = &raw const x;',
    },
    cuda: { como: 'Como en C++.' },
  },
  vecinos: [
    {
      termino: 'referencia',
      vinculo: 'se-distingue-de',
      explicacion: 'La referencia la vigila el compilador, y el puntero crudo no.',
    },
    {
      termino: 'procedencia',
      vinculo: 'presupone',
      explicacion: 'También un puntero crudo recuerda de qué memoria ha salido.',
    },
  ],
  citas: [{ recurso: '10-2026-rustonomicon-print', lugar: '«What Unsafe Rust Can Do»' }],
});
