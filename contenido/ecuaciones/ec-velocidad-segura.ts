import type { Ecuacion } from '#dominio/explicaciones/ecuacion.ts';

const ecuacion: Ecuacion = {
  id: 'ec-velocidad-segura',
  titulo: 'Hasta qué velocidad aguanta un suelo',
  tex: 'v = \\left(r + \\frac{g}{2}\\right) f',
  seLee: 'La velocidad es el radio más la mitad del grosor, por los pasos que se dan en un segundo.',
  simbolos: [
    {
      id: 'r',
      tex: 'r',
      nombre: 'el radio de la pelota',
      seLee: 'erre',
      queEs: 'Cuanto más grande es, antes toca el suelo.',
      unidad: 'cm',
      minimo: 0.5,
      maximo: 50,
      paso: 0.5,
      inicial: 10,
      escala: 'logaritmica',
    },
    {
      id: 'g',
      tex: 'g',
      nombre: 'el grosor del suelo',
      seLee: 'ge',
      queEs: 'Se puede engordar por debajo sin que se vea.',
      unidad: 'cm',
      minimo: 1,
      maximo: 200,
      paso: 1,
      inicial: 10,
      escala: 'logaritmica',
    },
    {
      id: 'f',
      tex: 'f',
      nombre: 'los pasos por segundo',
      seLee: 'efe',
      queEs: 'Dar el doble de pasos cuesta el doble en toda la simulación.',
      unidad: 'pasos/s',
      minimo: 30,
      maximo: 10_000,
      paso: 10,
      inicial: 60,
      escala: 'logaritmica',
    },
  ],
  resultado: {
    tex: 'v',
    nombre: 'la velocidad que aguanta',
    seLee: 'uve',
    unidad: 'm/s',
    queEs:
      'Por encima, la pelota puede acabar debajo del suelo. No pasa siempre, depende de dónde caiga cada paso.',
  },
  calcular: ({ r = 10, g = 10, f = 60 }) => ((r + g / 2) / 100) * f,
  ejemplo: {
    valores: { r: 10, g: 10, f: 60 },
    desarrollo: ['(0,1 + 0,1 / 2) · 60', '0,15 · 60', '9 m/s'],
  },
  limites:
    'Es para una pelota que va de frente contra el suelo y para un juego que la saca por el lado más corto. Si el juego recuerda por dónde entró, el centro puede pasar de la mitad y la velocidad es mayor.',
  cita: { recurso: '15_pap_2013_catto_continuous_collision_gdc', lugar: 'pp. 3–5' },
};

export default ecuacion;
