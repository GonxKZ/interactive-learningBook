import type { Ecuacion } from '#dominio/explicaciones/ecuacion.ts';

const ecuacion: Ecuacion = {
  id: 'ec-periodo-minimo',
  titulo: 'El ciclo más corto que no se equivoca',
  tex: 'T_{\\min} = t_{\\text{reg}} + t_{\\text{lóg}} + t_{\\text{prep}}',
  seLee:
    'El periodo mínimo es lo que tarda el registro en enseñar su dato, más lo que tarda el camino más lento de la lógica, más lo que el resultado tiene que estar quieto antes del flanco.',
  simbolos: [
    {
      id: 'registro',
      tex: 't_{\\text{reg}}',
      nombre: 'retardo del registro',
      seLee: 'te sub registro',
      queEs: 'Desde el flanco hasta que la salida del registro enseña lo que ha copiado.',
      unidad: ['paso', 'pasos'],
      minimo: 1,
      maximo: 10,
      paso: 1,
      inicial: 3,
      escala: 'lineal',
    },
    {
      id: 'logica',
      tex: 't_{\\text{lóg}}',
      nombre: 'camino más lento de la lógica',
      seLee: 'te sub lógica',
      queEs:
        'Lo que tarda en el peor caso el circuito combinacional que hay entre un registro y el siguiente. En un sumador en cascada de n cifras, sin acarreo de entrada, son 2n + 2 pasos.',
      unidad: ['paso', 'pasos'],
      minimo: 1,
      maximo: 140,
      paso: 1,
      inicial: 10,
      escala: 'lineal',
    },
    {
      id: 'preparacion',
      tex: 't_{\\text{prep}}',
      nombre: 'tiempo de preparación',
      seLee: 'te sub preparación',
      queEs: 'Cuánto antes del flanco tiene que estar quieto el dato.',
      unidad: ['paso', 'pasos'],
      minimo: 0,
      maximo: 10,
      paso: 1,
      inicial: 2,
      escala: 'lineal',
    },
  ],
  resultado: {
    tex: 'T_{\\min}',
    nombre: 'periodo mínimo',
    seLee: 'te sub mínimo',
    unidad: ['paso', 'pasos'],
    queEs: 'El periodo más corto con el que el circuito acierta con cualquier dato.',
  },
  calcular: ({ registro = 0, logica = 0, preparacion = 0 }) => registro + logica + preparacion,
  ejemplo: {
    valores: { registro: 3, logica: 10, preparacion: 2 },
    desarrollo: ['3 + 10 + 2', '15 pasos de una NAND'],
  },
  limites:
    'La fórmula sale de contar los pasos del instrumento. La cita es de lo que pasa al alargar el segundo término, que obliga a ir más despacio a todo lo demás. Supone que el flanco llega a todos los registros a la vez. En un chip grande llega a unos un poco antes que a otros, y esa diferencia hay que sumarla. Tampoco cuenta lo que tardan las señales en recorrer los cables, que va dentro del segundo término.',
  cita: { recurso: 'patterson-ditzel-1980-case-for-risc', lugar: '«RISC and VLSI», «Speed», p. 29' },
};

export default ecuacion;
