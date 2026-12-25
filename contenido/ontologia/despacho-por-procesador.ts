import { definirTermino } from '#dominio/ontologia/termino.ts';

export default definirTermino({
  id: 'despacho-por-procesador',
  nombre: 'despacho por procesador',
  ingles: 'CPU dispatching',
  variantes: [
    'despacho dinámico por procesador',
    'CPU dispatching',
    'CPU dispatch',
    'runtime dispatch',
    'function multiversioning',
  ],
  necesidad:
    'Un programa que se reparte ya compilado llega a procesadores con instrucciones distintas. Si usa las más nuevas, en los viejos se muere, y si no las usa, en los nuevos va más despacio de lo que podría.',
  definicion:
    'Llevar en el mismo ejecutable varias versiones de una función y elegir una cuando el programa ya está en marcha, según las instrucciones que anuncia el procesador.',
  frontera:
    'Se elige una vez, antes de entrar en el bucle. Si se elige en cada número, cuesta más que lo que se gana. Las demás versiones siguen ocupando sitio y hay que probarlas igual, aunque en tu máquina no se ejecuten.',
  falsosAmigos: [
    {
      palabra: 'dynamic dispatch',
      idioma: 'en',
      aclaracion:
        'Casi siempre quiere decir elegir un método según el tipo del objeto. Aquí se elige según el procesador, y sale lo mismo durante toda la ejecución.',
    },
  ],
  lenguajes: {
    c: {
      como: 'Con `target_clones` en GCC y Clang, o a mano, con `__builtin_cpu_supports` y un puntero a función.',
      codigo:
        '__attribute__((target_clones("arch=x86-64-v4", "default")))\nvoid suma(float *y, const float *x, int n);',
    },
    cpp: { como: 'Igual que en C. Highway y la biblioteca de Agner Fog traen su propia manera.' },
    java: { como: 'Lo hace la máquina virtual, que compila en el procesador en el que se ejecuta.' },
    python: { como: 'Lo hacen por dentro las bibliotecas escritas en C, como NumPy.' },
    rust: {
      como: 'Con `is_x86_feature_detected!` y funciones marcadas con `#[target_feature]`.',
      codigo: 'if is_x86_feature_detected!("avx2") { unsafe { suma_avx2(y, x) } } else { suma(y, x) }',
    },
    cuda: {
      como: '`nvcc` puede meter en el ejecutable una versión para cada arquitectura de GPU, y el controlador carga la que le va bien a la que haya.',
    },
  },
  vecinos: [
    {
      termino: 'simd',
      vinculo: 'presupone',
      explicacion: 'Lo que cambia entre las versiones suele ser el ancho de los registros vectoriales.',
    },
    {
      termino: 'despacho-dinamico',
      vinculo: 'se-distingue-de',
      explicacion: 'Aquel mira el tipo del objeto en cada llamada, y este mira el procesador una vez.',
    },
  ],
  citas: [
    { recurso: 'google-2026-highway-quickref', lugar: '«Static vs. dynamic dispatch»' },
    { recurso: 'agner-2022-vcl-manual', lugar: '§9.9, pág. 81' },
  ],
});
