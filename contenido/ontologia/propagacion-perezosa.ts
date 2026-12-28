import { definirTermino } from '#dominio/ontologia/termino.ts';

export default definirTermino({
  id: 'propagacion-perezosa',
  nombre: 'propagación perezosa',
  ingles: 'lazy propagation',
  variantes: ['lazy propagation', 'propagación diferida'],
  necesidad:
    'Un cambio afecta a un trozo entero de la lista, y llevarlo en el momento hasta cada elemento cuesta tanto como tener una lista corriente.',
  definicion:
    'Apuntar el cambio en los pocos nodos que cubren el trozo y no bajarlo a los hijos hasta que alguien tenga que pasar por allí.',
  frontera:
    'Los cambios aplazados se tienen que poder juntar en uno solo, y hay que poder saber cómo queda el resumen de un nodo sin mirar sus elementos.',
  falsosAmigos: [
    {
      palabra: 'evaluación perezosa',
      idioma: 'es',
      aclaracion:
        'Es no calcular una expresión hasta que se usa. Aquí lo que se retrasa es un cambio en unos datos.',
    },
  ],
  lenguajes: null,
  vecinos: [
    {
      termino: 'arbol-de-segmentos',
      vinculo: 'presupone',
      explicacion: 'Las notas se dejan en sus nodos.',
    },
  ],
  citas: [{ recurso: 'cpalg-2026-segment_tree', lugar: '«Range updates (Lazy Propagation)»' }],
});
