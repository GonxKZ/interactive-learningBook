import { definirTermino } from '#dominio/ontologia/termino.ts';

export default definirTermino({
  id: 'barrera-de-memoria',
  nombre: 'barrera de memoria',
  ingles: 'memory barrier',
  variantes: ['memory barrier', 'memory fence'],
  necesidad:
    'La mayoría de los accesos se pueden cruzar sin que nadie lo note, y los modelos lo aprovechan. En los pocos sitios donde importa el orden hace falta una manera de pedirlo.',
  definicion:
    'Instrucción que ata los accesos a memoria de un hilo que van antes de ella con los que van después: todos los núcleos ven los primeros antes que los segundos. Según cuál sea, ata lecturas, escrituras o las dos cosas.',
  frontera:
    'Solo pone orden en los accesos de su propio hilo. No avisa a otros núcleos, no vacía la caché ni hace que las escrituras lleguen antes. Suele necesitar una compañera en el otro hilo. Y no convierte dos accesos en una operación atómica.',
  falsosAmigos: [
    {
      palabra: 'barrera',
      idioma: 'es',
      aclaracion:
        'En la programación con hilos, una barrera es también un punto en el que todos se esperan unos a otros (`pthread_barrier_wait`). Una barrera de memoria no espera a ningún hilo.',
    },
  ],
  lenguajes: null,
  vecinos: [
    {
      termino: 'consistencia-de-memoria',
      vinculo: 'presupone',
      explicacion: 'Qué barrera hace falta depende de lo que el modelo ya respeta.',
    },
    {
      termino: 'bufer-de-almacenamiento',
      vinculo: 'presupone',
      explicacion: 'En x86, la barrera completa hace esperar hasta que el búfer está vacío.',
    },
  ],
  citas: [
    { recurso: 'riscv-2026-isa-spec', lugar: '§2.1.7, pp. 38-39' },
    { recurso: 'intel-2026-sdm-vol3a', lugar: '§11.2.5' },
    { recurso: '12-linux-2026-memory-barriers', lugar: '«What may not be assumed about memory barriers?»' },
  ],
});
