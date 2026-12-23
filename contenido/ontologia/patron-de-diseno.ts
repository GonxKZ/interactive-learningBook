import { definirTermino } from '#dominio/ontologia/termino.ts';

export default definirTermino({
  id: 'patron-de-diseno',
  nombre: 'patrón de diseño',
  ingles: 'design pattern',
  variantes: ['patrón', 'patrones', 'patrones de diseño', 'design patterns'],
  necesidad:
    'La misma manera de unir unos cuantos objetos sale en programas que no tienen nada que ver, y sin un nombre hay que volver a inventarla y a explicarla cada vez.',
  definicion:
    'Una manera conocida de repartir el trabajo entre varias piezas para un problema que se repite, con su nombre, las condiciones en las que sirve y lo que se paga por ella.',
  frontera:
    'No es código que se copie. El mismo patrón se escribe distinto en cada lenguaje, y en algunos se queda en pasar una función. Tampoco es una mejora por sí mismo. Si el cambio para el que está pensado no llega nunca, solo queda lo que cuesta.',
  falsosAmigos: [
    {
      palabra: 'pattern',
      idioma: 'en',
      aclaracion:
        'En una expresión regular es el texto que se busca, y en Rust o en Python, la forma con la que se compara un valor en un `match`.',
    },
  ],
  lenguajes: null,
  vecinos: [
    {
      termino: 'algoritmo',
      vinculo: 'se-distingue-de',
      explicacion:
        'Un algoritmo dice qué pasos dar para llegar a un resultado. Un patrón dice qué pieza se encarga de qué.',
    },
    {
      termino: 'ocultacion-de-informacion',
      vinculo: 'presupone',
      explicacion: 'Cada patrón esconde una decisión detrás de una pieza para poder cambiarla.',
    },
  ],
  citas: [
    { recurso: '16_pap_1993_gamma_helm_johnson_vlissides_design_patterns_ecoop', lugar: '§2, p. 2 y 3' },
  ],
});
