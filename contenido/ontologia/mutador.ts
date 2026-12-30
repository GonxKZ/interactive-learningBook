import { definirTermino } from '#dominio/ontologia/termino.ts';

export default definirTermino({
  id: 'mutador',
  nombre: 'mutador',
  ingles: 'mutator',
  variantes: ['el mutador', 'mutator', 'mutators'],
  necesidad:
    'Al hablar de recolectores hay dos programas trabajando sobre los mismos objetos, y hay que poder nombrarlos.',
  definicion:
    'El programa de verdad, visto por el recolector. Es quien crea objetos y cambia a dónde apuntan.',
  frontera:
    'Es un papel y no un hilo. Un mismo hilo hace de mutador hasta que se queda sin memoria, y entonces puede ponerse a recoger.',
  falsosAmigos: [
    {
      palabra: 'mutable',
      idioma: 'es',
      aclaracion:
        'Un objeto mutable se puede cambiar. El mutador es quien cambia las referencias, también si el lenguaje es casi todo inmutable.',
    },
  ],
  lenguajes: null,
  vecinos: [
    {
      termino: 'recoleccion-de-basura',
      vinculo: 'presupone',
      explicacion: 'El nombre solo tiene sentido al lado de un recolector.',
    },
    { termino: 'parar-el-mundo', vinculo: 'se-distingue-de', explicacion: 'Es a quien se para.' },
  ],
  citas: [{ recurso: '09-1975-dijkstra-et-al-ewd520-on-the-fly-gc', lugar: 'EWD520-3' }],
});
