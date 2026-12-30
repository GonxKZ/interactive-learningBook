import { definirTermino } from '#dominio/ontologia/termino.ts';

export default definirTermino({
  id: 'factory-method',
  nombre: 'Factory Method',
  ingles: 'Factory Method',
  variantes: ['patrón Factory Method', 'método de fábrica'],
  necesidad: 'Una clase sabe cuándo hay que crear un objeto y no sabe de qué clase es.',
  definicion:
    'Patrón que crea los objetos a través de una función virtual. La clase de arriba la llama y cada hija decide qué construye.',
  frontera:
    'Una función cualquiera que devuelve un objeto nuevo no es este patrón. Aquí quien decide es una clase hija. Si solo cambia lo que se crea, basta una tabla de funciones.',
  falsosAmigos: [
    {
      palabra: 'factory method',
      idioma: 'en',
      aclaracion:
        'En muchos programas llaman así a una función estática que crea objetos, sin ninguna herencia.',
    },
  ],
  lenguajes: null,
  vecinos: [
    {
      termino: 'patron-de-diseno',
      vinculo: 'es-un',
      explicacion: 'De los de creación, es el que trabaja con clases y no con objetos.',
    },
    {
      termino: 'abstract-factory',
      vinculo: 'se-distingue-de',
      explicacion:
        'Factory Method es una función. Abstract Factory es un objeto con varias, para crear cosas que van juntas.',
    },
  ],
  citas: [{ recurso: '16_pap_1993_gamma_helm_johnson_vlissides_design_patterns_ecoop', lugar: '§3.1, p. 5' }],
});
