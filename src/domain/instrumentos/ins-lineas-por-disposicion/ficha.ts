import type { FichaDeMesa } from '#dominio/laboratorios/nucleo/motor.ts';

export const ficha: FichaDeMesa = {
  id: 'ins-lineas-por-disposicion',
  titulo: 'Las líneas que trae cada manera de guardar',
  resumen:
    'Treinta y dos partículas de 64 bytes guardadas de cuatro maneras. Se elige qué se hace con ellas y se ve qué líneas viajan y cuántos de sus bytes se usan.',
  representa: [
    'En qué byte cae cada campo si el array empieza donde empieza una línea.',
    'Que una línea viaja entera, y que una vez traída no hace falta traerla otra vez.',
    'Cuatro trabajos: mover, leer un solo campo, mover una partícula suelta y pintar.',
  ],
  omite: [
    'El tamaño de la caché. Con treinta y dos partículas todo cabe. Con cuatro millones, en cada paso hay que volver a traerlo todo.',
    'Las líneas cambiadas, que además hay que devolver a la memoria.',
    'Lo que se tarda. Traer pocas líneas de muchos sitios puede costar más que traer muchas seguidas.',
  ],
  fuentes: [
    { recurso: 'slotin-2022-alg-02_aos_soa', lugar: 'Experiment' },
    { recurso: 'chilimbi-2000-cache-conscious', lugar: 'p. 3, figura 2' },
  ],
};
