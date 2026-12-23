import { definirTermino } from '#dominio/ontologia/termino.ts';

export default definirTermino({
  id: 'wcet',
  nombre: 'tiempo de ejecución en el peor caso',
  ingles: 'worst-case execution time',
  variantes: ['WCET', 'worst-case execution time', 'worst-case execution times'],
  necesidad:
    'Todas las cuentas de plazos empiezan por «esta tarea necesita C». Si C se queda corto una sola vez, la cuenta entera deja de valer.',
  definicion:
    'Lo más que puede tardar un programa en una máquina concreta, contando todas las entradas posibles y todos los estados en que puede encontrarse el hardware al empezar, y sin que nadie le quite el procesador.',
  frontera:
    'Casi nunca se conoce. Lo que se usa es una cota, un número del que se demuestra que no se pasará, y suele ser más grande que el tiempo de verdad. El máximo que has medido es otra cosa: siempre es menor o igual que el peor caso, y no avisa de cuánto le falta.',
  falsosAmigos: [
    {
      palabra: 'peor caso',
      idioma: 'es',
      aclaracion:
        'Al hablar de algoritmos, el peor caso dice cómo crece el trabajo con el tamaño de los datos. El WCET es un tiempo, en microsegundos o en ciclos, para un binario y un procesador.',
    },
  ],
  lenguajes: null,
  vecinos: [
    {
      termino: 'analisis-de-tiempo-de-respuesta',
      vinculo: 'se-distingue-de',
      explicacion:
        'El WCET mide a la tarea sola. El tiempo de respuesta le suma lo que esperan los demás que haga antes.',
    },
    {
      termino: 'asignacion-acotada',
      vinculo: 'presupone',
      explicacion:
        'Una tarea que pide memoria a un asignador que no acota lo que tarda no tiene un peor caso que se pueda calcular.',
    },
  ],
  citas: [{ recurso: 'wilhelm-2008-wcet-survey', lugar: '§1, p. 36:1 a 36:3' }],
});
