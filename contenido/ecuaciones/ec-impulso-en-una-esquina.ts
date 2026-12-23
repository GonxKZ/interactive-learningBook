import type { Ecuacion } from '#dominio/explicaciones/ecuacion.ts';

const ecuacion: Ecuacion = {
  id: 'ec-impulso-en-una-esquina',
  titulo: 'El golpe que para una esquina',
  tex: 'p = \\frac{m\\,v}{1 + 6\\,x^2 / l^2}',
  seLee:
    'El golpe es lo que pesa la caja por lo deprisa que baja, partido por uno más seis veces el cuadrado de la distancia al centro medida en lados.',
  simbolos: [
    {
      id: 'm',
      tex: 'm',
      nombre: 'la masa de la caja',
      seLee: 'eme',
      queEs: 'Lo que cuesta cambiarle la velocidad si se la empuja en el centro.',
      unidad: 'kg',
      minimo: 0.5,
      maximo: 20,
      paso: 0.5,
      inicial: 2,
      escala: 'lineal',
    },
    {
      id: 'v',
      tex: 'v',
      nombre: 'lo deprisa que cae',
      seLee: 'uve',
      queEs: 'La velocidad con la que baja, sin girar, justo antes de tocar.',
      unidad: 'm/s',
      minimo: 0,
      maximo: 10,
      paso: 0.5,
      inicial: 3,
      escala: 'lineal',
    },
    {
      id: 'x',
      tex: 'x',
      nombre: 'a cuánto del centro toca',
      seLee: 'equis',
      queEs: 'La distancia en horizontal del punto que toca al centro de la caja.',
      unidad: 'm',
      minimo: 0,
      maximo: 0.5,
      paso: 0.05,
      inicial: 0.5,
      escala: 'lineal',
    },
    {
      id: 'l',
      tex: 'l',
      nombre: 'el lado de la caja',
      seLee: 'ele',
      queEs:
        'Una caja cuadrada de lado $l$ tiene una inercia de $m\\,l^2/6$. Cuanto más grande, más cuesta girarla.',
      unidad: 'm',
      minimo: 1,
      maximo: 3,
      paso: 0.1,
      inicial: 1,
      escala: 'lineal',
    },
  ],
  resultado: {
    tex: 'p',
    nombre: 'el golpe del suelo',
    seLee: 'pe',
    unidad: 'N·s',
    queEs:
      'Lo que tiene que empujar el suelo para que la esquina se quede quieta. Partido por la velocidad es la masa efectiva.',
  },
  calcular: ({ m = 2, v = 3, x = 0.5, l = 1 }) => (m * v) / (1 + (6 * x * x) / (l * l)),
  ejemplo: {
    valores: { m: 2, v: 3, x: 0.5, l: 1 },
    desarrollo: ['2 · 3 / (1 + 6 · 0,5² / 1²)', '6 / 2,5', '2,4'],
  },
  limites:
    'Es la fórmula del texto con la inercia de una caja cuadrada ya puesta y la caja cayendo sin girar. Vale para un solo punto. Si tocan dos a la vez, el golpe de uno cambia la velocidad del otro y hay que resolverlos juntos o por vueltas. Tampoco hay rebote, así que la esquina acaba parada.',
  cita: { recurso: '15_pap_2014_catto_understanding_constraints_gdc', lugar: 'p. 17' },
};

export default ecuacion;
