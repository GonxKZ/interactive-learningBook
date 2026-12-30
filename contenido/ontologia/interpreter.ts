import { definirTermino } from '#dominio/ontologia/termino.ts';

export default definirTermino({
  id: 'interpreter',
  nombre: 'Interpreter',
  ingles: 'Interpreter',
  variantes: ['patrón Interpreter'],
  necesidad:
    'Hay que calcular expresiones que llegan mientras el programa corre, y no se conocen al compilarlo.',
  definicion:
    'Patrón que hace una clase por cada regla de una gramática pequeña. Una expresión es un árbol de esos objetos, y cada uno sabe calcular lo suyo preguntando a los que tiene debajo.',
  frontera:
    'Un intérprete es cualquier programa que ejecuta otro. El patrón es una manera de escribirlo, con un objeto por nodo. Una máquina virtual es otra.',
  falsosAmigos: [
    {
      palabra: 'interpreter',
      idioma: 'en',
      aclaracion:
        'Casi siempre es el programa que ejecuta un lenguaje, como el de Python. En los catálogos de patrones, una clase por regla.',
    },
  ],
  lenguajes: null,
  vecinos: [
    {
      termino: 'patron-de-diseno',
      vinculo: 'es-un',
      explicacion:
        'El catálogo de 1993 lo tiene entre los que manejan objetos que contienen a otros como ellos.',
    },
    {
      termino: 'composite',
      vinculo: 'presupone',
      explicacion: 'El árbol de una expresión es un Composite, y sus nodos se tratan todos igual.',
    },
    {
      termino: 'interprete',
      vinculo: 'se-distingue-de',
      explicacion: 'Intérprete es lo que hace el programa. Interpreter es cómo está escrito.',
    },
  ],
  citas: [
    {
      recurso: '16_pap_1993_gamma_helm_johnson_vlissides_design_patterns_ecoop',
      lugar: '«A Catalog Overview», p. 13',
    },
    { recurso: '15_lib_2014_nystrom_gpp_bytecode', lugar: '«The Interpreter pattern»' },
  ],
});
