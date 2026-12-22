import { definirTermino } from '#dominio/ontologia/termino.ts';

export default definirTermino({
  id: 'circuito-combinacional',
  nombre: 'circuito combinacional',
  ingles: 'combinational circuit',
  variantes: ['circuitos combinacionales', 'lógica combinacional', 'combinational logic'],
  necesidad:
    'Con unos circuitos basta saber lo que hay ahora en las entradas para saber lo que saldrá. Con otros hay que saber además qué pasó antes. Los primeros se comprueban con una tabla y los segundos no, así que conviene poder decir de cuáles se habla.',
  definicion:
    'Circuito cuya salida, una vez quieto, depende solo de los valores que hay en ese momento en sus entradas.',
  frontera:
    'Lo de «una vez quieto» importa. Mientras las señales atraviesan las puertas, por la salida pasan valores que no son de ninguna fila de la tabla. Y deja de ser combinacional en cuanto una salida vuelve a entrar en las puertas de las que sale.',
  falsosAmigos: [
    {
      palabra: 'combinatorio',
      idioma: 'es',
      aclaracion:
        'La combinatoria cuenta de cuántas maneras se puede elegir o colocar algo. Aquí «combinacional» solo dice que cada combinación de las entradas tiene su resultado.',
    },
  ],
  lenguajes: null,
  vecinos: [
    {
      termino: 'tabla-de-verdad',
      vinculo: 'se-implementa-con',
      explicacion:
        'Una tabla con todas las filas lo describe por completo, y al revés, cualquier tabla se puede construir como un circuito de esta clase.',
    },
    {
      termino: 'puerta-logica',
      vinculo: 'presupone',
      explicacion:
        'Una puerta es el más pequeño, y los demás son puertas unidas sin que ninguna salida vuelva atrás.',
    },
  ],
  citas: [
    { recurso: 'shannon-1938-relay-switching', lugar: 'p. 475, desarrollo de una función cualquiera' },
    { recurso: 'dive-into-systems-2020-c5-cpu', lugar: '§5.5.1' },
  ],
});
