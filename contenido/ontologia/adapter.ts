import { definirTermino } from '#dominio/ontologia/termino.ts';

export default definirTermino({
  id: 'adapter',
  nombre: 'Adapter',
  ingles: 'Adapter',
  variantes: ['patrón Adapter', 'adaptador'],
  necesidad:
    'Una pieza ya hecha sabe hacer lo que hace falta, y sus funciones se llaman de otra manera o reciben otra cosa.',
  definicion:
    'Patrón que pone una pieza delante de otra y traduce las llamadas que espera un programa a las que tiene la que hay. No añade nada que no supiera hacer la de dentro.',
  frontera:
    'Un Decorator tiene la misma interfaz que lo que envuelve, y un Adapter tiene otra. Si además de traducir hace trabajo propio, ya es otra cosa.',
  falsosAmigos: [
    {
      palabra: 'adapter',
      idioma: 'en',
      aclaracion:
        'Un `adapter` de red es una tarjeta. En este patrón es una clase o un tipo que traduce llamadas.',
    },
  ],
  lenguajes: null,
  vecinos: [
    {
      termino: 'patron-de-diseno',
      vinculo: 'es-un',
      explicacion: 'En el catálogo de 1993 está dos veces, una para clases y otra para objetos.',
    },
    {
      termino: 'decorator',
      vinculo: 'se-distingue-de',
      explicacion:
        'Los dos envuelven. Decorator conserva las funciones de lo que envuelve y Adapter las cambia.',
    },
  ],
  citas: [{ recurso: '16_pap_1993_gamma_helm_johnson_vlissides_design_patterns_ecoop', lugar: '§3.1, p. 5' }],
});
