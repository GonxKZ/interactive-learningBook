import { definirTermino } from '#dominio/ontologia/termino.ts';

export default definirTermino({
  id: 'ocultacion-de-latencia',
  nombre: 'ocultación de latencia',
  ingles: 'latency hiding',
  variantes: ['ocultar la latencia', 'tapar la espera', 'latency hiding', 'latency tolerance'],
  necesidad:
    'Un dato que viene de la memoria tarda cientos de ciclos, y un núcleo que se queda esperándolo no hace nada en todo ese tiempo.',
  definicion:
    'Hacer que el núcleo trabaje en otra cosa mientras llega el dato, de manera que la espera no se note en el tiempo total.',
  frontera:
    'El dato tarda lo mismo, y a veces más. Quien lo pidió sigue esperando. Lo que se evita es que espere también el núcleo.',
  falsosAmigos: [
    {
      palabra: 'ocultar',
      idioma: 'es',
      aclaracion: 'La latencia no desaparece. Si falta otro trabajo que hacer, vuelve a verse entera.',
    },
  ],
  lenguajes: null,
  vecinos: [
    {
      termino: 'multihilo-de-grano-fino',
      vinculo: 'se-implementa-con',
      explicacion: 'Es como lo hace una GPU.',
    },
    {
      termino: 'latencia',
      vinculo: 'presupone',
      explicacion: 'Es lo que se tapa, y no cambia.',
    },
  ],
  citas: [
    { recurso: '17-2025-stanford-cs149-multicore-simd', lugar: 'diap. 69 y 86' },
    { recurso: '17-2024-eth-mutlu-gpu-architecture', lugar: 'diap. 14' },
  ],
});
