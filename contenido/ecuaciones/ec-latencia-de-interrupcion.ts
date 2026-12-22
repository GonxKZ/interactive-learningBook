import type { Ecuacion } from '#dominio/explicaciones/ecuacion.ts';

const ecuacion: Ecuacion = {
  id: 'ec-latencia-de-interrupcion',
  titulo: 'Lo que puede tardar en entrar un manejador',
  tex: 'L = C + M + E',
  seLee:
    'En el peor caso, la latencia es lo que dura la sección con las interrupciones cerradas, más lo que duran los manejadores que pasan delante, más lo que tarda el procesador en entrar.',
  simbolos: [
    {
      id: 'c',
      tex: 'C',
      nombre: 'la puerta cerrada',
      seLee: 'ce',
      queEs: 'La sección crítica más larga de todo el programa, la haya escrito quien la haya escrito.',
      unidad: 'µs',
      minimo: 0,
      maximo: 200,
      paso: 1,
      inicial: 10,
      escala: 'lineal',
    },
    {
      id: 'm',
      tex: 'M',
      nombre: 'los que pasan delante',
      seLee: 'eme',
      queEs:
        'Lo que suman los manejadores más urgentes que pueden llegar mientras tanto, y el que ya estuviera corriendo con la misma prioridad.',
      unidad: 'µs',
      minimo: 0,
      maximo: 200,
      paso: 1,
      inicial: 30,
      escala: 'lineal',
    },
    {
      id: 'e',
      tex: 'E',
      nombre: 'entrar',
      seLee: 'e',
      queEs:
        'Dejar la instrucción en curso, apilar y leer la tabla de vectores. El valor de partida es un ejemplo. Con un reloj de 24 MHz, 1 µs son 24 ciclos.',
      unidad: 'µs',
      minimo: 0.1,
      maximo: 5,
      paso: 0.1,
      inicial: 1,
      escala: 'lineal',
    },
  ],
  resultado: {
    tex: 'L',
    nombre: 'latencia en el peor caso',
    seLee: 'ele',
    unidad: 'µs',
    queEs: 'Lo más que puede pasar desde que el periférico avisa hasta que empieza su manejador.',
  },
  calcular: ({ c = 10, m = 30, e = 1 }) => c + m + e,
  ejemplo: {
    valores: { c: 10, m: 30, e: 1 },
    desarrollo: ['10 + 30 + 1', '41'],
  },
  limites:
    'Supone que los manejadores más urgentes llegan una vez cada uno. Si alguno se repite antes de que nos toque, hay que sumarlo otra vez, y si entre todos ocupan el procesador entero, el nuestro no entra nunca.',
  cita: { recurso: 'valvano-2014-ebook-c12-interrupts', lugar: '§12.1' },
};

export default ecuacion;
