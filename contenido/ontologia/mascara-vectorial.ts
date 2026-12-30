import { definirTermino } from '#dominio/ontologia/termino.ts';

export default definirTermino({
  id: 'mascara-vectorial',
  nombre: 'máscara vectorial',
  ingles: 'vector mask',
  variantes: ['máscara', 'máscaras', 'predicado', 'opmask', 'vector mask'],
  necesidad:
    'Una instrucción vectorial hace lo mismo en todos los carriles, y a veces solo hay que hacerlo en algunos.',
  definicion:
    'Un sí o un no para cada [[carril]]. La instrucción que la recibe solo trabaja en los carriles que tienen un sí.',
  frontera:
    'Un carril con un no ocupa su sitio igual. La máscara decide qué se hace, y no por eso tarda menos la instrucción.',
  falsosAmigos: [
    {
      palabra: 'máscara de bits',
      idioma: 'es',
      aclaracion:
        'Es un número con el que se eligen bits de otro. Una máscara vectorial se guarda igual, y cada bit vale por un carril.',
    },
  ],
  lenguajes: null,
  vecinos: [
    { termino: 'carril', vinculo: 'presupone', explicacion: 'Hay un sí o un no para cada uno.' },
    {
      termino: 'divergencia-de-warp',
      vinculo: 'se-distingue-de',
      explicacion:
        'En una GPU las máscaras las lleva el propio chip cuando los hilos se separan. En una CPU las pone el compilador o quien programa.',
    },
  ],
  citas: [
    { recurso: 'intel-2026-sdm-vol1', lugar: '§15.6.1, pág. 393' },
    { recurso: 'arm-2026-aapcs64', lugar: '§5.7, pág. 17' },
  ],
});
