import { definirTermino } from '#dominio/ontologia/termino.ts';

export default definirTermino({
  id: 'comparar-e-intercambiar',
  nombre: 'comparar e intercambiar',
  ingles: 'compare-and-swap',
  variantes: ['compare-and-swap', 'compare-and-exchange', 'CAS', 'compare_exchange'],
  necesidad:
    'Hay instrucciones indivisibles para sumar o para intercambiar, y no las hay para «quédate con el mayor» ni para cualquier otra cuenta que se te ocurra. Hace falta una con la que se puedan hacer todas.',
  definicion:
    'Operación indivisible que guarda un valor nuevo en una variable solo si contiene todavía el que esperabas, y dice si lo ha hecho.',
  frontera:
    'Compara el valor y no la historia. Si la variable ha cambiado y ha vuelto a valer lo mismo, da por bueno que no ha pasado nada.',
  falsosAmigos: [
    {
      palabra: 'swap',
      idioma: 'en',
      aclaracion: 'Un intercambio a secas escribe siempre. Este solo escribe si la comparación acierta.',
    },
    {
      palabra: 'CAS',
      idioma: 'en',
      aclaracion: 'En la memoria DRAM, CAS es la orden que elige la columna. Coinciden las letras.',
    },
  ],
  lenguajes: {
    c: {
      como: '`atomic_compare_exchange_weak` y `_strong`. La primera puede fallar sin motivo y se usa en un bucle.',
      codigo: 'while (!atomic_compare_exchange_weak(&n, &visto, f(visto))) {}',
    },
    cpp: {
      como: 'Los mismos nombres, como métodos. Si falla, deja en `visto` el valor que ha encontrado.',
      codigo: 'while (!n.compare_exchange_weak(visto, f(visto))) {}',
    },
    java: {
      como: '`compareAndSet` devuelve si ha podido. `updateAndGet` escribe el bucle por ti.',
      codigo: 'n.updateAndGet(visto -> f(visto));',
    },
    python: { noExiste: 'No la ofrece el lenguaje. Se usa un `threading.Lock`.' },
    rust: {
      como: 'Devuelve un `Result` con el valor encontrado. `fetch_update` escribe el bucle.',
      codigo: 'n.compare_exchange_weak(visto, nuevo, Release, Relaxed)',
    },
    cuda: {
      como: '`atomicCAS` devuelve siempre el valor que había.',
      codigo: 'int visto = atomicCAS(&n, esperado, nuevo);',
    },
  },
  vecinos: [
    {
      termino: 'lectura-modificacion-escritura',
      vinculo: 'es-un',
      explicacion: 'Lee, compara y guarda sin que nadie se cuele, que es lo que define a esa clase.',
    },
  ],
  citas: [
    { recurso: '07-spec-2023-wg21-cpp23-n4950', lugar: '[atomics.types.operations], párr. 21 a 27' },
    { recurso: '03-libro-2023-ostep-28-threads-locks', lugar: '§28.9, p. 10' },
  ],
});
