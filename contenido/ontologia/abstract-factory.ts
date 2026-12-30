import { definirTermino } from '#dominio/ontologia/termino.ts';

export default definirTermino({
  id: 'abstract-factory',
  nombre: 'Abstract Factory',
  ingles: 'Abstract Factory',
  variantes: ['patrón Abstract Factory', 'fábrica abstracta'],
  necesidad:
    'Se crean varias cosas que tienen que ir a juego, y se elige el juego con el programa en marcha.',
  definicion:
    'Patrón que reúne en un objeto las funciones que crean una familia de cosas. Quien las pide recibe la familia entera y no puede mezclar piezas de dos.',
  frontera: 'Si solo se crea una clase de cosa, sobra. Una función basta.',
  falsosAmigos: [],
  lenguajes: null,
  vecinos: [
    {
      termino: 'patron-de-diseno',
      vinculo: 'es-un',
      explicacion: 'El ejemplo del artículo son las barras de desplazamiento de dos entornos de ventanas.',
    },
    {
      termino: 'factory-method',
      vinculo: 'se-implementa-con',
      explicacion: 'Es una de las maneras de escribir cada una de sus funciones.',
    },
  ],
  citas: [{ recurso: '16_pap_1993_gamma_helm_johnson_vlissides_design_patterns_ecoop', lugar: '§3.2, p. 6' }],
});
