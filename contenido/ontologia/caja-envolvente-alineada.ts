import { definirTermino } from '#dominio/ontologia/termino.ts';

export default definirTermino({
  id: 'caja-envolvente-alineada',
  nombre: 'caja alineada',
  ingles: 'axis-aligned bounding box',
  variantes: ['cajas alineadas', 'caja envolvente alineada', 'cajas envolventes alineadas', 'AABB'],
  necesidad:
    'Una silla tiene miles de triángulos. Antes de mirarlos hace falta una forma de saber en pocas instrucciones que está demasiado lejos.',
  definicion:
    'La caja más pequeña con las caras paralelas a los ejes del mundo que contiene un objeto. Se guarda con dos esquinas opuestas.',
  frontera:
    'No gira con el objeto. Si el objeto gira hay que calcular otra, y la de un palo en diagonal es casi toda aire.',
  falsosAmigos: [
    {
      palabra: 'bounding box',
      idioma: 'en',
      aclaracion:
        'En una página web es el rectángulo que ocupa un elemento en la pantalla. La idea es la misma, y allí no se usa para buscar choques.',
    },
  ],
  lenguajes: null,
  vecinos: [
    {
      termino: 'fase-amplia',
      vinculo: 'parte-de',
      explicacion: 'Es la forma que se compara en la primera pasada.',
    },
  ],
  citas: [{ recurso: '15_pap_2019_catto_dynamic_bounding_volume_hierarchies_gdc', lugar: 'pp. 7–9 y 14' }],
});
