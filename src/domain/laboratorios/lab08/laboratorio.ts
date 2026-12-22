/** Portada del laboratorio 8. */
import type { Laboratorio } from '#dominio/laboratorios/nucleo/motor.ts';

const portada: Laboratorio = {
  id: 'lab08',
  titulo: 'Lo que toca cada estructura de datos',
  resumen:
    'La misma operación vista a la vez en el dibujo de los libros y en la memoria, con las líneas de 64 bytes que se van encendiendo.',
  mesas: ['conjunto-disperso'],
  previstas: ['tablas', 'arboles', 'intervalos', 'secuencias', 'disposiciones'],
};

export default portada;
