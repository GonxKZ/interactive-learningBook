import { definirTermino } from '#dominio/ontologia/termino.ts';

export default definirTermino({
  id: 'piramide-de-profundidad',
  nombre: 'pirámide de profundidad',
  ingles: 'hierarchical Z-buffer',
  variantes: ['pirámides de profundidad', 'depth pyramid', 'hierarchical Z-buffer', 'HZB'],
  necesidad:
    'Para saber si una caja está tapada habría que mirar todos los píxeles que ocupa, y las grandes ocupan miles.',
  definicion:
    'Copias del búfer de profundidad cada vez más pequeñas, la mitad de ancho y la mitad de alto cada una, en las que cada casilla guarda lo más lejano de las cuatro de abajo.',
  frontera:
    'Contesta sí a la pregunta de si algo está tapado del todo solo cuando es seguro. Muchas cajas tapadas salen como dudosas, porque su casilla incluye un hueco que ellas no tocan.',
  falsosAmigos: [
    {
      palabra: 'mipmap',
      idioma: 'en',
      aclaracion:
        'Las copias pequeñas de una textura guardan la media de las cuatro casillas. Con la media se borrarían cosas que se ven.',
    },
  ],
  lenguajes: null,
  vecinos: [
    {
      termino: 'consulta-de-oclusion',
      vinculo: 'alternativa-a',
      explicacion:
        'La consulta dibuja la caja y cuenta píxeles. La pirámide se lee desde un sombreador, y la respuesta no sale de la GPU.',
    },
  ],
  citas: [
    { recurso: '15_pap_2015_haar_aaltonen_gpu_driven_rendering_pipelines', lugar: 'pp. 26 y 51' },
    { recurso: '15_pap_2021_karis_stubbe_wihlidal_nanite_siggraph', lugar: 'p. 17' },
  ],
});
