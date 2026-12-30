import { definirTermino } from '#dominio/ontologia/termino.ts';

export default definirTermino({
  id: 'computacion-orientada-a-caudal',
  nombre: 'computación orientada a caudal',
  ingles: 'throughput computing',
  variantes: ['máquina de caudal', 'máquinas de caudal', 'throughput-oriented', 'throughput computing'],
  necesidad:
    'Hay problemas con millones de partes iguales. En ellos da lo mismo cuándo acaba cada parte, y lo que se quiere es que el conjunto acabe pronto.',
  definicion:
    'Manera de diseñar un procesador en la que se acepta que cada hilo vaya más despacio, a cambio de que entre todos hagan más cuentas por segundo.',
  frontera:
    'Solo sale a cuenta si hay trabajo para todos los hilos. Con uno solo es peor que la máquina que se diseñó para que uno acabara pronto.',
  falsosAmigos: [
    {
      palabra: 'throughput',
      idioma: 'en',
      aclaracion:
        'Al hablar de una instrucción es cuántas salen por ciclo de una unidad. Aquí es la máquina entera la que se piensa para que salgan muchas.',
    },
  ],
  lenguajes: null,
  vecinos: [
    {
      termino: 'caudal',
      vinculo: 'presupone',
      explicacion: 'Es lo que intenta hacer grande.',
    },
    {
      termino: 'latencia',
      vinculo: 'se-distingue-de',
      explicacion: 'Es lo que cede para conseguirlo.',
    },
  ],
  citas: [
    { recurso: '17-2025-stanford-cs149-multicore-simd', lugar: 'diap. 74' },
    { recurso: '17-2026-nvidia-cuda-programming-guide-13-5', lugar: '§1.1.2' },
  ],
});
