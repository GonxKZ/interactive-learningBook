import { definirTermino } from '#dominio/ontologia/termino.ts';

export default definirTermino({
  id: 'ajuste-automatico',
  nombre: 'ajuste automático',
  ingles: 'autotuning',
  variantes: ['autotuning', 'auto-tuning', 'ajustar automáticamente'],
  necesidad:
    'El tamaño de las teselas, los búferes y el orden de los bloques se estorban entre sí. No hay una cuenta que diga qué combinación irá mejor en una tarjeta concreta.',
  definicion:
    'Ejecutar el mismo kernel con muchas configuraciones, cronometrarlas y quedarse con la más rápida para esas medidas.',
  frontera:
    'Solo sabe de lo que ha medido. Con otro tamaño, otra tarjeta u otra carga, la ganadora puede ser distinta.',
  falsosAmigos: [
    {
      palabra: 'ajuste fino',
      idioma: 'es',
      aclaracion:
        'En inglés, fine-tuning. Es seguir entrenando una red ya entrenada, y no tiene que ver con la velocidad.',
    },
  ],
  lenguajes: null,
  vecinos: [
    {
      termino: 'programacion-por-teselas',
      vinculo: 'presupone',
      explicacion: 'Con las teselas en parámetros, cambiar de configuración no obliga a tocar el kernel.',
    },
  ],
  citas: [
    { recurso: '17-2026-openai-triton-matmul-tutorial', lugar: '«Final Result»' },
    { recurso: '17-2019-tillet-kung-cox-triton-mapl', lugar: '§5.3, pág. 7' },
  ],
});
