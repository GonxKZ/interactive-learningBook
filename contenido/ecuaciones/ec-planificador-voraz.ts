import type { Ecuacion } from '#dominio/explicaciones/ecuacion.ts';

const ecuacion: Ecuacion = {
  id: 'ec-planificador-voraz',
  titulo: 'Lo que tarda como mucho un planificador voraz',
  tex: 'T_P \\le \\frac{T_1}{P} + T_\\infty',
  seLee:
    'El tiempo con pe trabajadores es, como mucho, el trabajo dividido entre los trabajadores, más la profundidad.',
  simbolos: [
    {
      id: 'trabajo',
      tex: 'T_1',
      nombre: 'el trabajo',
      seLee: 'te sub uno',
      queEs: 'Todos los pasos del programa, que es lo que tardaría un trabajador solo.',
      unidad: 'turnos',
      minimo: 100,
      maximo: 100000,
      paso: 1,
      inicial: 448,
      escala: 'logaritmica',
    },
    {
      id: 'trabajadores',
      tex: 'P',
      nombre: 'los trabajadores',
      seLee: 'pe',
      queEs: 'Cuántos pasos se pueden hacer en el mismo turno.',
      unidad: null,
      minimo: 1,
      maximo: 64,
      paso: 1,
      inicial: 8,
      escala: 'logaritmica',
    },
    {
      id: 'profundidad',
      tex: 'T_\\infty',
      nombre: 'la profundidad',
      seLee: 'te sub infinito',
      queEs: 'Los pasos de la cadena más larga, que es lo que tardaría con trabajadores de sobra.',
      unidad: 'turnos',
      minimo: 1,
      maximo: 1000,
      paso: 1,
      inicial: 127,
      escala: 'logaritmica',
    },
  ],
  resultado: {
    tex: 'T_P',
    nombre: 'el tope',
    seLee: 'te sub pe',
    unidad: 'turnos',
    queEs: 'Lo más que puede tardar, elija lo que elija en cada turno. Suele tardar menos.',
    escala: 'logaritmica',
  },
  calcular: ({ trabajo = 448, trabajadores = 8, profundidad = 127 }) => trabajo / trabajadores + profundidad,
  ejemplo: {
    valores: { trabajo: 448, trabajadores: 8, profundidad: 127 },
    desarrollo: ['448 / 8 + 127', '56 + 127', '183'],
  },
  limites:
    'Supone que saber qué está listo y dárselo a quien está libre no cuesta nada. En un ordenador eso cuesta, y quien reparte de verdad solo se acerca. También supone que cada paso tarda lo mismo lo haga quien lo haga, y traer un dato de la caché de otro núcleo puede costar más que la cuenta que se va a hacer con él.',
  cita: { recurso: 'mit-6172-2018-lec07', lugar: 'diap. 42' },
};

export default ecuacion;
