import { definirTermino } from '#dominio/ontologia/termino.ts';

export default definirTermino({
  id: 'dominancia',
  nombre: 'dominancia',
  ingles: 'dominance',
  variantes: ['dominador', 'dominadores', 'árbol de dominadores', 'dominator', 'dominator tree'],
  necesidad:
    'Un compilador solo puede usar en un punto un valor calculado en otro si está seguro de que el programa ha pasado antes por allí, fuera cual fuera el camino.',
  definicion:
    'Un bloque A domina a un bloque B cuando todos los caminos desde la entrada hasta B pasan por A. Cada bloque se domina a sí mismo. Entre los demás que lo dominan, el más cercano es su dominador inmediato, y colgando cada bloque del suyo sale el árbol de dominadores.',
  frontera:
    'Que A domine a B no quiere decir que B se ejecute después de A, porque el programa puede tomar otro camino, ni que haya una flecha de uno a otro. De los bloques a los que no se puede llegar desde la entrada no se dice nada.',
  falsosAmigos: [
    {
      palabra: 'postdominance',
      idioma: 'en',
      aclaracion:
        'La posdominancia mira hacia delante. A posdomina a B cuando todos los caminos desde B hasta la salida pasan por A.',
    },
  ],
  lenguajes: null,
  vecinos: [
    {
      termino: 'grafo-de-flujo-de-control',
      vinculo: 'presupone',
      explicacion: 'Es una relación entre los nodos de ese grafo.',
    },
    {
      termino: 'frontera-de-dominancia',
      vinculo: 'se-distingue-de',
      explicacion: 'La dominancia dice hasta dónde llega un bloque, y la frontera, dónde deja de llegar.',
    },
  ],
  citas: [
    { recurso: '06-2001-cooper-harvey-kennedy-simple-fast-dominance', lugar: 'p. 3 y 4' },
    { recurso: '06-2020-cornell-cs6120-lesson-05-global-analysis-dominance', lugar: '«Dominators»' },
  ],
});
