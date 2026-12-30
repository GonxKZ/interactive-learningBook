import { definirTermino } from '#dominio/ontologia/termino.ts';

export default definirTermino({
  id: 'grafico-de-llamas',
  nombre: 'gráfico de llamas',
  ingles: 'flame graph',
  variantes: ['gráficos de llamas'],
  necesidad:
    'En un programa grande un perfil tiene cientos de pilas distintas que comparten la parte de abajo. En una lista no se ve qué tienen en común ni cuánto suman juntas.',
  definicion:
    'Un dibujo de las pilas de un perfil. Cada caja es una función, encima de la que la llamó, y su ancho es la parte de las muestras en las que estaba en la pila.',
  frontera:
    'De izquierda a derecha no pasa el tiempo. Las cajas van en orden alfabético para que se junten las iguales, y el color no significa nada si el dibujo no dice otra cosa.',
  falsosAmigos: [],
  lenguajes: null,
  vecinos: [
    {
      termino: 'perfil-por-muestreo',
      vinculo: 'presupone',
      explicacion: 'Dibuja sus muestras, y si a las pilas les faltan funciones, al dibujo también.',
    },
  ],
  citas: [
    { recurso: 'gregg-2026-flamegraphs', lugar: '«Summary»' },
    { recurso: 'gregg-2026-cpu-flamegraphs', lugar: '«Description»' },
  ],
});
