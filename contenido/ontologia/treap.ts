import { definirTermino } from '#dominio/ontologia/termino.ts';

export default definirTermino({
  id: 'treap',
  nombre: 'treap',
  ingles: 'treap',
  variantes: ['treaps', 'árbol montículo'],
  necesidad:
    'Un árbol hecho con las claves en un orden cualquiera sale bajo casi siempre. Lo que estropea la forma es que ese orden lo elige quien mete las claves.',
  definicion:
    'Árbol de búsqueda en el que cada nodo lleva además una prioridad sacada al azar, y ningún hijo la tiene mayor que su padre. Su forma es la que habría salido metiendo las claves por orden de prioridad.',
  frontera:
    'El azar está en las prioridades y no en las claves. Ningún orden de llegada lo estropea, aunque en teoría todas las prioridades podrían salir mal a la vez.',
  falsosAmigos: [
    {
      palabra: 'trap',
      idioma: 'en',
      aclaracion: 'La palabra junta *tree* y *heap*, árbol y montículo. No es ninguna trampa.',
    },
  ],
  lenguajes: null,
  vecinos: [
    { termino: 'arbol-binario-de-busqueda', vinculo: 'es-un', explicacion: 'Lo es por las claves.' },
    {
      termino: 'rotacion',
      vinculo: 'se-implementa-con',
      explicacion:
        'El nodo nuevo entra abajo y sube girando mientras su prioridad sea mayor que la de su padre.',
    },
    {
      termino: 'skip-list',
      vinculo: 'alternativa-a',
      explicacion: 'También se fía del azar, sin árbol y sin giros.',
    },
  ],
  citas: [{ recurso: 'seidel-aragon-1996-treaps', lugar: 'p. 5' }],
});
