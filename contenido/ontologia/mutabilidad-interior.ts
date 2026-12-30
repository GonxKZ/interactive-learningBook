import { definirTermino } from '#dominio/ontologia/termino.ts';

export default definirTermino({
  id: 'mutabilidad-interior',
  nombre: 'mutabilidad interior',
  ingles: 'interior mutability',
  variantes: ['interior mutability', 'mutabilidad interna', 'celda de Rust', 'celdas de Rust'],
  necesidad:
    'Un nodo de un grafo tiene a varios apuntándole, y alguno tiene que poder cambiarlo. Con una referencia compartida de Rust no se puede.',
  definicion:
    'Lo que tienen los tipos de Rust que dejan cambiar su contenido a través de una referencia compartida. Cada uno se asegura a su manera de que nadie esté mirando en ese momento. `Cell` no presta nunca lo de dentro, `RefCell` lleva la cuenta al ejecutar y `Mutex` hace esperar.',
  frontera:
    'La regla de los préstamos sigue en pie. Lo que cambia es quién la comprueba. Y escribir detrás de una `&` sin uno de estos tipos es comportamiento indefinido.',
  falsosAmigos: [
    {
      palabra: 'mutabilidad',
      idioma: 'es',
      aclaracion:
        'Una variable `let mut` se puede cambiar porque solo tiene un nombre. Aquí se cambia algo que tiene varios.',
    },
  ],
  lenguajes: {
    c: { como: 'Un puntero a `const` no impide que el dato cambie por otro lado.' },
    cpp: {
      como: 'Lo que más se parece es `mutable`, que deja cambiar un miembro desde un método `const`. Nadie comprueba que no haya otro mirando.',
      codigo: 'mutable int visitas = 0;',
    },
    java: { noExiste: 'Todas las referencias dejan cambiar el objeto.' },
    python: { noExiste: 'Todos los nombres dejan cambiar el objeto, si es de los que cambian.' },
    rust: {
      como: 'Con `Cell`, `RefCell`, `OnceCell`, `Mutex`, `RwLock`, `OnceLock` y los tipos atómicos.',
      codigo: 'let visitas = Cell::new(0);\nlet una = &visitas;\nuna.set(una.get() + 1);',
    },
    cuda: { noExiste: 'Es C++, con su `mutable`.' },
  },
  vecinos: [
    {
      termino: 'prestamo',
      vinculo: 'presupone',
      explicacion: 'Es una salida para lo que la regla de los préstamos no deja escribir.',
    },
  ],
  citas: [
    { recurso: '10-2026-rust-std-cell', lugar: '«Shareable mutable containers»' },
    { recurso: '10-2026-rust-std-unsafecell', lugar: 'Descripción de `UnsafeCell`' },
  ],
});
