import { definirTermino } from '#dominio/ontologia/termino.ts';

export default definirTermino({
  id: 'carrera-de-datos',
  nombre: 'carrera de datos',
  ingles: 'data race',
  variantes: ['carreras de datos', 'data race', 'data races'],
  necesidad:
    'Un programa con hilos funciona mil veces y a la siguiente da un número imposible. Hay que poder decir si la culpa es suya, y para eso no vale con probarlo.',
  definicion:
    'Dos accesos de hilos distintos a la misma [[posicion-de-memoria|posición de memoria]], de los que uno por lo menos escribe y uno por lo menos no es atómico, sin que ninguno [[ocurre-antes|ocurra antes]] que el otro.',
  frontera:
    'En C y en C++ el programa que la tiene no significa nada. En Java sigue teniendo significado, y es muy difícil de seguir. Con accesos atómicos no la hay, aunque el resultado dependa de quién llegue antes.',
  falsosAmigos: [
    {
      palabra: 'condición de carrera',
      idioma: 'es',
      aclaracion:
        'Es que el resultado dependa del orden en que van las cosas. Puede haberla sin carrera de datos, y al revés.',
    },
  ],
  lenguajes: null,
  vecinos: [
    {
      termino: 'ocurre-antes',
      vinculo: 'presupone',
      explicacion: 'Es lo que tiene que faltar entre los dos accesos.',
    },
    {
      termino: 'condicion-de-carrera',
      vinculo: 'se-distingue-de',
      explicacion: 'Una la define el lenguaje. La otra depende de lo que se quería que hiciera el programa.',
    },
    {
      termino: 'drf-sc',
      vinculo: 'parte-de',
      explicacion:
        'Es lo que no puede haber para que el programa se comporte como si todo fuera en una fila.',
    },
  ],
  citas: [
    { recurso: '07-spec-2026-wg21-cpp26-n5050', lugar: '§6.10.2.2, párr. 17' },
    { recurso: 'boehm-adve-2008-pldi', lugar: 'p. 1' },
  ],
});
