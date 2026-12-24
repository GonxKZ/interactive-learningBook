import { definirTermino } from '#dominio/ontologia/termino.ts';

export default definirTermino({
  id: 'ley-de-amdahl',
  nombre: 'ley de Amdahl',
  ingles: "Amdahl's law",
  variantes: ["Amdahl's law"],
  necesidad:
    'Antes de repartir un programa entre muchos procesadores hay que saber cuánto se puede ganar, y la parte que no se reparte pone un tope que no depende de cuántos haya.',
  definicion:
    'Lo que se acelera un trabajo fijo cuando solo mejora una parte. El tiempo nuevo es el de la parte que no mejora más el de la otra dividido entre lo que ha mejorado.',
  frontera:
    'Da un máximo. No cuenta lo que cuesta repartir, ni las esperas por un dato compartido, y supone que el trabajo es el mismo con un procesador que con mil.',
  falsosAmigos: [],
  lenguajes: null,
  vecinos: [
    {
      termino: 'ley-de-gustafson',
      vinculo: 'alternativa-a',
      explicacion:
        'La otra deja fijo el tiempo y pregunta cuánto trabajo cabe. Con las mismas medidas las dos dan el mismo resultado.',
    },
    {
      termino: 'ley-universal-de-escalabilidad',
      vinculo: 'parte-de',
      explicacion: 'Es esa ley cuando no cuesta nada ponerse de acuerdo.',
    },
    {
      termino: 'paralelismo',
      vinculo: 'presupone',
      explicacion: 'Se usa sobre todo para saber qué da de sí.',
    },
  ],
  citas: [
    { recurso: 'hill-marty-2008-amdahl-multicore', lugar: 'p. 34, recuadro «Amdahl’s Law»' },
    { recurso: 'gustafson-1988-amdahl', lugar: '«At Sandia…» y «If N is the number…»' },
  ],
});
