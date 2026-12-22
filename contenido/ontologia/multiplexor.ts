import { definirTermino } from '#dominio/ontologia/termino.ts';

export default definirTermino({
  id: 'multiplexor',
  nombre: 'multiplexor',
  ingles: 'multiplexer',
  variantes: ['multiplexores', 'multiplexer', 'MUX'],
  necesidad:
    'Cuando varias partes de un circuito calculan a la vez y solo interesa uno de los resultados, hace falta una pieza que deje pasar ese y tape los demás.',
  definicion:
    'Circuito con varias entradas de datos, una sola salida y unas entradas de selección. En la salida aparece la entrada de datos que diga el número escrito en las de selección.',
  frontera:
    'Elige qué se ve, y no qué se calcula. Lo que hay detrás de las entradas que no se han elegido sigue funcionando y gastando. En un programa, `if` hace lo contrario, porque la rama que no toca no se ejecuta.',
  falsosAmigos: [
    {
      palabra: 'multiplexar',
      idioma: 'es',
      aclaracion:
        'En comunicaciones, multiplexar es llevar varias señales por el mismo cable, por turnos o en frecuencias distintas. Un multiplexor sirve para eso, pero aquí se usa para quedarse con una.',
    },
  ],
  lenguajes: null,
  vecinos: [
    {
      termino: 'decodificador',
      vinculo: 'se-distingue-de',
      explicacion:
        'El multiplexor lleva muchas entradas a una salida. El decodificador lleva un número a la única salida que le corresponde, y suele ir dentro de los multiplexores grandes.',
    },
    {
      termino: 'circuito-combinacional',
      vinculo: 'presupone',
      explicacion: 'No recuerda qué entrada estaba elegida antes.',
    },
  ],
  citas: [{ recurso: 'dive-into-systems-2020-c5-cpu', lugar: '§5.5.1' }],
});
