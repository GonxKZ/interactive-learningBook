import { definirTermino } from '#dominio/ontologia/termino.ts';

export default definirTermino({
  id: 'sonda-de-radiancia',
  nombre: 'sonda de radiancia',
  ingles: 'radiance probe',
  variantes: ['sondas de radiancia', 'radiance probe', 'sonda', 'screen probe'],
  necesidad: 'No hay tiempo ni para un rayo por píxel, y con tan pocos la imagen sale llena de puntos.',
  definicion:
    'Punto desde el que se lanzan muchos rayos en todas las direcciones y en el que se guarda la luz que trae cada una, para que la aprovechen los píxeles de alrededor.',
  frontera:
    'Entre dos sondas se reparte lo que ven ellas. Una sombra más pequeña que la separación desaparece, y si las dos están a lados distintos de una pared, la luz la atraviesa.',
  falsosAmigos: [
    {
      palabra: 'sonda',
      idioma: 'es',
      aclaracion: 'En las tablas hash, sondear es buscar la siguiente casilla libre. No tiene relación.',
    },
  ],
  lenguajes: null,
  vecinos: [
    {
      termino: 'iluminacion-global',
      vinculo: 'presupone',
      explicacion: 'Es una de las maneras de calcular la luz que llega rebotada.',
    },
  ],
  citas: [{ recurso: '15_pap_2022_wright_narkowicz_kelly_lumen_ue5_siggraph', lugar: 'pp. 143–148' }],
});
