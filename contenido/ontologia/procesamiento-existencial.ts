import { definirTermino } from '#dominio/ontologia/termino.ts';

export default definirTermino({
  id: 'procesamiento-existencial',
  nombre: 'procesamiento existencial',
  ingles: 'existential processing',
  variantes: ['existential processing'],
  necesidad:
    'De diez mil naves arden trescientas. Para saber cuáles son, un bucle le pregunta a cada una, y trae de la memoria también las que contestan que no.',
  definicion:
    'Manera de recorrer en la que cada cosa que hay que procesar tiene una fila en una tabla, y se procesa la tabla entera. Que la fila exista contesta a la pregunta.',
  frontera:
    'Entrar y salir de la tabla cuesta más que cambiar un booleano. Compensa cuando se recorre muchas más veces de las que se entra o se sale, y cuando las que están son pocas al lado de todas.',
  falsosAmigos: [
    {
      palabra: 'existencial',
      idioma: 'es',
      aclaracion:
        'En lógica y en los tipos, un existencial dice que hay algún valor que cumple algo, sin decir cuál. Aquí solo quiere decir que hay una fila.',
    },
  ],
  lenguajes: null,
  vecinos: [
    {
      termino: 'conjunto-disperso',
      vinculo: 'se-implementa-con',
      explicacion: 'Sabe quién está dentro, los tiene seguidos y deja entrar y salir en unos pocos accesos.',
    },
    {
      termino: 'transformacion-de-datos',
      vinculo: 'presupone',
      explicacion: 'Cada tabla entra en una transformación que vale para todas sus filas.',
    },
  ],
  citas: [
    { recurso: '15_lib_2018_fabian_dodbook_03_existential_processing', lugar: 'Existential Processing' },
  ],
});
