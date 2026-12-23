import { definirTermino } from '#dominio/ontologia/termino.ts';

export default definirTermino({
  id: 'eje-separador',
  nombre: 'eje separador',
  ingles: 'separating axis',
  variantes: ['ejes separadores', 'teorema del eje separador', 'SAT', 'separating axis theorem'],
  necesidad:
    'Para saber que dos cajas giradas no se tocan habría que comparar cada punto de una con cada punto de la otra.',
  definicion:
    'Dirección en la que las sombras de dos formas convexas no se pisan. Si existe una, las formas no se tocan. Entre polígonos basta con probar las perpendiculares a sus lados.',
  frontera:
    'Solo vale con formas convexas. En tres dimensiones hay que probar además los productos vectoriales de las aristas de una por las de la otra.',
  falsosAmigos: [
    {
      palabra: 'SAT',
      idioma: 'en',
      aclaracion:
        'En lógica es el problema de saber si una fórmula se puede cumplir. Las siglas coinciden por casualidad.',
    },
  ],
  lenguajes: null,
  vecinos: [
    {
      termino: 'fase-estrecha',
      vinculo: 'parte-de',
      explicacion: 'Da la normal y lo que se han metido, que es de donde salen los puntos.',
    },
    {
      termino: 'algoritmo-gjk',
      vinculo: 'alternativa-a',
      explicacion:
        'GJK encuentra los puntos más próximos y se queda sin respuesta cuando las formas ya se han metido.',
    },
  ],
  citas: [{ recurso: '15_pap_2007_catto_contact_manifolds_gdc', lugar: 'pp. 12 y 13' }],
});
