import { definirTermino } from '#dominio/ontologia/termino.ts';

export default definirTermino({
  id: 'singleton',
  nombre: 'Singleton',
  ingles: 'Singleton',
  variantes: ['patrón Singleton'],
  necesidad:
    'De algo tiene que haber uno solo, como el registro de un programa, y lo usan sitios que no se conocen.',
  definicion:
    'Patrón con el que una clase se encarga de que solo haya un objeto suyo y de que se pueda llegar a él desde cualquier parte.',
  frontera:
    'Son dos cosas, y se pueden querer por separado. Que haya uno solo no obliga a que esté a la vista de todos, y una variable global no impide que se cree otro.',
  falsosAmigos: [
    {
      palabra: 'singleton',
      idioma: 'en',
      aclaracion:
        'En matemáticas es un conjunto con un solo elemento. En algunas bibliotecas, un objeto que se crea una vez y se reparte, sin que nadie llegue a él por su cuenta.',
    },
  ],
  lenguajes: null,
  vecinos: [
    {
      termino: 'patron-de-diseno',
      vinculo: 'es-un',
      explicacion: 'En el artículo de 1993 se llamaba Solitaire.',
    },
    {
      termino: 'inyeccion-de-dependencias',
      vinculo: 'se-distingue-de',
      explicacion: 'Con Singleton, quien necesita el objeto va a buscarlo. Con la inyección, se lo dan.',
    },
  ],
  citas: [
    {
      recurso: '16_pap_1993_gamma_helm_johnson_vlissides_design_patterns_ecoop',
      lugar: '«A Catalog Overview», p. 13',
    },
    {
      recurso: '15_lib_2014_nystrom_gpp_singleton',
      lugar: '«It solves two problems even when you just have one»',
    },
  ],
});
