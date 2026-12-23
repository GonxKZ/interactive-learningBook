import { definirTermino } from '#dominio/ontologia/termino.ts';

export default definirTermino({
  id: 'ley-de-gustafson',
  nombre: 'ley de Gustafson',
  ingles: "Gustafson's law",
  variantes: ["Gustafson's law", 'aceleración escalada', 'scaled speedup'],
  necesidad:
    'Con una máquina mayor casi nadie hace lo mismo de antes en menos tiempo. Se hace un problema más grande en el rato de siempre, y para eso la cuenta de Amdahl no sirve tal cual.',
  definicion:
    'Lo que tardaría un solo procesador en hacer lo que muchos han hecho en un rato fijo, comparado con ese rato. Si la parte repartida crece con los procesadores, el resultado crece en línea recta.',
  frontera:
    'La parte en serie se mide aquí sobre el tiempo de la máquina grande. No es el mismo número que la parte en serie de Amdahl, que se mide con un solo procesador.',
  falsosAmigos: [],
  lenguajes: null,
  vecinos: [
    {
      termino: 'ley-de-amdahl',
      vinculo: 'alternativa-a',
      explicacion: 'La otra deja fijo el trabajo y pregunta cuánto baja el tiempo.',
    },
  ],
  citas: [
    { recurso: 'gustafson-1988-amdahl', lugar: '«The expression and graph…» y «As a first approximation…»' },
  ],
});
