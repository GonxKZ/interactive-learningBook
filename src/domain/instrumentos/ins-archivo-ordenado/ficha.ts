import type { FichaDeMesa } from '#dominio/laboratorios/nucleo/motor.ts';

export const ficha: FichaDeMesa = {
  id: 'ins-archivo-ordenado',
  titulo: 'Un array ordenado con huecos',
  resumen:
    'Claves que entran en un array de 32 casillas sin que se pierda el orden. Se elige cuál entra, se ve qué trozo se vuelve a repartir y se cuentan los elementos que se mueven.',
  representa: [
    'Ventanas de 4, 8, 16 y 32 casillas, y cuántas claves admite cada una antes de darse por llena.',
    'Que al repartir una ventana los huecos quedan entre las claves, todos parecidos.',
    'El mismo array sin huecos, para comparar.',
  ],
  omite: [
    'Cómo se encuentra el sitio de la clave, que cuesta una búsqueda.',
    'El cambio a un array del doble cuando este se queda sin sitio.',
    'El borrado, que reparte de la misma manera cuando una ventana se queda demasiado vacía.',
    'Los límites exactos de cada artículo. Aquí van del lleno a la mitad, bajando lo mismo en cada piso.',
  ],
  fuentes: [
    { recurso: 'mit-6851-lec8', lugar: 'p. 1 a 3' },
    { recurso: 'bender-demaine-2005-cobtree', lugar: 'p. 1' },
  ],
};
