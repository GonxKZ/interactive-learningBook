import type { Laboratorio } from '#dominio/laboratorios/nucleo/motor.ts';

const portada: Laboratorio = {
  id: 'lab04',
  titulo: 'Qué hay en la memoria de un programa',
  resumen: 'Cada byte de un programa en marcha tiene un sitio y un motivo para estar en él.',
  mesas: ['struct'],
  previstas: ['mapa', 'asignadores', 'errores'],
};

export default portada;
