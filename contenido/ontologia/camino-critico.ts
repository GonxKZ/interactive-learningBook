import { definirTermino } from '#dominio/ontologia/termino.ts';

export default definirTermino({
  id: 'camino-critico',
  nombre: 'camino crítico',
  ingles: 'critical path',
  variantes: ['caminos críticos', 'critical path'],
  necesidad:
    'Un circuito no avisa cuando ha terminado. Para leer su salida sin equivocarse hay que saber cuánto tarda en el peor de los casos, y eso depende de una sola de sus cadenas de puertas, la que más tarda.',
  definicion:
    'El recorrido más lento que puede hacer una señal desde una entrada hasta una salida de un circuito combinacional. Lo que tarda es lo que hay que esperar antes de fiarse del resultado.',
  frontera:
    'Es una propiedad del circuito y no de los números que se le den. Casi todas las sumas terminan antes, pero quien lee la salida no sabe cuáles. Contar puertas da solo una aproximación, porque una puerta que alimenta a muchas tarda más, y los cables largos también.',
  falsosAmigos: [
    {
      palabra: 'ruta crítica',
      idioma: 'es',
      aclaracion:
        'En la gestión de proyectos se llama así a la cadena de tareas que fija la fecha de entrega. La idea es la misma, con días en vez de puertas.',
    },
  ],
  lenguajes: null,
  vecinos: [
    {
      termino: 'circuito-combinacional',
      vinculo: 'presupone',
      explicacion: 'Se mide entre las entradas y las salidas de uno de ellos.',
    },
    {
      termino: 'puerta-logica',
      vinculo: 'presupone',
      explicacion: 'Se compone de los retrasos de las puertas que están en fila en ese recorrido.',
    },
  ],
  citas: [{ recurso: 'dpv-2006-ch01', lugar: 'ejercicio 1.30, p. 50' }],
});
