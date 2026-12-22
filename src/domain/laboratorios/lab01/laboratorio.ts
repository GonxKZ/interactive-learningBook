import type { Laboratorio } from '#dominio/laboratorios/nucleo/motor.ts';

const portada: Laboratorio = {
  id: 'lab01',
  titulo: 'Los mismos bits, muchos significados',
  resumen: 'En la memoria solo hay bits, y lo que valen depende de quién los lee.',
  mesas: ['enteros', 'coma-flotante'],
  previstas: ['bytes', 'texto'],
};

export default portada;
