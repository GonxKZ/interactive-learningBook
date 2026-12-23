import { definirTermino } from '#dominio/ontologia/termino.ts';

export default definirTermino({
  id: 'recolector-exacto',
  nombre: 'recolector exacto',
  ingles: 'precise garbage collector',
  variantes: ['recolectores exactos', 'recolección exacta', 'exact GC', 'precise GC', 'accurate GC'],
  necesidad:
    'Para mover un objeto hay que cambiar todas las referencias que lo señalan, sin dejarse ninguna y sin tocar un número que se le parezca.',
  definicion:
    'El que sabe, en cada registro, en cada casilla de la pila y en cada campo, si lo que hay es una referencia.',
  frontera:
    'Se lo tiene que decir quien compila. Exacto no quiere decir que solo se quede con lo que se va a usar.',
  falsosAmigos: [
    {
      palabra: 'exacto',
      idioma: 'es',
      aclaracion: 'No se refiere al momento en que recoge ni a cuánta memoria recupera.',
    },
  ],
  lenguajes: null,
  vecinos: [
    {
      termino: 'recolector-conservador',
      vinculo: 'alternativa-a',
      explicacion: 'El otro lo adivina por el valor.',
    },
    {
      termino: 'conjunto-raiz',
      vinculo: 'presupone',
      explicacion: 'Donde más cuesta saberlo es en las raíces.',
    },
  ],
  citas: [
    { recurso: '09-1988-boehm-weiser-gc-uncooperative-environment', lugar: 'pp. 4 y 5' },
    { recurso: '09-1992-wilson-uniprocessor-garbage-collection-techniques', lugar: '§2.6, pp. 15 y 16' },
  ],
});
