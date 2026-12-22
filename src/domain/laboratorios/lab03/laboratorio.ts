import type { Laboratorio } from '#dominio/laboratorios/nucleo/motor.ts';

const portada: Laboratorio = {
  id: 'lab03',
  titulo: 'De una dirección a un sitio en la RAM',
  resumen:
    'Qué hace el procesador con cada dirección, qué hace el sistema operativo cuando detrás no hay nada y a quién echa cuando no cabe todo.',
  mesas: ['traduccion', 'reemplazo'],
  previstas: ['fallos'],
};

export default portada;
