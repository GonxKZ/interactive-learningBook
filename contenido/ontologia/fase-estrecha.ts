import { definirTermino } from '#dominio/ontologia/termino.ts';

export default definirTermino({
  id: 'fase-estrecha',
  nombre: 'fase estrecha',
  ingles: 'narrow phase',
  variantes: ['narrow phase', 'narrowphase'],
  necesidad:
    'Que dos cajas se solapen no quiere decir que lo que hay dentro se toque, y quien resuelve los contactos necesita saber en qué puntos.',
  definicion:
    'Segunda parte de la detección de choques. Recibe las parejas que han pasado la amplia y calcula con sus formas de verdad los puntos de contacto, la normal y cuánto se han metido.',
  frontera: 'Trabaja con piezas convexas. Una forma con huecos se parte antes en trozos que no los tengan.',
  falsosAmigos: [],
  lenguajes: null,
  vecinos: [
    {
      termino: 'variedad-de-contacto',
      vinculo: 'se-distingue-de',
      explicacion:
        'La fase es el trabajo y la variedad es el resultado. Lo que entrega al solucionador es una variedad por cada pareja que se toca.',
    },
  ],
  citas: [{ recurso: '15_pap_2007_catto_contact_manifolds_gdc', lugar: 'pp. 2–8 y 12–15' }],
});
