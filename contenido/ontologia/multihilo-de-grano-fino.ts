import { definirTermino } from '#dominio/ontologia/termino.ts';

export default definirTermino({
  id: 'multihilo-de-grano-fino',
  nombre: 'multihilo de grano fino',
  ingles: 'fine-grained multithreading',
  variantes: ['multihilo intercalado', 'fine-grained multithreading', 'interleaved multi-threading', 'FGMT'],
  necesidad:
    'Si para dejar a un hilo y seguir con otro hay que guardar sus registros en la memoria, cambiar cuesta más que la espera que se quería aprovechar.',
  definicion:
    'El núcleo guarda dentro los registros de varios hilos y en cada ciclo elige de cuál ejecuta la siguiente instrucción.',
  frontera:
    'Lo hace el procesador, sin que se entere el sistema operativo. El número de hilos entre los que puede elegir lo pone el sitio que hay para sus registros.',
  falsosAmigos: [
    {
      palabra: 'cambio de contexto',
      idioma: 'es',
      aclaracion:
        'Ese lo hace el sistema operativo, guarda los registros en la memoria y cuesta miles de ciclos. Este no guarda nada.',
    },
  ],
  lenguajes: null,
  vecinos: [
    {
      termino: 'ocultacion-de-latencia',
      vinculo: 'presupone',
      explicacion: 'Es para lo que se inventó.',
    },
  ],
  citas: [
    { recurso: '17-2024-eth-mutlu-gpu-architecture', lugar: 'diap. 14' },
    { recurso: '17-2025-stanford-cs149-multicore-simd', lugar: 'diap. 88' },
  ],
});
