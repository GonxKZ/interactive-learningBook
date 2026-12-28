import { definirTermino } from '#dominio/ontologia/termino.ts';

export default definirTermino({
  id: 'guardia-raii',
  nombre: 'guardián',
  ingles: 'RAII guard',
  variantes: ['guardianes', 'RAII guard', 'guardia RAII'],
  necesidad:
    'Hay cosas que solo se pueden tocar entre dos pasos, como lo que protege un cerrojo, que hay que cerrar antes y abrir después. Si el segundo paso es una función que hay que acordarse de llamar, un día se olvida.',
  definicion:
    'Objeto que da acceso a otra cosa mientras vive y que, al destruirse, la deja como tiene que estar. En Rust, además, ninguna referencia sacada a través de él puede durar más que él.',
  frontera:
    'Que su destructor se ejecute no está asegurado. En Rust, `mem::forget` lo evita sin `unsafe`, y un ciclo de punteros que cuentan dueños también. No se le puede confiar algo de lo que dependa que el resto del programa sea correcto.',
  falsosAmigos: [
    {
      palabra: 'guarda de ámbito',
      idioma: 'es',
      aclaracion:
        'Esa guarda una acción cualquiera y no da acceso a nada. El guardián es el único camino para llegar a lo que guarda.',
    },
  ],
  lenguajes: {
    c: { noExiste: 'Se llama a la segunda función a mano, en cada salida.' },
    cpp: {
      como: '`std::lock_guard` hace la mitad. Suelta el cerrojo al morir, y a lo que protege se llega sin pasar por él, así que nadie avisa de que falta.',
      codigo: 'std::lock_guard guardian{cerrojo};',
    },
    java: { noExiste: 'El `try` con recursos llama a `close()`, si quien lo usa lo escribe.' },
    python: { noExiste: 'Se usa `with`, que llama a `__exit__` al salir del bloque.' },
    rust: {
      como: 'Un tipo con una referencia dentro y un `Drop`. Lo devuelven `Mutex::lock` y `RefCell::borrow_mut`.',
      codigo: 'let mut cuenta = cerrojo.lock().unwrap();\n*cuenta += 1;',
    },
    cuda: { como: 'En el código de la CPU, como en C++.' },
  },
  vecinos: [
    { termino: 'raii', vinculo: 'es-un', explicacion: 'Lo que hace al morir lo hace su destructor.' },
    {
      termino: 'guarda-de-ambito',
      vinculo: 'se-distingue-de',
      explicacion: 'Una guarda actúa al salir. Un guardián, además, deja pasar mientras tanto.',
    },
  ],
  citas: [
    { recurso: '10-2026-rust-design-patterns-print', lugar: '«RAII with guards»' },
    { recurso: '10-2026-rust-std-mem-forget', lugar: '«Safety»' },
  ],
});
