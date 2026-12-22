import type { Ecuacion } from '#dominio/explicaciones/ecuacion.ts';

const ecuacion: Ecuacion = {
  id: 'ec-tiempo-medio-de-acceso',
  titulo: 'Lo que tarda, de media, en llegar un dato',
  tex: 't = a \\cdot t_a + (1 - a) \\cdot t_f',
  seLee:
    'El tiempo medio es la parte de aciertos por lo que tarda un acierto, más la parte de fallos por lo que tarda un fallo.',
  simbolos: [
    {
      id: 'a',
      tex: 'a',
      nombre: 'aciertos',
      seLee: 'a',
      queEs: 'Qué parte de las veces el dato ya estaba en la caché. El resto son fallos.',
      unidad: null,
      minimo: 0,
      maximo: 1,
      paso: 0.01,
      inicial: 0.95,
      escala: 'lineal',
    },
    {
      id: 'ta',
      tex: 't_a',
      nombre: 'lo que tarda un acierto',
      seLee: 'te sub a',
      queEs: 'Los ciclos que pasan hasta tener el dato cuando está en la caché.',
      unidad: 'ciclos',
      minimo: 1,
      maximo: 50,
      paso: 1,
      inicial: 4,
      escala: 'lineal',
    },
    {
      id: 'tf',
      tex: 't_f',
      nombre: 'lo que tarda un fallo',
      seLee: 'te sub efe',
      queEs: 'Los ciclos que pasan cuando no está y hay que ir a buscarlo a la memoria.',
      unidad: 'ciclos',
      minimo: 10,
      maximo: 1000,
      paso: 10,
      inicial: 200,
      escala: 'logaritmica',
    },
  ],
  resultado: {
    tex: 't',
    nombre: 'tiempo medio',
    seLee: 'te',
    unidad: 'ciclos',
    queEs: 'Lo que cuesta un acceso cuando se reparten entre todos los aciertos y los fallos.',
  },
  calcular: ({ a = 0, ta = 0, tf = 0 }) => a * ta + (1 - a) * tf,
  ejemplo: {
    valores: { a: 0.95, ta: 4, tf: 200 },
    desarrollo: ['0,95 · 4 = 3,8', '(1 − 0,95) · 200 = 10', '3,8 + 10 = 13,8 ciclos'],
  },
  limites:
    'Cuenta los accesos de uno en uno. Un procesador que pide varios datos a la vez, o que sigue con otra cosa mientras espera, pierde menos tiempo del que sale aquí.',
  cita: { recurso: 'mutlu-eth-2022-lec23-caches', lugar: 'diapositiva 72' },
};

export default ecuacion;
