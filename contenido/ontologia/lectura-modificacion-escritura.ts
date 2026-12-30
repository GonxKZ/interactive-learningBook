import { definirTermino } from '#dominio/ontologia/termino.ts';

export default definirTermino({
  id: 'lectura-modificacion-escritura',
  nombre: 'lectura, modificación y escritura indivisible',
  ingles: 'atomic read-modify-write',
  variantes: ['read-modify-write', 'RMW', 'lectura-modificación-escritura'],
  necesidad:
    'Entre leer una variable y guardar el valor nuevo se puede colar otro hilo. Para arreglarlo solo con lecturas y escrituras hacen falta varias variables y una barrera, y el sitio que ocupan crece con el número de hilos.',
  definicion:
    'Operación que lee una posición de memoria, calcula un valor y lo guarda sin que ningún otro hilo pueda escribir entre la lectura y la escritura.',
  frontera:
    'Es indivisible sobre una sola variable, de 8 bytes o de 16 según el procesador. Dos seguidas, cada una indivisible, no lo son juntas.',
  falsosAmigos: [
    {
      palabra: 'atomic load',
      idioma: 'en',
      aclaracion:
        'Una lectura atómica seguida de una escritura atómica son dos operaciones. En medio cabe cualquiera.',
    },
    {
      palabra: 'volatile',
      idioma: 'en',
      aclaracion:
        '`n++` con una variable `volatile` sigue siendo una lectura y una escritura separadas, en C, en C++ y en Java.',
    },
  ],
  lenguajes: {
    c: {
      como: 'Las funciones de `<stdatomic.h>`. `n++` sobre una variable `_Atomic` también lo es.',
      codigo: 'atomic_fetch_add(&n, 1);\natomic_exchange(&ocupado, true);',
    },
    cpp: {
      como: 'Los métodos de `std::atomic`.',
      codigo: 'n.fetch_add(1);\nocupado.exchange(true);',
    },
    java: {
      como: 'Los métodos de `AtomicInteger` y de las demás clases de su paquete.',
      codigo: 'n.getAndAdd(1);\nocupado.getAndSet(true);',
    },
    python: {
      noExiste: 'No hay operaciones atómicas en el lenguaje. Se usa un `threading.Lock`.',
    },
    rust: {
      como: 'Los métodos de los tipos de `std::sync::atomic`, que piden siempre el orden.',
      codigo: 'n.fetch_add(1, Ordering::Relaxed);',
    },
    cuda: {
      como: '`atomicAdd` y su familia, sobre la memoria de la tarjeta o la compartida de un bloque.',
      codigo: 'atomicAdd(&n, 1);',
    },
  },
  vecinos: [
    {
      termino: 'comparar-e-intercambiar',
      vinculo: 'presupone',
      explicacion: 'Es la más general de su clase. Con ella se pueden hacer las demás.',
    },
    {
      termino: 'coherencia-de-cache',
      vinculo: 'se-implementa-con',
      explicacion: 'El núcleo consigue la línea para él solo y no la suelta hasta haber terminado.',
    },
  ],
  citas: [
    { recurso: 'intel-2026-sdm-vol3a', lugar: '§11.1.2.1 y §11.1.4' },
    { recurso: 'riscv-2026-isa-spec', lugar: '§5.2 y §5.6' },
  ],
});
