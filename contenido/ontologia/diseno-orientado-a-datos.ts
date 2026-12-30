import { definirTermino } from '#dominio/ontologia/termino.ts';

export default definirTermino({
  id: 'diseno-orientado-a-datos',
  nombre: 'diseño orientado a datos',
  ingles: 'data-oriented design',
  variantes: ['data-oriented design', 'diseños orientados a datos'],
  necesidad:
    'Un programa puede hacer pocas cuentas y tardar mucho, porque el tiempo se va en traer de la memoria cosas que no usa. Mirando las clases de una en una, eso no se ve.',
  definicion:
    'Manera de diseñar un programa que empieza por los datos: cuántos hay, qué valores toman, cada cuánto cambian y en qué orden se recorren. Con eso se decide cómo se guardan, y las funciones se escriben después.',
  frontera:
    'No obliga a guardar un array por campo ni a dejar de usar clases. Cuando de algo hay uno solo, o se toca una vez por segundo, los propios datos dicen que da igual cómo esté guardado.',
  falsosAmigos: [
    {
      palabra: 'dirigido por datos',
      idioma: 'es',
      aclaracion:
        'En inglés, *data-driven*. Es que el comportamiento salga de un archivo y se cambie sin compilar. Un programa puede ser una de las dos cosas, las dos o ninguna.',
    },
  ],
  lenguajes: null,
  vecinos: [
    {
      termino: 'transformacion-de-datos',
      vinculo: 'presupone',
      explicacion:
        'El programa se mira como una fila de transformaciones, y se diseña lo que entra y lo que sale de cada una.',
    },
    {
      termino: 'soa',
      vinculo: 'se-distingue-de',
      explicacion:
        'Un array por campo es una de las cosas que pueden salir de mirar los datos. Otras veces sale un array de estructuras.',
    },
    {
      termino: 'linea-de-cache',
      vinculo: 'presupone',
      explicacion: 'Es la medida en la que viajan los datos, y con ella se echan las cuentas.',
    },
  ],
  citas: [
    { recurso: '15_lib_2018_fabian_dodbook_01_data_oriented_design', lugar: 'Data-Oriented Design' },
    { recurso: '15_pap_2014_acton_data_oriented_design_cppcon', lugar: 'diap. 29 a 40' },
  ],
});
