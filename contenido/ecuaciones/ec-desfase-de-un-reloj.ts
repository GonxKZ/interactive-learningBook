import type { Ecuacion } from '#dominio/explicaciones/ecuacion.ts';

const hora = (id: string, tex: string, nombre: string, seLee: string, queEs: string, inicial: number) => ({
  id,
  tex,
  nombre,
  seLee,
  queEs,
  unidad: 'ms',
  minimo: 0,
  maximo: 200,
  paso: 1,
  inicial,
  escala: 'lineal' as const,
});

const ecuacion: Ecuacion = {
  id: 'ec-desfase-de-un-reloj',
  titulo: 'Cuánto le falta al reloj de quien pregunta',
  tex: '\\theta = \\frac{(t_2 - t_1) + (t_3 - t_4)}{2}',
  seLee:
    'El desfase es la mitad de la suma de dos restas, la hora de llegada menos la de salida en la pregunta y la hora de salida menos la de llegada en la respuesta.',
  simbolos: [
    hora('t1', 't_1', 'sale la pregunta', 'te uno', 'La apunta el cliente con su reloj.', 0),
    hora('t2', 't_2', 'llega la pregunta', 'te dos', 'La apunta el servidor con el suyo.', 47),
    hora('t3', 't_3', 'sale la respuesta', 'te tres', 'También la apunta el servidor.', 49),
    hora('t4', 't_4', 'llega la respuesta', 'te cuatro', 'La apunta el cliente.', 22),
  ],
  resultado: {
    tex: '\\theta',
    nombre: 'desfase',
    seLee: 'zeta',
    unidad: 'ms',
    queEs: 'Lo que hay que sumar al reloj del cliente. Si sale negativo, va adelantado.',
  },
  calcular: ({ t1 = 0, t2 = 0, t3 = 0, t4 = 0 }) => (t2 - t1 + (t3 - t4)) / 2,
  ejemplo: {
    valores: { t1: 0, t2: 47, t3: 49, t4: 22 },
    desarrollo: [
      'El cliente ha esperado 22 ms y el servidor ha tardado 2. En la red han sido 20.',
      'Si son 10 de ida y 10 de vuelta, la respuesta tenía 10 ms al llegar. Dice 49, así que en el servidor son ya las 59.',
      'El reloj del cliente marca 22. Le faltan 37.',
      'Con la fórmula, (47 + 27) / 2 = 37 ms.',
    ],
  },
  limites:
    'Supone que la ida y la vuelta tardan lo mismo. Si no, el error es la mitad de la diferencia, y como mucho la mitad de lo que se ha tardado en la red.',
  cita: {
    recurso: '16_lib_2021_kleppmann_distributed_systems_cambridge_notes',
    lugar: '§3.2, p. 30',
  },
};

export default ecuacion;
