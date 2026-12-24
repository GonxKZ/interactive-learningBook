import { definirTermino } from '#dominio/ontologia/termino.ts';

export default definirTermino({
  id: 'frente-de-onda',
  nombre: 'frente de onda',
  ingles: 'wavefront',
  variantes: ['frentes de onda', 'wavefront', 'wavefronts'],
  necesidad:
    'AMD agrupa los hilos para darles las instrucciones de una en una, como NVIDIA, y en sus manuales el grupo tiene otro nombre y otro tamaño.',
  definicion:
    'Grupo de hilos que una GPU de AMD ejecuta a la vez, con la misma instrucción para todos. En la arquitectura CDNA, la de los centros de datos, son 64. En RDNA, la de las tarjetas de jugar, el compilador elige entre 32 y 64.',
  frontera:
    'La máscara que dice qué hilos están activos es un registro que el programa lee y escribe con instrucciones normales, y mide un bit por hilo. En los manuales de HIP el mismo grupo se llama warp.',
  falsosAmigos: [
    {
      palabra: 'wavefront',
      idioma: 'en',
      aclaracion:
        'En otros libros es la línea de casillas de una matriz que ya se pueden calcular, porque las de antes están hechas. Eso es un orden de trabajo.',
    },
  ],
  lenguajes: null,
  vecinos: [
    {
      termino: 'warp',
      vinculo: 'se-distingue-de',
      explicacion: 'Es la misma idea en las GPU de NVIDIA, y allí mide 32 hilos en todas.',
    },
    { termino: 'subgrupo', vinculo: 'es-un', explicacion: 'Es el de las GPU de AMD.' },
  ],
  citas: [
    { recurso: '17-2024-amd-mi300-cdna3-isa', lugar: 'págs. 12 y 17 del PDF' },
    { recurso: '17-2026-amd-rocm-hip-model', lugar: '§Warp (or Wavefront)' },
  ],
});
