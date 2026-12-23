import { definirTermino } from '#dominio/ontologia/termino.ts';

export default definirTermino({
  id: 'reduccion-de-casos',
  nombre: 'reducción de casos',
  ingles: 'test-case reduction',
  variantes: ['reducir un caso', 'reducir casos', 'reductor', 'test-case reduction'],
  necesidad:
    'El fallo ha salido en un programa de miles de líneas y casi ninguna tiene que ver con él. Nadie puede leerlo entero, y quien lo reciba tampoco querrá.',
  definicion:
    'Ir quitando partes de un programa o de una entrada mientras el fallo siga saliendo, hasta que no se pueda quitar ninguna más.',
  frontera:
    'Hay que decir con cuidado qué es «que siga saliendo». Si vale cualquier fallo, el programa puede acabar fallando por otra cosa.',
  falsosAmigos: [
    {
      palabra: 'reducción',
      idioma: 'es',
      aclaracion:
        'La de las demostraciones convierte un problema en otro para comparar lo difíciles que son. La de los datos junta muchos valores en uno. Aquí solo se quita.',
    },
  ],
  lenguajes: null,
  vecinos: [
    {
      termino: 'caso-minimo',
      vinculo: 'se-distingue-de',
      explicacion: 'Reducir es la tarea, y el caso mínimo es lo que queda al acabarla.',
    },
  ],
  citas: [
    {
      recurso: '06-2012-regehr-et-al-test-case-reduction-c-compiler-bugs-creduce',
      lugar: '§1 y §3, pp. 1 a 3',
    },
  ],
});
