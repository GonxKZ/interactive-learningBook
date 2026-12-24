import { definirTermino } from '#dominio/ontologia/termino.ts';

export default definirTermino({
  id: 'linealizabilidad',
  nombre: 'linealizabilidad',
  ingles: 'linearizability',
  variantes: ['linealizable', 'linealizables', 'linearizability'],
  necesidad:
    'En una estructura que usa un solo hilo se sabe qué tiene que salir. Cuando varias operaciones están a medias a la vez, hace falta decidir qué resultados son aceptables.',
  definicion:
    'Propiedad de una estructura compartida en la que cada operación parece ocurrir de golpe en un instante entre que empieza y que acaba, y hechas en el orden de esos instantes dan lo mismo que han dado.',
  frontera:
    'No dice nada de la velocidad ni de si las operaciones acaban. Una estructura con un cerrojo alrededor suele cumplirla.',
  falsosAmigos: [
    {
      palabra: 'serializable',
      idioma: 'es',
      aclaracion:
        'En una base de datos se ordenan transacciones enteras, que tocan muchos datos, y el orden puede no respetar el del reloj. Aquí se ordenan operaciones sobre un objeto, y el reloj manda.',
    },
  ],
  lenguajes: null,
  vecinos: [
    {
      termino: 'consistencia-secuencial',
      vinculo: 'se-distingue-de',
      explicacion:
        'Esa respeta el orden de cada hilo y no mira cuál acabó antes. Con esta, lo que ha acabado va antes que lo que empieza después.',
    },
  ],
  citas: [{ recurso: 'herlihy-wing-1990-linearizability', lugar: 'pp. 1, 2 y 7' }],
});
