import { definirTermino } from '#dominio/ontologia/termino.ts';

export default definirTermino({
  id: 'oraculo-de-prueba',
  nombre: 'oráculo de prueba',
  ingles: 'test oracle',
  variantes: ['oráculo', 'oráculos', 'test oracle', 'oracle problem'],
  necesidad:
    'Una máquina puede inventar un millón de entradas. Para que sirvan de algo hay que saber, en cada una, si lo que ha salido está bien.',
  definicion: 'Lo que decide si el resultado de una prueba es correcto.',
  frontera:
    'Puede ser una lista de resultados escrita a mano, un programa más sencillo, otra versión del mismo, una regla o que el programa no se caiga. Cuanto menos exige, más errores deja pasar.',
  falsosAmigos: [
    {
      palabra: 'oráculo',
      idioma: 'es',
      aclaracion: 'No adivina nada. Contesta después de ver el resultado.',
    },
  ],
  lenguajes: null,
  vecinos: [
    {
      termino: 'prueba-diferencial',
      vinculo: 'se-distingue-de',
      explicacion: 'Ahí el oráculo es otra implementación.',
    },
  ],
  citas: [
    {
      recurso: '06-2000-claessen-hughes-quickcheck',
      lugar: '§6.2, p. 9',
    },
  ],
});
