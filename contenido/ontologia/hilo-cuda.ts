import { definirTermino } from '#dominio/ontologia/termino.ts';

export default definirTermino({
  id: 'hilo-cuda',
  nombre: 'hilo',
  ingles: 'thread',
  variantes: ['hilo de la GPU', 'hilos de la GPU', 'hilo de CUDA'],
  necesidad:
    'Para que un millón de datos se traten a la vez hace falta algo que lleve la cuenta de cada uno.',
  definicion:
    'Una ejecución del kernel, con su número, sus registros y su punto del programa. En un lanzamiento hay tantos como bloques por hilos de cada bloque.',
  frontera:
    'No lo conoce el sistema operativo. No se puede crear uno suelto, ni ponerle prioridad, ni esperar a que acabe ese y no los demás.',
  falsosAmigos: [
    {
      palabra: 'hilo',
      idioma: 'es',
      aclaracion:
        'El de la CPU lo crea y lo reparte el sistema, y tiene una pila de megabytes. Cuando hace falta distinguirlos, el libro dice de cuál habla.',
    },
  ],
  lenguajes: null,
  vecinos: [
    {
      termino: 'bloque-de-hilos',
      vinculo: 'parte-de',
      explicacion: 'Siempre va en un bloque, aunque sea de uno solo.',
    },
  ],
  citas: [{ recurso: '17-2026-nvidia-cuda-programming-guide-13-5', lugar: '§1.2.2.1' }],
});
