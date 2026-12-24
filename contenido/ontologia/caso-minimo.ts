import { definirTermino } from '#dominio/ontologia/termino.ts';

export default definirTermino({
  id: 'caso-minimo',
  nombre: 'caso mínimo',
  ingles: 'minimal test case',
  variantes: ['casos mínimos', 'caso reducido', 'minimal test case', 'minimal reproducible example'],
  necesidad:
    'Con un programa largo delante no se sabe qué parte causa el fallo. Con seis líneas suele verse.',
  definicion:
    'Un programa o una entrada que muestra un fallo y al que no se le puede quitar nada sin que deje de mostrarlo.',
  frontera:
    'Mínimo quiere decir que no sobra ninguna parte sola, y no que sea el más corto de todos. Puede haber otro más pequeño al que solo se llega quitando varias cosas a la vez o escribiéndolas de otra manera.',
  falsosAmigos: [
    {
      palabra: 'ejemplo',
      idioma: 'es',
      aclaracion:
        'Un ejemplo enseña cómo se usa algo. El caso mínimo enseña que algo falla, y con eso otra persona lo puede repetir.',
    },
  ],
  lenguajes: null,
  vecinos: [
    {
      termino: 'reduccion-de-casos',
      vinculo: 'presupone',
      explicacion: 'Es como se consigue.',
    },
  ],
  citas: [
    {
      recurso: '06-2012-regehr-et-al-test-case-reduction-c-compiler-bugs-creduce',
      lugar: '§2 y §3, pp. 2 y 3',
    },
  ],
});
